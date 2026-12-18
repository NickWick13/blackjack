/**
 * Headless twin of useAIPlayer + useGameLogic + GameBoard.
 *
 * Follows the hook's decision path step for step - table decisions, Kelly bet,
 * the deal (with its shuffle check after the bet), insurance, the seats before
 * the player, strategy, the seats after, the dealer, resolution. The
 * FrontendParity test proves it plays the same cards as the browser from the
 * same seed; that makes it a fast stand-in for the browser in long runs.
 */

import { gameReducer, createInitialState } from '../../context/gameReducer';
import { AIPlayer } from '../ai/AIPlayer';
import { BasicStrategy } from '../strategy/BasicStrategy';
import { StrategyResolver } from '../strategy/StrategyResolver';
import { DealerAI } from '../dealer/DealerAI';
import { Shoe } from '../deck/Shoe';
import { HandEvaluator } from '../hand/HandEvaluator';
import { isPair } from '../deck/Card';
import { playComputerTurn } from '../ai/ComputerPlayer';
import { getMaxAchievableTrueCount } from '../ai/ShoeAnalysis';
import { getSpreadBet, DEFAULT_KELLY_FRACTION } from '../ai/BankrollManager';
import { HouseEdgeCalculator } from '../strategy/HouseEdgeCalculator';
import {
  getEffectiveCount,
  getSeatOrder,
  getComputerSeatsBeforePlayer,
  getComputerSeatsAfterPlayer,
  isInsuranceDecisionPending,
  getTotalBet,
  canJoinTable,
} from '../../context/gameSelectors';
import { SYSTEM_STRATEGY_MAP } from '../../constants/systemStrategyPairs';
import { getCountingSystemById } from '../../constants/countingSystems';
import {
  DEFAULT_MIN_BET,
  DEFAULT_MAX_BET,
  MAX_PLAYER_SPOTS,
  VEGAS_STRIP_RULES,
} from '../../constants/gameDefaults';
import type { TFunction } from 'i18next';
import { Card } from '../../types/card.types';
import { GameState } from '../../types/game.types';

// ---------------------------------------------------------------------------
// Deterministic shuffle: both runs draw the same random stream
// ---------------------------------------------------------------------------

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

// ---------------------------------------------------------------------------
// Round-by-round trace, the same shape from both sides
// ---------------------------------------------------------------------------

export interface RoundTrace {
  round: number;
  seated: boolean;
  spots: number;
  bet: number;
  countAtBet: number;
  balanceAfter: number;
  runningCountAfter: number;
  handsPlayed: number;
  totalWagered: number;
  totalWon: number;
}

export interface TwinOptions {
  systemId?: string;
  computerSeats?: number;
  bankroll?: number;
  /** Set false to never walk away from a dead shoe (diagnostic) */
  leaveDeadShoes?: boolean;
  /** Experimental: while watching, also leave when the count is at or below this */
  leaveBelow?: number;
  /** Experimental: where the 1-12 spread is pinned to Kelly */
  anchor?: 'entry' | 'top';
  /** Kelly fraction the spread is capped at (the AI panel's slider) */
  kellyFraction?: number;
  /**
   * Measurement mode: bet a flat `perSpot` on the boxes the spread would open
   * for a `planningBankroll`, so every round's result is in units and the
   * count path is the one real play produces (spots, sit-outs, table changes).
   */
  measure?: { perSpot: number; planningBankroll: number };
}

// ---------------------------------------------------------------------------
// Headless twin of the hook
// ---------------------------------------------------------------------------

export interface ReferenceRound {
  /** Effective count before any card of this round is visible. */
  count: number;
  played: boolean;
  /** Profit after settlement, in units of the opening wager. */
  net: number;
  /** All chips committed, including splits, doubles and insurance, in the same units. */
  exposure: number;
}

/**
 * Deal once for every betting policy. One spot, the same playing decisions and
 * the same entry rule keep the shoe independent of each simulated balance.
 */
export function* referenceRounds(
  seed: number,
  rounds: number,
  systemId: string,
  backCount: boolean
): Generator<ReferenceRound> {
  const options = { systemId, computerSeats: 2, reference: { backCount } };
  for (const { countAtBet, state } of dealRounds(seed, rounds, options)) {
    yield {
      count: countAtBet,
      played: state.playerSeated,
      net: state.statistics.netProfit / DEFAULT_MIN_BET,
      exposure: state.statistics.totalWagered / DEFAULT_MIN_BET,
    };
  }
}

/** Full multi-spot trace used to check parity with the interactive table. */
export function playHeadless(seed: number, rounds: number, options: TwinOptions = {}): RoundTrace[] {
  return Array.from(dealRounds(seed, rounds, options), ({ round, bet, countAtBet, state }) => ({
    round,
    seated: state.hands.length > 0,
    spots: state.hands.length > 0 ? state.playerSpots : 0,
    bet,
    countAtBet,
    balanceAfter: state.balance,
    runningCountAfter: state.runningCount,
    handsPlayed: state.statistics.handsPlayed,
    totalWagered: state.statistics.totalWagered,
    totalWon: state.statistics.totalWon,
  }));
}

function* dealRounds(
  seed: number,
  rounds: number,
  {
    reference,
    systemId = 'felt',
    computerSeats = 1,
    bankroll,
    leaveDeadShoes = true,
    leaveBelow,
    anchor = 'entry',
    kellyFraction = DEFAULT_KELLY_FRACTION,
    measure,
  }: TwinOptions & { reference?: { backCount: boolean } }
) {
  const system = getCountingSystemById(systemId);
  if (!system) throw new Error(`Unknown counting system: ${systemId}`);
  const COMPUTER_SEATS = computerSeats;

  let state: GameState = createInitialState();
  if (bankroll !== undefined) {
    state = {
      ...state,
      balance: bankroll,
      statistics: { ...state.statistics, startingBalance: bankroll, currentBalance: bankroll },
    };
  }
  const shoe = new Shoe(state.rules.deckCount, state.rules.penetration, mulberry32(seed));
  state = gameReducer(state, { type: 'SET_COUNTING_SYSTEM', system });
  state = gameReducer(state, { type: 'SET_COMPUTER_PLAYER_COUNT', count: COMPUTER_SEATS });

  const { rules } = state;
  const strategy = new BasicStrategy(rules);
  const ai = new AIPlayer(
    strategy,
    new StrategyResolver(SYSTEM_STRATEGY_MAP[system.id]),
    ((key: string) => key) as TFunction
  );
  const dealer = new DealerAI(rules);
  const shoeState = () => ({
    cardsRemaining: shoe.cardsRemaining(),
    totalCards: shoe.getTotalCards(),
  });
  const ruleEdgeShift =
    (HouseEdgeCalculator.calculateHouseEdge(rules) -
      HouseEdgeCalculator.calculateHouseEdge(VEGAS_STRIP_RULES)) /
    100;
  const entryCount = system.betThresholds[1];

  const changeTable = () => {
    shoe.reset();
    state = gameReducer(state, { type: 'CHANGE_TABLE', ...shoeState() });
  };

  /** useAIPlayer.plannedBet */
  const planBet = () =>
    getSpreadBet({
      bankroll: measure ? measure.planningBankroll : state.balance,
      effectiveCount: getEffectiveCount(state),
      edgeModel: system.edgeModel,
      betThresholds: system.betThresholds,
      entryCount,
      anchor,
      maxSpots: MAX_PLAYER_SPOTS,
      minBet: DEFAULT_MIN_BET,
      maxBet: DEFAULT_MAX_BET,
      kellyFraction,
      ruleEdgeShift,
    });

  /** useAIPlayer.handleTableDecisions, one decision per call */
  const tableDecision = (): boolean => {
    const effectiveCount = getEffectiveCount(state);
    const favorable = effectiveCount >= entryCount;
    const shoeUntouched = state.cardsRemaining >= state.totalCards;
    const ceiling = getMaxAchievableTrueCount(
      shoe.getDealtCards(),
      rules.deckCount,
      rules.penetration,
      system
    );
    const shoeIsDead = leaveDeadShoes && ceiling < entryCount;

    if (!state.playerSeated) {
      if (!rules.midShoeEntry) {
        if (canJoinTable(state)) state = gameReducer(state, { type: 'SIT_IN' });
        else changeTable();
        return true;
      }
      if (shoeIsDead) {
        changeTable();
        return true;
      }
      if (leaveBelow !== undefined && !shoeUntouched && effectiveCount <= leaveBelow) {
        changeTable();
        return true;
      }
      if (favorable) {
        state = gameReducer(state, { type: 'SIT_IN' });
        return true;
      }
      return false;
    }

    if (shoeIsDead && !favorable) {
      changeTable();
      return true;
    }
    if (COMPUTER_SEATS > 0 && !favorable && rules.midShoeEntry && !shoeUntouched) {
      state = gameReducer(state, { type: 'SIT_OUT' });
      return true;
    }
    const spots = planBet().spots;
    if (spots !== state.playerSpots) {
      state = gameReducer(state, { type: 'SET_PLAYER_SPOTS', count: spots });
      return true;
    }
    return false;
  };

  // In reference mode each deal is a fresh unit bet. Resetting the ledger
  // keeps extra actions affordable and avoids copying a growing chart history.
  const { balance, statistics, balanceHistory } = state;

  for (let round = 0; round < rounds; round++) {
    // useGameLogic.newRound shuffles a finished shoe before the next bet
    if (round > 0 && shoe.shouldReshuffle()) {
      shoe.reset();
      state = gameReducer(state, { type: 'SHUFFLE_SHOE' });
      state = gameReducer(state, { type: 'RESET_COUNT' });
    }

    if (reference) {
      // Watch the entire shoe, including the first deal below the entry count.
      const play = !reference.backCount || getEffectiveCount(state) >= entryCount;
      if (play !== state.playerSeated) {
        state = gameReducer(state, { type: play ? 'SIT_IN' : 'SIT_OUT' });
      }
      state = { ...state, balance, statistics, balanceHistory };
    } else {
      while (tableDecision()) {
        /* each decision is one tick of the polling loop */
      }
    }

    let bet = 0;
    const countAtBet = getEffectiveCount(state);
    if (state.playerSeated) {
      const wanted = reference ? DEFAULT_MIN_BET : measure?.perSpot ?? planBet().betPerSpot;
      const available = Math.floor(state.balance / state.playerSpots / DEFAULT_MIN_BET) * DEFAULT_MIN_BET;
      bet = Math.max(DEFAULT_MIN_BET, Math.min(wanted, available));
      state = gameReducer(state, { type: 'PLACE_BET', amount: bet });
    }

    // useGameLogic.dealCards keeps a fallback check (a table set up mid-shoe)
    if (shoe.shouldReshuffle()) {
      shoe.reset();
      state = gameReducer(state, { type: 'SHUFFLE_SHOE' });
      state = gameReducer(state, { type: 'RESET_COUNT' });
    }

    const seatOrder = getSeatOrder(state);
    const playerSpotCards: Card[][] = Array.from({ length: state.playerSpots }, () => []);
    const computerCards: Card[][] = state.computerPlayers.map(() => []);
    const dealerCards: Card[] = [];
    const visible: Card[] = [];
    for (let pass = 0; pass < 2; pass++) {
      for (const seat of seatOrder) {
        const dealt = shoe.deal();
        visible.push(dealt);
        if (seat.kind === 'player') playerSpotCards[seat.spot].push(dealt);
        else computerCards[seat.index].push(dealt);
      }
      const dealerCard = shoe.deal();
      dealerCards.push(dealerCard);
      if (pass === 0) visible.push(dealerCard);
    }
    for (const card of visible) state = gameReducer(state, { type: 'UPDATE_COUNT', card });
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: state.playerSeated ? playerSpotCards : [],
      dealerCards: [dealerCards[0], dealerCards[1]],
      computerCards,
    });
    state = gameReducer(state, { type: 'UPDATE_SHOE_STATE', ...shoeState() });

    const dealerBlackjack = HandEvaluator.isBlackjack(state.dealerHand);
    let seatsStanding = false;

    const playSeats = (seatIndexes: number[]) => {
      for (const seatIndex of seatIndexes) {
        const seat = state.computerPlayers[seatIndex];
        if (!seat || seat.hands.length === 0) continue;
        const result = playComputerTurn(
          seat.hands,
          state.dealerHand[0],
          rules,
          strategy,
          () => shoe.deal()
        );
        if (result.hands.some(h => h.status === 'stand' || h.status === 'active')) {
          seatsStanding = true;
        }
        state = gameReducer(state, {
          type: 'PLAY_COMPUTER_HANDS',
          playerIndex: seatIndex,
          hands: result.hands,
          drawnCards: result.drawnCards,
          ...shoeState(),
        });
      }
    };

    // Player turn, the way handleDecidingActionPhase walks it
    let guard = 0;
    while (state.phase === 'player_turn') {
      if (guard++ > 60) throw new Error(`round ${round} never ended`);

      if (isInsuranceDecisionPending(state)) {
        const decision = ai.decideInsurance(
          getEffectiveCount(state),
          system.insuranceIndex,
          getTotalBet(state) / 2,
          state.balance
        );
        state = gameReducer(state, {
          type: decision.action === 'take_insurance' ? 'TAKE_INSURANCE' : 'DECLINE_INSURANCE',
        });
        continue;
      }

      // GameBoard plays the seats before the player once insurance is settled
      const before = getComputerSeatsBeforePlayer(state);
      if (before.some(i => state.computerPlayers[i].hands.some(h => h.status === 'active'))) {
        playSeats(before);
        continue;
      }

      const hand = state.hands[state.activeHandIndex];
      const doubleAllowedForTotal =
        rules.doubleOn === 'any' ||
        (rules.doubleOn === '9-11' && hand.value >= 9 && hand.value <= 11) ||
        (rules.doubleOn === '10-11' && hand.value >= 10 && hand.value <= 11);
      const canDouble =
        hand.cards.length === 2 &&
        state.balance >= hand.bet &&
        (!hand.split || rules.doubleAfterSplit) &&
        doubleAllowedForTotal;
      const canSplit =
        hand.cards.length === 2 &&
        isPair(hand.cards) &&
        hand.splitCount < rules.maxSplits &&
        !(hand.cards[0].rank === 'A' && !rules.canResplitAces && hand.splitCount > 0) &&
        state.balance >= hand.bet;
      const canSurrender = rules.lateSurrender && hand.cards.length === 2 && !hand.split;

      const decision = ai.decideAction(
        hand,
        state.dealerHand[0],
        canDouble,
        canSplit,
        canSurrender,
        getEffectiveCount(state)
      );

      switch (decision.action) {
        case 'hit':
          state = gameReducer(state, { type: 'HIT_CARD', card: shoe.deal(), ...shoeState() });
          break;
        case 'stand':
          state = gameReducer(state, { type: 'STAND' });
          break;
        case 'doubleDown':
          state = gameReducer(state, {
            type: 'DOUBLE_DOWN_CARD',
            card: shoe.deal(),
            ...shoeState(),
          });
          break;
        case 'split': {
          const newCards: [Card, Card] = [shoe.deal(), shoe.deal()];
          state = gameReducer(state, { type: 'SPLIT_CARDS', newCards, ...shoeState() });
          break;
        }
        case 'surrender':
          state = gameReducer(state, { type: 'SURRENDER' });
          break;
        default:
          throw new Error(`unexpected AI action: ${decision.action}`);
      }
    }

    // useGameLogic.playDealerHand
    if (!dealerBlackjack) playSeats(getComputerSeatsAfterPlayer(state));
    const needsDealer = (status: string) => status === 'stand' || status === 'active';
    const dealerMustPlay = seatsStanding || state.hands.some(h => needsDealer(h.status));

    state = gameReducer(state, { type: 'DEALER_REVEAL_HOLE_CARD' });
    state = gameReducer(state, { type: 'UPDATE_COUNT', card: state.dealerHand[1] });
    while (dealerMustPlay && dealer.shouldHit(state.dealerHand)) {
      state = gameReducer(state, { type: 'DEALER_HIT_CARD', card: shoe.deal(), ...shoeState() });
    }
    state = gameReducer(state, {
      type: 'RESOLVE_HANDS',
      dealerValue: HandEvaluator.calculateValue(state.dealerHand),
      dealerBlackjack,
    });

    yield { round, bet, countAtBet, state };
    state = gameReducer(state, { type: 'COMPLETE_ROUND' });
  }
}
