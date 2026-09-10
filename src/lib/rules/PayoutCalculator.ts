import { PlayerHand, GameRules } from '../../types/game.types';
import { HandResult } from '../../types/stats.types';
import { HandEvaluator } from '../hand/HandEvaluator';

/**
 * Round to whole cents.
 *
 * Payouts are exact rather than floored, so a 6:5 payout like 55 * 2.2 would
 * otherwise land on 121.00000000000001 and let float noise accumulate in the
 * balance.
 */
function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export interface PayoutResult {
  result: HandResult;
  payout: number;
}

export class PayoutCalculator {
  static calculatePayout(
    playerHand: PlayerHand,
    dealerValue: number,
    dealerBlackjack: boolean,
    rules: GameRules
  ): PayoutResult {
    const playerValue = playerHand.value;
    const playerBlackjack = playerHand.status === 'blackjack';

    // Handle surrender
    if (playerHand.status === 'surrender') {
      return {
        result: 'surrender',
        // Exact half - rounding this down cost the player real EV on every
        // odd-sized bet (a $25 surrender returned $12 instead of $12.50)
        payout: playerHand.bet * 0.5,
      };
    }

    // Handle player bust
    if (playerHand.status === 'bust' || playerValue > 21) {
      return {
        result: 'bust',
        payout: 0, // Lose entire bet
      };
    }

    // Handle blackjack
    if (playerBlackjack) {
      if (dealerBlackjack) {
        return {
          result: 'push',
          payout: playerHand.bet, // Return original bet
        };
      }
      return {
        result: 'blackjack',
        // Exact 3:2 (or 6:5) - flooring this shaved $0.50 off every blackjack
        // paid on an odd-sized bet, worth ~0.06% of the player's total action
        payout: roundMoney(playerHand.bet * (1 + rules.blackjackPayout)), // Bet + winnings
      };
    }

    // If dealer has blackjack and player doesn't, player loses
    if (dealerBlackjack) {
      return {
        result: 'lose',
        payout: 0,
      };
    }

    // Compare values
    if (dealerValue > 21) {
      // Dealer bust, player wins
      return {
        result: 'win',
        payout: playerHand.bet * 2, // Bet + equal winnings
      };
    }

    if (playerValue > dealerValue) {
      return {
        result: 'win',
        payout: playerHand.bet * 2,
      };
    }

    if (playerValue === dealerValue) {
      return {
        result: 'push',
        payout: playerHand.bet, // Return original bet
      };
    }

    // Player value < dealer value
    return {
      result: 'lose',
      payout: 0,
    };
  }

  /**
   * Insurance pays 2:1 - the returned amount includes the original insurance bet.
   *
   * An insuranceBet of -1 means the player declined, so nothing is returned.
   */
  static calculateInsurancePayout(insuranceBet: number, dealerBlackjack: boolean): number {
    if (insuranceBet <= 0) return 0;
    return dealerBlackjack ? insuranceBet * 3 : 0; // Return bet + 2x winnings
  }
}
