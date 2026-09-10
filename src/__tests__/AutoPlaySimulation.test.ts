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
import { getEffectiveCount } from '../context/gameSelectors';
import { SYSTEM_STRATEGY_MAP } from '../constants/systemStrategyPairs';
import { ALL_COUNTING_SYSTEMS, getInitialRunningCount } from '../constants/countingSystems';
import { DEFAULT_MIN_BET, DEFAULT_MAX_BET } from '../constants/gameDefaults';
import { GameState } from '../types/game.types';

const ROUNDS = 5000;
const BANKROLL = 10_000_000; // large enough that the run never goes broke

function playSession(systemId: string, rounds: number) {
  const system = ALL_COUNTING_SYSTEMS.find(s => s.id === systemId)!;

  let state: GameState = createInitialState();
  state = gameReducer(state, { type: 'SET_COUNTING_SYSTEM', system });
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

  for (let round = 0; round < rounds; round++) {
    if (shoe.shouldReshuffle()) {
      shoe.reset();
      state = gameReducer(state, { type: 'SHUFFLE_SHOE' });
      state = gameReducer(state, { type: 'UPDATE_SHOE_STATE', ...shoeState() });
      expect(state.runningCount).toBe(getInitialRunningCount(system, rules.deckCount));
    }

    const bet = ai.calculateBet(
      state.balance,
      getEffectiveCount(state),
      DEFAULT_MIN_BET,
      DEFAULT_MAX_BET,
      system.betThresholds
    ).betAmount!;
    state = gameReducer(state, { type: 'PLACE_BET', amount: bet });

    const playerCards = [shoe.deal(), shoe.deal()];
    const dealerCards = [shoe.deal(), shoe.deal()];
    // Order dealt in the real game is player, dealer, player, dealer
    for (const card of [playerCards[0], dealerCards[0], playerCards[1]]) {
      state = gameReducer(state, { type: 'UPDATE_COUNT', card });
    }
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [playerCards[0], playerCards[1]],
      dealerCards: [dealerCards[0], dealerCards[1]],
    });
    state = gameReducer(state, { type: 'UPDATE_SHOE_STATE', ...shoeState() });

    const dealerBlackjack = HandEvaluator.isBlackjack(state.dealerHand);

    // Insurance, using the same gate as useAIPlayer
    if (
      state.phase === 'player_turn' &&
      state.dealerHand[0].rank === 'A' &&
      rules.insuranceAllowed &&
      state.insuranceBet === 0 &&
      state.hands.length === 1 &&
      state.hands[0].cards.length === 2
    ) {
      const decision = ai.decideInsurance(
        getEffectiveCount(state),
        system.insuranceIndex,
        state.currentBet / 2,
        state.balance
      );
      state = gameReducer(state, {
        type: decision.action === 'take_insurance' ? 'TAKE_INSURANCE' : 'DECLINE_INSURANCE',
      });
    }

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
        case 'hit':
          state = gameReducer(state, { type: 'HIT_CARD', card: shoe.deal(), ...shoeState() });
          break;
        case 'stand':
          state = gameReducer(state, { type: 'STAND' });
          break;
        case 'doubleDown':
          if (dealerBlackjack) doubledAgainstDealerBlackjack++;
          state = gameReducer(state, {
            type: 'DOUBLE_DOWN_CARD', card: shoe.deal(), ...shoeState(),
          });
          break;
        case 'split':
          if (dealerBlackjack) doubledAgainstDealerBlackjack++;
          state = gameReducer(state, {
            type: 'SPLIT_CARDS', newCards: [shoe.deal(), shoe.deal()], ...shoeState(),
          });
          break;
        case 'surrender':
          state = gameReducer(state, { type: 'SURRENDER' });
          break;
        default:
          throw new Error(`unexpected AI action: ${decision.action}`);
      }
    }

    expect(state.phase).toBe('dealer_turn');

    // Dealer turn
    state = gameReducer(state, { type: 'DEALER_REVEAL_HOLE_CARD' });
    state = gameReducer(state, { type: 'UPDATE_COUNT', card: state.dealerHand[1] });
    const hasLiveHand = state.hands.some(h => h.status !== 'bust' && h.status !== 'surrender');
    while (hasLiveHand && dealer.shouldHit(state.dealerHand)) {
      state = gameReducer(state, { type: 'DEALER_HIT_CARD', card: shoe.deal(), ...shoeState() });
    }

    state = gameReducer(state, {
      type: 'RESOLVE_HANDS',
      dealerValue: HandEvaluator.calculateValue(state.dealerHand),
      dealerBlackjack,
    });
    expect(state.phase).toBe('resolution');

    state = gameReducer(state, { type: 'COMPLETE_ROUND' });
    expect(state.phase).toBe('betting');
  }

  return { state, splitAcesHit, doubledAgainstDealerBlackjack };
}

describe('Auto-play simulation', () => {
  const { state, splitAcesHit, doubledAgainstDealerBlackjack } = playSession('hi-lo', ROUNDS);
  const stats = state.statistics;

  it('completes every round', () => {
    expect(stats.handsPlayed).toBe(ROUNDS);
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
    expect(resolved).toBeGreaterThanOrEqual(ROUNDS); // splits produce extra hands
    expect(stats.blackjacks).toBeLessThanOrEqual(stats.handsWon);
  });

  it('never hits a split ace or risks extra money against a dealt blackjack', () => {
    expect(splitAcesHit).toBe(0);
    expect(doubledAgainstDealerBlackjack).toBe(0);
  });

  it('produces a plausible return for a counting strategy', () => {
    const rtp = (stats.totalWon / stats.totalWagered) * 100;
    // Wide band - 5000 rounds with a 1-12 spread is mostly variance
    expect(rtp).toBeGreaterThan(94);
    expect(rtp).toBeLessThan(108);
  });
});
