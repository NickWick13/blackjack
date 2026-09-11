import { GameState, GamePhase, PlayerHand, ComputerPlayer } from '../types/game.types';
import { GameAction } from './gameActions';
import { HandEvaluator } from '../lib/hand/HandEvaluator';
import { PayoutCalculator } from '../lib/rules/PayoutCalculator';
import {
  VEGAS_STRIP_RULES,
  HI_LO,
  DEFAULT_STARTING_BALANCE,
  DEFAULT_GAME_SPEED,
  MAX_COMPUTER_PLAYERS,
  MAX_PLAYER_SPOTS,
} from '../constants/gameDefaults';
import { createComputerHand } from '../lib/ai/ComputerPlayer';
import { getInitialRunningCount } from '../constants/countingSystems';
import { clampSeatIndex } from './gameSelectors';

/**
 * Index of the next hand still waiting to be played, at or after `from`.
 * Returns -1 when every hand is finished (bust / stand / surrender / blackjack).
 */
function nextActiveHandIndex(hands: PlayerHand[], from: number): number {
  for (let i = from; i < hands.length; i++) {
    if (hands[i].status === 'active') return i;
  }
  return -1;
}

/**
 * Phase + activeHandIndex after a hand finishes (or after new hands appear).
 * Once no hand is active the dealer plays.
 */
/**
 * Build the computer-controlled seats for a given count.
 * Existing seats keep their identity so React can reuse their nodes.
 */
function buildComputerPlayers(count: number, existing: ComputerPlayer[] = []): ComputerPlayer[] {
  const clamped = Math.max(0, Math.min(count, MAX_COMPUTER_PLAYERS));
  return Array.from({ length: clamped }, (_, i) =>
    existing[i] ?? { id: `computer-${i + 1}`, seat: i + 1, hands: [] }
  );
}

function advanceHands(hands: PlayerHand[], currentIndex: number) {
  const next = nextActiveHandIndex(hands, currentIndex);
  return {
    phase: (next === -1 ? 'dealer_turn' : 'player_turn') as GamePhase,
    activeHandIndex: next === -1 ? currentIndex : next,
    allHandsComplete: next === -1,
  };
}

export function createInitialState(): GameState {
  return {
    phase: 'betting',
    rules: VEGAS_STRIP_RULES,
    cardsRemaining: VEGAS_STRIP_RULES.deckCount * 52,
    totalCards: VEGAS_STRIP_RULES.deckCount * 52,
    penetrationReached: false,
    balance: DEFAULT_STARTING_BALANCE,
    currentBet: 0,
    lastBet: 0,
    hands: [],
    activeHandIndex: 0,
    insuranceBet: 0,
    computerPlayers: [],
    playerSeated: true,
    playerSpots: 1,
    playerSeatIndex: 0,
    gameSpeed: DEFAULT_GAME_SPEED,
    dealerHand: [],
    dealerValue: 0,
    dealerHoleCardHidden: false,
    statistics: {
      sessionStart: new Date(),
      handsPlayed: 0,
      roundsDealt: 0,
      handsWon: 0,
      handsLost: 0,
      handsPushed: 0,
      blackjacks: 0,
      busts: 0,
      surrenders: 0,
      startingBalance: DEFAULT_STARTING_BALANCE,
      currentBalance: DEFAULT_STARTING_BALANCE,
      totalWagered: 0,
      totalWon: 0,
      netProfit: 0,
      splitsMade: 0,
      doubleDowns: 0,
      insuranceTaken: 0,
      hardHands: 0,
      softHands: 0,
      pairs: 0,
      correctPlays: 0,
      incorrectPlays: 0,
    },
    balanceHistory: {
      snapshots: [],
      maxSize: 1000,
    },
    runningCount: getInitialRunningCount(HI_LO, VEGAS_STRIP_RULES.deckCount),
    countingSystem: HI_LO,
    showStrategyHint: true,
    showCountDisplay: true,
    showStatsPanel: false,
    message: 'placeBet',
    handHistory: [],
  };
}

/** Actions that only make sense while the player still has a hand to play */
const PLAYER_TURN_ACTIONS = new Set([
  'HIT', 'STAND', 'DOUBLE_DOWN', 'SPLIT', 'SURRENDER',
  'HIT_CARD', 'DOUBLE_DOWN_CARD', 'SPLIT_CARDS',
]);

export function gameReducer(state: GameState, action: GameAction): GameState {
  // Waving insurance off lets the dealer peek, and that peek can end the round
  // before the action the player meant to take ever reaches the table.
  if (PLAYER_TURN_ACTIONS.has(action.type) && state.phase !== 'player_turn') {
    return state;
  }

  switch (action.type) {
    case 'SET_RULES':
      return {
        ...state,
        rules: action.rules,
        // A table that bars mid-shoe entry has no place to watch from
        playerSeated: state.playerSeated || !action.rules.midShoeEntry,
        totalCards: action.rules.deckCount * 52,
        cardsRemaining: action.rules.deckCount * 52,
        // Unbalanced systems anchor their initial running count to the deck count
        runningCount: getInitialRunningCount(state.countingSystem, action.rules.deckCount),
      };

    case 'RESET_GAME':
      return createInitialState();

    case 'PLACE_BET':
      // The bet rides on every spot the player is covering
      if (action.amount * state.playerSpots > state.balance) {
        return { ...state, message: 'insufficientBalance' };
      }
      return {
        ...state,
        currentBet: action.amount,
        message: 'betPlaced',
      };

    case 'CLEAR_BET':
      return {
        ...state,
        currentBet: 0,
        message: 'placeBet',
      };

    case 'DEAL_INITIAL_CARDS': {
      // With no player cards the round is an observation round: the other seats
      // and the dealer play it out while the player watches and counts.
      const isObserving = action.playerCards.length === 0;
      const dealerBlackjack = HandEvaluator.isBlackjack(action.dealerCards);

      const playerHands: PlayerHand[] = action.playerCards.map((cards, spotIndex) => ({
        id: `hand-${spotIndex}`,
        spotIndex,
        cards,
        value: HandEvaluator.calculateValue(cards),
        bet: state.currentBet,
        status: HandEvaluator.isBlackjack(cards) ? 'blackjack' : 'active',
        doubled: false,
        split: false,
        splitCount: 0,
      }));

      const totalBet = state.currentBet * playerHands.length;

      const dealerValue = HandEvaluator.calculateValue([action.dealerCards[0]]);

      // The dealer peeks at the hole card before the player acts. Without the
      // peek the player could double or split into a dealt blackjack and lose
      // that extra money, which is a European (no hole card) rule the strategy
      // tables in this project are not written for.
      // With an Ace up the insurance decision comes first, so the peek is
      // deferred until insurance is taken or declined.
      // A spot dealt a blackjack is already settled and must be stepped over -
      // the player acts on the first spot that still has a decision to make.
      const opening = advanceHands(playerHands, 0);
      const allSpotsBlackjack = !isObserving && opening.allHandsComplete;

      const insurancePending =
        !isObserving &&
        action.dealerCards[0].rank === 'A' &&
        state.rules.insuranceAllowed &&
        !allSpotsBlackjack;
      const roundEndsNow = allSpotsBlackjack || (dealerBlackjack && !insurancePending);

      // Other seats get their two cards from the same shoe
      const computerPlayers = state.computerPlayers.map((player, i) => ({
        ...player,
        hands: action.computerCards?.[i] ? [createComputerHand(action.computerCards[i])] : [],
      }));

      return {
        ...state,
        // Nobody to act for when observing: straight to the other seats
        phase: isObserving || roundEndsNow ? 'dealer_turn' : 'player_turn',
        activeHandIndex: opening.activeHandIndex,
        hands: playerHands,
        computerPlayers,
        dealerHand: action.dealerCards,
        dealerValue,
        dealerHoleCardHidden: true,
        // An observation round costs nothing and wagers nothing
        balance: isObserving ? state.balance : state.balance - totalBet,
        lastBet: isObserving ? state.lastBet : state.currentBet,
        message: isObserving
          ? 'observingRound'
          : allSpotsBlackjack
            ? 'blackjack'
            : dealerBlackjack && !insurancePending
              ? 'dealerBlackjack'
              : 'yourTurn',
        statistics: isObserving
          ? state.statistics
          : {
              ...state.statistics,
              totalWagered: state.statistics.totalWagered + totalBet,
            },
      };
    }

    case 'TAKE_INSURANCE': {
      // Insurance is exactly half the money on the table, all spots included
      const insuranceAmount =
        state.hands.reduce((sum, hand) => sum + hand.bet, 0) / 2;
      if (state.balance < insuranceAmount) {
        return { ...state, message: 'insufficientBalance' };
      }

      // The peek happens right after the insurance decision
      const dealerHasBlackjack = HandEvaluator.isBlackjack(state.dealerHand);

      return {
        ...state,
        insuranceBet: insuranceAmount,
        balance: state.balance - insuranceAmount,
        phase: dealerHasBlackjack ? 'dealer_turn' : state.phase,
        message: dealerHasBlackjack ? 'dealerBlackjack' : 'insuranceTaken',
        statistics: {
          ...state.statistics,
          insuranceTaken: state.statistics.insuranceTaken + 1,
          totalWagered: state.statistics.totalWagered + insuranceAmount,
        },
      };
    }

    case 'DECLINE_INSURANCE': {
      const dealerHasBlackjack = HandEvaluator.isBlackjack(state.dealerHand);
      return {
        ...state,
        insuranceBet: -1, // -1 indicates insurance was declined
        phase: dealerHasBlackjack ? 'dealer_turn' : state.phase,
        message: dealerHasBlackjack ? 'dealerBlackjack' : 'insuranceDeclined',
      };
    }

    case 'HIT': {
      const newHands = [...state.hands];
      const currentHand = { ...newHands[state.activeHandIndex] };
      currentHand.cards = [...currentHand.cards, action.card];
      currentHand.value = HandEvaluator.calculateValue(currentHand.cards);

      if (currentHand.value > 21) {
        currentHand.status = 'bust';
        newHands[state.activeHandIndex] = currentHand;

        const { phase, activeHandIndex } = advanceHands(newHands, state.activeHandIndex);

        return {
          ...state,
          hands: newHands,
          phase,
          activeHandIndex,
          message: 'bust',
        };
      }

      newHands[state.activeHandIndex] = currentHand;

      return {
        ...state,
        hands: newHands,
        message: 'yourTurn',
      };
    }

    case 'STAND': {
      const newHands = [...state.hands];
      newHands[state.activeHandIndex] = {
        ...newHands[state.activeHandIndex],
        status: 'stand',
      };

      const { phase, activeHandIndex, allHandsComplete } = advanceHands(
        newHands,
        state.activeHandIndex
      );

      return {
        ...state,
        hands: newHands,
        phase,
        activeHandIndex,
        message: allHandsComplete ? 'dealerTurn' : 'yourTurn',
      };
    }

    case 'DOUBLE_DOWN': {
      if (state.balance < state.hands[state.activeHandIndex].bet) {
        return { ...state, message: 'insufficientToDouble' };
      }

      const newHands = [...state.hands];
      const currentHand = { ...newHands[state.activeHandIndex] };
      currentHand.cards = [...currentHand.cards, action.card];
      currentHand.value = HandEvaluator.calculateValue(currentHand.cards);
      currentHand.bet *= 2;
      currentHand.doubled = true;

      if (currentHand.value > 21) {
        currentHand.status = 'bust';
      } else {
        currentHand.status = 'stand';
      }

      newHands[state.activeHandIndex] = currentHand;

      const { phase, activeHandIndex, allHandsComplete } = advanceHands(
        newHands,
        state.activeHandIndex
      );

      return {
        ...state,
        hands: newHands,
        balance: state.balance - currentHand.bet / 2,
        phase,
        activeHandIndex,
        statistics: {
          ...state.statistics,
          doubleDowns: state.statistics.doubleDowns + 1,
          totalWagered: state.statistics.totalWagered + currentHand.bet / 2,
        },
        message: currentHand.value > 21 ? 'bust' : (allHandsComplete ? 'dealerTurn' : 'yourTurn'),
      };
    }

    case 'SPLIT': {
      const currentHand = state.hands[state.activeHandIndex];
      if (state.balance < currentHand.bet) {
        return { ...state, message: 'insufficientToSplit' };
      }

      const newHands = [...state.hands];

      const hand1: PlayerHand = {
        id: `hand-${state.activeHandIndex}-1`,
        spotIndex: currentHand.spotIndex,
        cards: [currentHand.cards[0], action.newCards[0]],
        value: HandEvaluator.calculateValue([currentHand.cards[0], action.newCards[0]]),
        bet: currentHand.bet,
        status: 'active',
        doubled: false,
        split: true,
        splitCount: currentHand.splitCount + 1,
      };

      const hand2: PlayerHand = {
        id: `hand-${state.activeHandIndex}-2`,
        spotIndex: currentHand.spotIndex,
        cards: [currentHand.cards[1], action.newCards[1]],
        value: HandEvaluator.calculateValue([currentHand.cards[1], action.newCards[1]]),
        bet: currentHand.bet,
        status: 'active',
        doubled: false,
        split: true,
        splitCount: currentHand.splitCount + 1,
      };

      newHands.splice(state.activeHandIndex, 1, hand1, hand2);

      return {
        ...state,
        hands: newHands,
        balance: state.balance - currentHand.bet,
        statistics: {
          ...state.statistics,
          splitsMade: state.statistics.splitsMade + 1,
          totalWagered: state.statistics.totalWagered + currentHand.bet,
        },
        message: 'splitPlayFirstHand',
      };
    }

    case 'SURRENDER': {
      const newHands = [...state.hands];
      newHands[state.activeHandIndex] = {
        ...newHands[state.activeHandIndex],
        status: 'surrender',
      };

      // Surrender only ends THIS hand. Jumping straight to the dealer left any
      // remaining split hands unplayed - they were settled on whatever two cards
      // they happened to be holding.
      const { phase, activeHandIndex } = advanceHands(newHands, state.activeHandIndex);

      return {
        ...state,
        hands: newHands,
        phase,
        activeHandIndex,
        statistics: {
          ...state.statistics,
          surrenders: state.statistics.surrenders + 1,
        },
        message: 'surrendered',
      };
    }

    // ===== COMPOUND ACTIONS (Performance Optimized) =====
    // These actions combine multiple state updates into a single dispatch
    // to reduce re-renders from 3 per action to 1 (66% improvement)

    case 'HIT_CARD': {
      // Combine HIT + UPDATE_COUNT + UPDATE_SHOE_STATE
      const newHands = [...state.hands];
      const currentHand = { ...newHands[state.activeHandIndex] };
      currentHand.cards = [...currentHand.cards, action.card];
      currentHand.value = HandEvaluator.calculateValue(currentHand.cards);

      // Update card count
      const countValue = state.countingSystem.values[action.card.rank] || 0;
      const newRunningCount = state.runningCount + countValue;

      if (currentHand.value > 21) {
        currentHand.status = 'bust';
        newHands[state.activeHandIndex] = currentHand;

        const { phase, activeHandIndex } = advanceHands(newHands, state.activeHandIndex);

        return {
          ...state,
          hands: newHands,
          phase,
          activeHandIndex,
          message: 'bust',
          runningCount: newRunningCount,
          cardsRemaining: action.cardsRemaining,
          totalCards: action.totalCards,
          penetrationReached: action.cardsRemaining / action.totalCards <= (1 - state.rules.penetration),
        };
      }

      newHands[state.activeHandIndex] = currentHand;

      return {
        ...state,
        hands: newHands,
        message: 'yourTurn',
        runningCount: newRunningCount,
        cardsRemaining: action.cardsRemaining,
        totalCards: action.totalCards,
        penetrationReached: action.cardsRemaining / action.totalCards <= (1 - state.rules.penetration),
      };
    }

    case 'DOUBLE_DOWN_CARD': {
      // Combine DOUBLE_DOWN + UPDATE_COUNT + UPDATE_SHOE_STATE
      if (state.balance < state.hands[state.activeHandIndex].bet) {
        return { ...state, message: 'insufficientToDouble' };
      }

      const newHands = [...state.hands];
      const currentHand = { ...newHands[state.activeHandIndex] };
      currentHand.cards = [...currentHand.cards, action.card];
      currentHand.value = HandEvaluator.calculateValue(currentHand.cards);
      currentHand.bet *= 2;
      currentHand.doubled = true;
      currentHand.status = currentHand.value > 21 ? 'bust' : 'stand';

      // Update card count
      const countValue = state.countingSystem.values[action.card.rank] || 0;
      const newRunningCount = state.runningCount + countValue;

      newHands[state.activeHandIndex] = currentHand;

      const { phase, activeHandIndex, allHandsComplete } = advanceHands(
        newHands,
        state.activeHandIndex
      );

      return {
        ...state,
        hands: newHands,
        balance: state.balance - currentHand.bet / 2,
        phase,
        activeHandIndex,
        statistics: {
          ...state.statistics,
          doubleDowns: state.statistics.doubleDowns + 1,
          totalWagered: state.statistics.totalWagered + (currentHand.bet / 2),
        },
        message: currentHand.value > 21 ? 'bust' : (allHandsComplete ? 'dealerTurn' : 'yourTurn'),
        runningCount: newRunningCount,
        cardsRemaining: action.cardsRemaining,
        totalCards: action.totalCards,
        penetrationReached: action.cardsRemaining / action.totalCards <= (1 - state.rules.penetration),
      };
    }

    case 'SPLIT_CARDS': {
      // Combine SPLIT + UPDATE_COUNT (x2) + UPDATE_SHOE_STATE
      if (state.balance < state.hands[state.activeHandIndex].bet) {
        return { ...state, message: 'insufficientToSplit' };
      }

      const originalHand = state.hands[state.activeHandIndex];
      const newHands = [...state.hands];

      // Create two new hands
      const hand1: PlayerHand = {
        ...originalHand,
        id: `${originalHand.id}-1`,
        cards: [originalHand.cards[0], action.newCards[0]],
        value: HandEvaluator.calculateValue([originalHand.cards[0], action.newCards[0]]),
        status: 'active' as const,
        split: true,
        splitCount: originalHand.splitCount + 1,
      };

      const hand2: PlayerHand = {
        ...originalHand,
        id: `${originalHand.id}-2`,
        cards: [originalHand.cards[1], action.newCards[1]],
        value: HandEvaluator.calculateValue([originalHand.cards[1], action.newCards[1]]),
        status: 'active' as const,
        split: true,
        splitCount: originalHand.splitCount + 1,
      };

      // Split aces receive exactly one card each unless the rules say otherwise
      const splitAces = originalHand.cards[0].rank === 'A' && !state.rules.canHitSplitAces;
      if (splitAces) {
        hand1.status = 'stand';
        hand2.status = 'stand';
      }

      newHands.splice(state.activeHandIndex, 1, hand1, hand2);

      // Update card count for both new cards
      const countValue1 = state.countingSystem.values[action.newCards[0].rank] || 0;
      const countValue2 = state.countingSystem.values[action.newCards[1].rank] || 0;
      const newRunningCount = state.runningCount + countValue1 + countValue2;

      const { phase, activeHandIndex, allHandsComplete } = advanceHands(
        newHands,
        state.activeHandIndex
      );

      return {
        ...state,
        hands: newHands,
        balance: state.balance - originalHand.bet,
        phase,
        activeHandIndex,
        statistics: {
          ...state.statistics,
          splitsMade: state.statistics.splitsMade + 1,
          totalWagered: state.statistics.totalWagered + originalHand.bet,
        },
        message: allHandsComplete ? 'dealerTurn' : 'splitPlayFirstHand',
        runningCount: newRunningCount,
        cardsRemaining: action.cardsRemaining,
        totalCards: action.totalCards,
        penetrationReached: action.cardsRemaining / action.totalCards <= (1 - state.rules.penetration),
      };
    }

    case 'SET_COMPUTER_PLAYER_COUNT': {
      // Seats can only be added or removed between rounds
      if (state.phase !== 'betting' && state.phase !== 'resolution') return state;
      const computerPlayers = buildComputerPlayers(action.count, state.computerPlayers);
      return {
        ...state,
        computerPlayers,
        playerSeatIndex: clampSeatIndex(state.playerSeatIndex, computerPlayers.length),
      };
    }

    case 'SIT_IN': {
      if (state.phase !== 'betting' && state.phase !== 'resolution') return state;
      if (state.playerSeated) return state;
      // "No mid-shoe entry": once the shoe has been dealt into, the only ways
      // back in are the shuffle or a different table
      if (!state.rules.midShoeEntry && state.cardsRemaining < state.totalCards) {
        return { ...state, message: 'noMidShoeEntry' };
      }
      return { ...state, playerSeated: true, message: 'joinedTable' };
    }

    case 'SIT_OUT':
      if (state.phase !== 'betting' && state.phase !== 'resolution') return state;
      if (!state.playerSeated) return state;
      // No mid-shoe entry means no way back in: watching is not offered at all
      if (!state.rules.midShoeEntry) {
        return { ...state, message: 'noWatchingHere' };
      }
      // Step away from the bet as well - nothing is riding on the next round
      return {
        ...state,
        playerSeated: false,
        hands: [],
        currentBet: 0,
        message: 'watchingTable',
      };

    case 'SET_PLAYER_SPOTS':
      if (state.phase !== 'betting' && state.phase !== 'resolution') return state;
      return {
        ...state,
        playerSpots: Math.max(1, Math.min(action.count, MAX_PLAYER_SPOTS)),
      };

    // Allowed mid-round: the next timer picks the new pace up
    case 'SET_GAME_SPEED':
      return { ...state, gameSpeed: Math.max(10, action.speed) };

    case 'SET_PLAYER_SEAT_INDEX':
      if (state.phase !== 'betting' && state.phase !== 'resolution') return state;
      return {
        ...state,
        playerSeatIndex: clampSeatIndex(action.index, state.computerPlayers.length),
      };

    case 'PLAY_COMPUTER_HANDS': {
      // A computer seat plays its whole turn at once - it has no decisions the
      // player waits on - and every card it drew goes into the running count.
      const countDelta = action.drawnCards.reduce(
        (sum, card) => sum + (state.countingSystem.values[card.rank] || 0),
        0
      );

      const computerPlayers = state.computerPlayers.map((player, i) =>
        i === action.playerIndex ? { ...player, hands: action.hands } : player
      );

      return {
        ...state,
        computerPlayers,
        runningCount: state.runningCount + countDelta,
        cardsRemaining: action.cardsRemaining,
        totalCards: action.totalCards,
        penetrationReached: action.cardsRemaining / action.totalCards <= (1 - state.rules.penetration),
      };
    }

    case 'DEALER_HIT_CARD': {
      // Combine DEALER_HIT + UPDATE_COUNT + UPDATE_SHOE_STATE
      const newDealerHand = [...state.dealerHand, action.card];
      const dealerValue = HandEvaluator.calculateValue(newDealerHand);

      // Update card count
      const countValue = state.countingSystem.values[action.card.rank] || 0;
      const newRunningCount = state.runningCount + countValue;

      return {
        ...state,
        dealerHand: newDealerHand,
        dealerValue,
        message: dealerValue > 21 ? 'dealerBusts' : 'dealerHits',
        runningCount: newRunningCount,
        cardsRemaining: action.cardsRemaining,
        totalCards: action.totalCards,
        penetrationReached: action.cardsRemaining / action.totalCards <= (1 - state.rules.penetration),
      };
    }

    // ===== END COMPOUND ACTIONS =====

    case 'DEALER_REVEAL_HOLE_CARD':
      return {
        ...state,
        dealerHoleCardHidden: false,
        dealerValue: HandEvaluator.calculateValue(state.dealerHand),
        message: 'dealerRevealsHoleCard',
      };

    case 'DEALER_HIT': {
      const newDealerHand = [...state.dealerHand, action.card];
      const dealerValue = HandEvaluator.calculateValue(newDealerHand);

      return {
        ...state,
        dealerHand: newDealerHand,
        dealerValue,
        message: dealerValue > 21 ? 'dealerBusts' : 'dealerHits',
      };
    }

    case 'DEALER_STAND':
      return {
        ...state,
        message: 'dealerStands',
      };

    case 'RESOLVE_HANDS': {
      // 防禦性檢查：防止重複結算（只有在已經是 resolution 且手牌已經有結果時才阻止）
      if (state.phase === 'resolution' && state.hands.length > 0 && state.hands[0].result) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('[gameReducer] RESOLVE_HANDS called twice - ignoring duplicate');
        }
        return state;
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('[gameReducer] RESOLVE_HANDS called', {
          phase: state.phase,
          balance: state.balance,
          hands: state.hands.length,
          timestamp: Date.now(),
          dealerValue: action.dealerValue,
          dealerHand: state.dealerHand.map(c => `${c.rank}${c.suit}`).join(','),
        });
      }

      const dealerBlackjack = HandEvaluator.isBlackjack(state.dealerHand);
      let totalPayout = 0;
      let handsWon = 0;
      let handsLost = 0;
      let handsPushed = 0;
      let blackjacks = 0;
      let busts = 0;

      const resolvedHands = state.hands.map(hand => {
        if (process.env.NODE_ENV === 'development') {
          console.log('[gameReducer] Calculating payout for hand:', {
            playerCards: hand.cards.map(c => `${c.rank}${c.suit}`).join(','),
            playerValue: hand.value,
            playerStatus: hand.status,
            dealerValue: action.dealerValue,
            bet: hand.bet,
          });
        }

        const payoutResult = PayoutCalculator.calculatePayout(
          hand,
          action.dealerValue,
          dealerBlackjack,
          state.rules
        );

        if (process.env.NODE_ENV === 'development') {
          console.log('[gameReducer] Payout result:', {
            result: payoutResult.result,
            payout: payoutResult.payout,
          });
        }

        totalPayout += payoutResult.payout;

        // Count wins (including blackjack)
        if (payoutResult.result === 'win') handsWon++;
        if (payoutResult.result === 'blackjack') {
          blackjacks++;
          handsWon++;
        }

        // Count losses (including bust and surrender)
        if (payoutResult.result === 'lose') handsLost++;
        if (payoutResult.result === 'bust') {
          busts++;
          handsLost++;
        }
        if (payoutResult.result === 'surrender') {
          handsLost++;
        }

        // Count pushes
        if (payoutResult.result === 'push') handsPushed++;

        return {
          ...hand,
          result: payoutResult.result,
          payout: payoutResult.payout,
        };
      });

      // Settle the insurance side bet. This was never paid out before: the
      // stake was deducted when insurance was taken and simply vanished, so
      // insurance lost 100% of its stake even when the dealer had blackjack.
      const insurancePayout = PayoutCalculator.calculateInsurancePayout(
        state.insuranceBet,
        dealerBlackjack
      );
      totalPayout += insurancePayout;

      // Every round that reaches the table counts as dealt, played or watched
      const roundsDealt = state.statistics.roundsDealt + 1;

      // An observation round has no hands of the player's own: nothing is won,
      // nothing is lost, and it must not show up in the statistics or the
      // balance history as a hand played.
      if (state.hands.length === 0) {
        return {
          ...state,
          phase: 'resolution',
          message: 'roundComplete',
          statistics: { ...state.statistics, roundsDealt },
        };
      }

      // Calculate new balance
      const newBalance = state.balance + totalPayout;
      const newHandNumber = state.statistics.handsPlayed + 1;

      // Create balance snapshot
      const newSnapshot = {
        balance: newBalance,
        timestamp: Date.now(),
        handNumber: newHandNumber,
      };

      // Keep only last 1000 snapshots
      const updatedSnapshots = [
        ...state.balanceHistory.snapshots,
        newSnapshot,
      ].slice(-1000);

      return {
        ...state,
        hands: resolvedHands,
        balance: newBalance,
        phase: 'resolution',
        balanceHistory: {
          ...state.balanceHistory,
          snapshots: updatedSnapshots,
        },
        statistics: {
          ...state.statistics,
          handsPlayed: newHandNumber,
          roundsDealt,
          handsWon: state.statistics.handsWon + handsWon,
          handsLost: state.statistics.handsLost + handsLost,
          handsPushed: state.statistics.handsPushed + handsPushed,
          blackjacks: state.statistics.blackjacks + blackjacks,
          busts: state.statistics.busts + busts,
          totalWon: state.statistics.totalWon + totalPayout,
          currentBalance: newBalance,
          netProfit: newBalance - state.statistics.startingBalance,
        },
        message: 'roundComplete',
      };
    }

    case 'COMPLETE_ROUND':
      return {
        ...state,
        phase: 'betting',
        hands: [],
        computerPlayers: state.computerPlayers.map(player => ({ ...player, hands: [] })),
        dealerHand: [],
        dealerValue: 0,
        dealerHoleCardHidden: false,
        currentBet: state.playerSeated ? state.lastBet : 0, // Restore previous bet
        activeHandIndex: 0,
        insuranceBet: 0,
        message: state.playerSeated ? 'placeNextBet' : 'watchingTable',
      };

    case 'UPDATE_COUNT':
      const countValue = state.countingSystem.values[action.card.rank] || 0;
      const newRunningCount = state.runningCount + countValue;

      return {
        ...state,
        runningCount: newRunningCount,
      };

    case 'RESET_COUNT':
      return {
        ...state,
        runningCount: getInitialRunningCount(state.countingSystem, state.rules.deckCount),
      };

    case 'SET_COUNTING_SYSTEM':
      return {
        ...state,
        countingSystem: action.system,
        runningCount: getInitialRunningCount(action.system, state.rules.deckCount),
      };

    case 'TOGGLE_STRATEGY_HINT':
      return {
        ...state,
        showStrategyHint: !state.showStrategyHint,
      };

    case 'TOGGLE_COUNT_DISPLAY':
      return {
        ...state,
        showCountDisplay: !state.showCountDisplay,
      };

    case 'TOGGLE_STATS_PANEL':
      return {
        ...state,
        showStatsPanel: !state.showStatsPanel,
      };

    case 'UPDATE_SHOE_STATE':
      return {
        ...state,
        cardsRemaining: action.cardsRemaining,
        totalCards: action.totalCards,
        penetrationReached: action.cardsRemaining / action.totalCards <= (1 - state.rules.penetration),
      };

    case 'SHUFFLE_SHOE':
      return {
        ...state,
        cardsRemaining: state.totalCards,
        penetrationReached: false,
        runningCount: getInitialRunningCount(state.countingSystem, state.rules.deckCount),
        message: 'shoeShuffled',
      };

    case 'CHANGE_TABLE':
      // Walk away from a shoe: a freshly shuffled deck and a count back at its
      // starting value. Balance and statistics carry over to the new table.
      return {
        ...state,
        phase: 'betting',
        hands: [],
        computerPlayers: state.computerPlayers.map(player => ({ ...player, hands: [] })),
        dealerHand: [],
        dealerValue: 0,
        dealerHoleCardHidden: false,
        activeHandIndex: 0,
        insuranceBet: 0,
        cardsRemaining: action.cardsRemaining,
        totalCards: action.totalCards,
        penetrationReached: false,
        runningCount: getInitialRunningCount(state.countingSystem, state.rules.deckCount),
        message: 'tableChanged',
      };

    case 'SET_MESSAGE':
      return {
        ...state,
        message: action.message,
      };

    default:
      return state;
  }
}
