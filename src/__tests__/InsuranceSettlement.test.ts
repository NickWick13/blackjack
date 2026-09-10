/**
 * Insurance settlement
 *
 * Insurance costs exactly half the original bet and pays 2:1 when the dealer
 * has blackjack. Both halves of that used to be wrong: the cost was rounded up
 * against the player, and the payout was never credited at all - RESOLVE_HANDS
 * never called calculateInsurancePayout, so an insurance bet lost 100% of its
 * stake even when the dealer turned over a blackjack.
 */

import { PayoutCalculator } from '../lib/rules/PayoutCalculator';
import { gameReducer, createInitialState } from '../context/gameReducer';
import { Card } from '../types/card.types';
import { GameState } from '../types/game.types';

const card = (rank: Card['rank'], suit: Card['suit'] = 'spades'): Card => ({ rank, suit });

describe('Insurance settlement', () => {
  describe('calculateInsurancePayout', () => {
    it('returns stake + 2x winnings when the dealer has blackjack', () => {
      expect(PayoutCalculator.calculateInsurancePayout(50, true)).toBe(150);
      expect(PayoutCalculator.calculateInsurancePayout(12.5, true)).toBe(37.5);
    });

    it('returns nothing when the dealer does not have blackjack', () => {
      expect(PayoutCalculator.calculateInsurancePayout(50, false)).toBe(0);
    });

    it('treats a declined bet (-1) as no bet', () => {
      expect(PayoutCalculator.calculateInsurancePayout(-1, true)).toBe(0);
      expect(PayoutCalculator.calculateInsurancePayout(0, true)).toBe(0);
    });
  });

  describe('through the reducer', () => {
    /** Deal a round with the dealer showing an Ace */
    const dealRound = (holeCard: Card): GameState => {
      let state = createInitialState();
      state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
      return gameReducer(state, {
        type: 'DEAL_INITIAL_CARDS',
        playerCards: [[card('10'), card('7', 'hearts')]],
        dealerCards: [card('A'), holeCard],
      });
    };

    it('costs exactly half the bet', () => {
      const dealt = dealRound(card('9', 'clubs'));
      const balanceBefore = dealt.balance;

      const insured = gameReducer(dealt, { type: 'TAKE_INSURANCE' });

      expect(insured.insuranceBet).toBe(50);
      expect(insured.balance).toBe(balanceBefore - 50);
      expect(insured.statistics.insuranceTaken).toBe(1);
      expect(insured.statistics.totalWagered).toBe(150); // 100 bet + 50 insurance
    });

    it('pays 2:1 when the dealer has blackjack', () => {
      const dealt = dealRound(card('K', 'clubs'));
      const insured = gameReducer(dealt, { type: 'TAKE_INSURANCE' });

      // Dealer peeked and has blackjack, so the round is already over
      expect(insured.phase).toBe('dealer_turn');

      const resolved = gameReducer(insured, {
        type: 'RESOLVE_HANDS',
        dealerValue: 21,
        dealerBlackjack: true,
      });

      // Main hand loses 100, insurance returns 150 (50 stake + 100 winnings)
      expect(resolved.balance).toBe(insured.balance + 150);
      expect(resolved.balance).toBe(createInitialState().balance);
    });

    it('loses the insurance stake when the dealer has no blackjack', () => {
      const dealt = dealRound(card('9', 'clubs'));
      const insured = gameReducer(dealt, { type: 'TAKE_INSURANCE' });

      // No blackjack, so the player keeps playing the hand
      expect(insured.phase).toBe('player_turn');

      const resolved = gameReducer(insured, {
        type: 'RESOLVE_HANDS',
        dealerValue: 20,
        dealerBlackjack: false,
      });

      expect(resolved.balance).toBe(insured.balance);
    });

    it('declining insurance ends the round when the dealer has blackjack', () => {
      const dealt = dealRound(card('K', 'clubs'));
      const declined = gameReducer(dealt, { type: 'DECLINE_INSURANCE' });

      expect(declined.insuranceBet).toBe(-1);
      expect(declined.phase).toBe('dealer_turn');

      const resolved = gameReducer(declined, {
        type: 'RESOLVE_HANDS',
        dealerValue: 21,
        dealerBlackjack: true,
      });

      expect(resolved.balance).toBe(declined.balance); // lost the main bet only
    });
  });
});
