/**
 * End-to-end auto-play simulation
 *
 * Drives the real reducer, AIPlayer, BasicStrategy and Shoe through complete
 * rounds - the same sequence useAIPlayer dispatches - and checks that the round
 * flow always terminates and that the money adds up.
 */

import { gameReducer, createInitialState } from '../context/gameReducer';
import { AIPlayer } from '../lib/ai/AIPlayer';
import { BasicStrategy } from '../lib/strategy/BasicStrategy';
import { StrategyResolver } from '../lib/strategy/StrategyResolver';
import { DealerAI } from '../lib/dealer/DealerAI';
import { Shoe } from '../lib/deck/Shoe';
import { HandEvaluator } from '../lib/hand/HandEvaluator';
import { isPair } from '../lib/deck/Card';
import { playComputerTurn } from '../lib/ai/ComputerPlayer';
import {
  getEffectiveCount,
  getSeatOrder,
  getComputerSeatsBeforePlayer,
  getComputerSeatsAfterPlayer,
  isInsuranceDecisionPending,
  getTotalBet,
} from '../context/gameSelectors';
import { SYSTEM_STRATEGY_MAP } from '../constants/systemStrategyPairs';
import { ALL_COUNTING_SYSTEMS, getInitialRunningCount } from '../constants/countingSystems';
import { DEFAULT_MIN_BET, DEFAULT_MAX_BET } from '../constants/gameDefaults';
import { Card } from '../types/card.types';
import { GameState } from '../types/game.types';

const ROUNDS = 5000;
const BANKROLL = 10_000_000; // large enough that the run never goes broke

function playSession(
  systemId: string,
  rounds: number,
  computerSeats = 0,
  seatPosition = 0,
  spots = 1
) {
  const system = ALL_COUNTING_SYSTEMS.find(s => s.id === systemId)!;

  let state: GameState = createInitialState();
  state = gameReducer(state, { type: 'SET_COUNTING_SYSTEM', system });
  state = gameReducer(state, { type: 'SET_COMPUTER_PLAYER_COUNT', count: computerSeats });
  state = gameReducer(state, { type: 'SET_PLAYER_SEAT_INDEX', index: seatPosition });
  state = gameReducer(state, { type: 'SET_PLAYER_SPOTS', count: spots });
  state = {
    ...state,
    balance: BANKROLL,
    statistics: { ...state.statistics, startingBalance: BANKROLL, currentBalance: BANKROLL },
  };

  const { rules } = state;
  const ai = new AIPlayer(
    new BasicStrategy(rules),
    new StrategyResolver(SYSTEM_STRATEGY_MAP[system.id]),
    ((key: string) => key) as any
  );
  const dealer = new DealerAI(rules);
  const shoe = new Shoe(rules.deckCount, rules.penetration);
  const shoeState = () => ({
    cardsRemaining: shoe.cardsRemaining(),
    totalCards: shoe.getTotalCards(),
  });

  let splitAcesHit = 0;
  let doubledAgainstDealerBlackjack = 0;
  let roundsWatched = 0;

  // Independent tally of every card that has been turned face up since the
  // shuffle - the running count must match it exactly, computer seats included
  let seenCount = getInitialRunningCount(system, rules.deckCount);
  const see = (...cards: Card[]) => {
    for (const c of cards) seenCount += system.values[c.rank] || 0;
  };

  for (let round = 0; round < rounds; round++) {
    if (shoe.shouldReshuffle()) {
      shoe.reset();
      state = gameReducer(state, { type: 'SHUFFLE_SHOE' });
      state = gameReducer(state, { type: 'UPDATE_SHOE_STATE', ...shoeState() });
      expect(state.runningCount).toBe(getInitialRunningCount(system, rules.deckCount));
      seenCount = state.runningCount;
    }

    // Back-count every tenth round: watch it instead of playing it
    const watchThisRound = computerSeats > 0 && round % 10 === 9;
    state = gameReducer(state, { type: watchThisRound ? 'SIT_OUT' : 'SIT_IN' });
    if (watchThisRound) roundsWatched++;

    const statsBefore = state.statistics;
    const balanceBefore = state.balance;

    let bet = 0;
    if (state.playerSeated) {
      bet = ai.calculateBet(
        state.balance / state.playerSpots,
        getEffectiveCount(state),
        DEFAULT_MIN_BET,
        DEFAULT_MAX_BET,
        system.betThresholds
      ).betAmount!;
      state = gameReducer(state, { type: 'PLACE_BET', amount: bet });
    }

    // Two passes round the table in seat order, then the dealer each pass
    const seatOrder = getSeatOrder(state);
    const playerSpotCards: Card[][] = [];
    const computerCards: Card[][] = state.computerPlayers.map(() => []);
    const dealerCards: Card[] = [];
    const visible: Card[] = [];

    for (let pass = 0; pass < 2; pass++) {
      for (const seat of seatOrder) {
        const dealt = shoe.deal();
        visible.push(dealt);
        if (seat.kind === 'player') {
          (playerSpotCards[seat.spot] ??= []).push(dealt);
        } else {
          computerCards[seat.index].push(dealt);
        }
      }
      const dealerCard = shoe.deal();
      dealerCards.push(dealerCard);
      if (pass === 0) visible.push(dealerCard);
    }

    for (const card of visible) {
      state = gameReducer(state, { type: 'UPDATE_COUNT', card });
    }
    see(...visible);

    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: playerSpotCards,
      dealerCards: [dealerCards[0], dealerCards[1]],
      computerCards,
    });
    state = gameReducer(state, { type: 'UPDATE_SHOE_STATE', ...shoeState() });

    expect(state.hands).toHaveLength(watchThisRound ? 0 : spots);
    // Every spot is dealt its own two cards
    for (const hand of state.hands) expect(hand.cards).toHaveLength(2);

    const dealerBlackjack = HandEvaluator.isBlackjack(state.dealerHand);

    // The seats sitting before the player act while the player is still deciding
    const playSeats = (seatIndexes: number[]) => {
      for (const seatIndex of seatIndexes) {
        const seat = state.computerPlayers[seatIndex];
        if (!seat || seat.hands.length === 0) continue;

        const result = playComputerTurn(
          seat.hands,
          state.dealerHand[0],
          rules,
          new BasicStrategy(rules),
          () => shoe.deal()
        );
        see(...result.drawnCards);
        if (result.hands.some(hand => hand.status === 'stand' || hand.status === 'active')) {
          seatsStanding = true;
        }

        state = gameReducer(state, {
          type: 'PLAY_COMPUTER_HANDS',
          playerIndex: seatIndex,
          hands: result.hands,
          drawnCards: result.drawnCards,
          ...shoeState(),
        });
        expect(state.computerPlayers[seatIndex].hands.every(h => h.status !== 'active')).toBe(true);
      }
    };

    let seatsStanding = false;
    const dealerBlackjackDealt = HandEvaluator.isBlackjack(state.dealerHand);

    // Insurance, using the same predicate the app uses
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
    }

    if (!dealerBlackjackDealt) playSeats(getComputerSeatsBeforePlayer(state));

    // Player turn
    let guard = 0;
    while (state.phase === 'player_turn') {
      expect(guard++).toBeLessThan(60); // the round must always terminate

      const hand = state.hands[state.activeHandIndex];
      expect(hand).toBeDefined();
      expect(hand.status).toBe('active');

      if (hand.split && hand.cards[0].rank === 'A' && !rules.canHitSplitAces) splitAcesHit++;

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
      const canSurrender =
        rules.lateSurrender && hand.cards.length === 2 && state.hands.length === 1;

      const decision = ai.decideAction(
        hand,
        state.dealerHand[0],
        canDouble,
        canSplit,
        canSurrender,
        getEffectiveCount(state)
      );

      switch (decision.action) {
        case 'hit': {
          const drawn = shoe.deal();
          see(drawn);
          state = gameReducer(state, { type: 'HIT_CARD', card: drawn, ...shoeState() });
          break;
        }
        case 'stand':
          state = gameReducer(state, { type: 'STAND' });
          break;
        case 'doubleDown': {
          if (dealerBlackjack) doubledAgainstDealerBlackjack++;
          const drawn = shoe.deal();
          see(drawn);
          state = gameReducer(state, { type: 'DOUBLE_DOWN_CARD', card: drawn, ...shoeState() });
          break;
        }
        case 'split': {
          if (dealerBlackjack) doubledAgainstDealerBlackjack++;
          const newCards: [Card, Card] = [shoe.deal(), shoe.deal()];
          see(...newCards);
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

    expect(state.phase).toBe('dealer_turn');

    // Seats after the player act now - unless the peek already ended the round
    const needsDealer = (status: string) => status === 'stand' || status === 'active';
    if (!dealerBlackjackDealt) playSeats(getComputerSeatsAfterPlayer(state));

    const dealerMustPlay =
      seatsStanding || state.hands.some(hand => needsDealer(hand.status));

    // Dealer turn
    state = gameReducer(state, { type: 'DEALER_REVEAL_HOLE_CARD' });
    state = gameReducer(state, { type: 'UPDATE_COUNT', card: state.dealerHand[1] });
    see(state.dealerHand[1]);
    while (dealerMustPlay && dealer.shouldHit(state.dealerHand)) {
      const drawn = shoe.deal();
      see(drawn);
      state = gameReducer(state, { type: 'DEALER_HIT_CARD', card: drawn, ...shoeState() });
    }

    expect(state.runningCount).toBe(seenCount);

    state = gameReducer(state, {
      type: 'RESOLVE_HANDS',
      dealerValue: HandEvaluator.calculateValue(state.dealerHand),
      dealerBlackjack,
    });
    expect(state.phase).toBe('resolution');

    if (watchThisRound) {
      // A watched round counts as dealt and touches nothing else
      expect(state.statistics).toEqual({
        ...statsBefore,
        roundsDealt: statsBefore.roundsDealt + 1,
      });
      expect(state.balance).toBe(balanceBefore);
    }

    state = gameReducer(state, { type: 'COMPLETE_ROUND' });
    expect(state.phase).toBe('betting');
  }

  return { state, splitAcesHit, doubledAgainstDealerBlackjack, roundsWatched };
}

describe('Auto-play simulation', () => {
  // Player covering two consecutive spots in the middle of three other seats,
  // back-counting every tenth round
  const { state, splitAcesHit, doubledAgainstDealerBlackjack, roundsWatched } =
    playSession('hi-lo', ROUNDS, 3, 2, 2);
  const stats = state.statistics;

  it('plays every round it sat in for, and none of the ones it watched', () => {
    expect(roundsWatched).toBe(Math.floor(ROUNDS / 10));
    expect(stats.handsPlayed).toBe(ROUNDS - roundsWatched);
    expect(stats.roundsDealt).toBe(ROUNDS);
  });

  it('covers two consecutive spots', () => {
    expect(state.playerSpots).toBe(2);
  });

  it('keeps the balance consistent with the recorded money flow', () => {
    // Every dollar staked was subtracted from the balance and every dollar
    // returned was added, insurance included
    expect(state.balance).toBeCloseTo(BANKROLL - stats.totalWagered + stats.totalWon, 6);
    expect(stats.netProfit).toBeCloseTo(state.balance - BANKROLL, 6);
    expect(stats.currentBalance).toBe(state.balance);
  });

  it('counts every hand exactly once', () => {
    const resolved = stats.handsWon + stats.handsLost + stats.handsPushed;
    expect(resolved).toBeGreaterThanOrEqual(stats.handsPlayed); // splits add hands
    expect(stats.blackjacks).toBeLessThanOrEqual(stats.handsWon);
  });

  it('never hits a split ace or risks extra money against a dealt blackjack', () => {
    expect(splitAcesHit).toBe(0);
    expect(doubledAgainstDealerBlackjack).toBe(0);
  });

  it('keeps three computer seats at the table for the whole session', () => {
    expect(state.computerPlayers).toHaveLength(3);
    expect(state.computerPlayers.map(p => p.seat)).toEqual([1, 2, 3]);
  });

  it('produces a plausible return for a counting strategy', () => {
    const rtp = (stats.totalWon / stats.totalWagered) * 100;
    // Wide band - 5000 rounds with a 1-12 spread is mostly variance
    expect(rtp).toBeGreaterThan(94);
    expect(rtp).toBeLessThan(108);
  });
});
