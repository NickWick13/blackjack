/**
 * Strategy Resolver - Handles deviation lookup and application
 *
 * This class encapsulates the logic for finding and applying strategy deviations
 * (index plays) based on the current count and game situation.
 */

import { Card } from '../../types/card.types';
import { StrategySet, StrategyDeviation } from '../../types/strategy.types';

/**
 * Normalize a card rank to standard format
 *
 * @param rank - Card rank (might be "10", "J", "Q", "K")
 * @returns Normalized rank for comparison
 */
function normalizeRank(rank: string): string {
  // Face cards are treated as "10" for deviation lookup
  if (['J', 'Q', 'K'].includes(rank)) {
    return '10';
  }
  return rank;
}

/**
 * Hand shape a deviation key refers to.
 *
 * Deviation keys are encoded in the `hand` field of a StrategyDeviation:
 * - "16"     -> hard total 16 (NEVER matches a soft hand)
 * - "A8"     -> soft 19 (A + 8)
 * - "10,10"  -> a pair of tens
 * - "any"    -> insurance only, never matched by hand lookup
 */
type HandKeyKind = 'hard' | 'soft' | 'pair' | 'any';

function classifyHandKey(hand: string): HandKeyKind {
  if (hand === 'any') return 'any';
  if (hand.includes(',')) return 'pair';
  if (hand.startsWith('A') && hand.length > 1) return 'soft';
  return 'hard';
}

/**
 * Describes the player's hand for deviation lookup.
 *
 * `isSoft` is required: hard-total index plays (e.g. "stand 16 vs 10") must
 * never be applied to a soft hand of the same total (A,5 is not a hard 16 -
 * surrendering or standing on it is a costly mistake).
 */
export interface DeviationHandInfo {
  /** Total value of the hand (Ace counted as 11 when the hand is soft) */
  value: number;
  /** Whether the hand still counts an Ace as 11 */
  isSoft: boolean;
  /** Whether the hand is a splittable pair */
  isPair: boolean;
  /** Rank of the paired cards, when isPair is true (e.g. "10", "A") */
  pairRank?: string;
}

/**
 * Strategy deviation resolver
 *
 * Provides methods to find applicable deviations and determine if they should be applied
 * based on the current effective count (True Count for balanced systems, Running Count for unbalanced).
 */
export class StrategyResolver {
  /**
   * Create a new strategy resolver
   *
   * @param strategySet - The strategy set to use for deviation lookup
   */
  constructor(private strategySet: StrategySet) {}

  /**
   * Find every deviation that matches the current situation.
   *
   * Matching is hand-shape aware:
   * - Pair keys ("10,10") only match actual pairs
   * - Soft keys ("A8") only match soft hands with the same composition
   * - Hard keys ("16") only match hard hands
   *
   * @param hand - Player's hand descriptor
   * @param dealerCard - Dealer's up card
   * @returns All matching deviations, pair deviations first
   */
  findDeviations(hand: DeviationHandInfo, dealerCard: Card): StrategyDeviation[] {
    const dealerValue = normalizeRank(dealerCard.rank as any);
    const candidates = this.strategySet.deviations.filter((d) => d.dealer === dealerValue);

    const matches: StrategyDeviation[] = [];

    // Priority 1: pair deviations (e.g. "10,10" vs dealer)
    if (hand.isPair && hand.pairRank) {
      const normalizedPairRank = normalizeRank(hand.pairRank);
      const pairKey = `${normalizedPairRank},${normalizedPairRank}`;
      matches.push(...candidates.filter((d) => classifyHandKey(d.hand) === 'pair' && d.hand === pairKey));
    }

    // Priority 2: soft hand deviations (e.g. "A8" = soft 19)
    if (hand.isSoft) {
      const softKey = `A${hand.value - 11}`;
      matches.push(...candidates.filter((d) => classifyHandKey(d.hand) === 'soft' && d.hand === softKey));
    } else {
      // Priority 3: hard total deviations (e.g. "16")
      const hardKey = String(hand.value);
      matches.push(...candidates.filter((d) => classifyHandKey(d.hand) === 'hard' && d.hand === hardKey));
    }

    return matches;
  }

  /**
   * Find applicable deviation for the current situation
   *
   * Kept for backwards compatibility / UI lookups: returns the first match
   * without checking the count. Prefer `resolveDeviation` for play decisions.
   *
   * @param handValue - Player's hand total value (e.g., 16, 17)
   * @param dealerCard - Dealer's up card
   * @param isPairHand - Whether the hand is a pair
   * @param pairRank - If pair, the rank of the paired cards (e.g., "10" for 10,10)
   * @param isSoftHand - Whether the hand is soft (an Ace counted as 11)
   * @returns Matching deviation or undefined if none found
   */
  findDeviation(
    handValue: number,
    dealerCard: Card,
    isPairHand: boolean,
    pairRank?: string,
    isSoftHand: boolean = false
  ): StrategyDeviation | undefined {
    return this.findDeviations(
      { value: handValue, isSoft: isSoftHand, isPair: isPairHand, pairRank },
      dealerCard
    )[0];
  }

  /**
   * Determine if a deviation should be applied based on count
   *
   * The comparison direction comes from the deviation's `direction` field.
   * It is NOT inferred from the sign of the threshold: "hit 12 vs 4 at TC <= 0"
   * and "stand 16 vs 10 at RC >= -4" are both real index plays whose direction
   * disagrees with their sign.
   *
   * @param deviation - The deviation to check
   * @param effectiveCount - Current effective count (TC for balanced, RC for unbalanced)
   * @returns true if deviation should be applied
   */
  shouldDeviate(deviation: StrategyDeviation, effectiveCount: number): boolean {
    switch (deviation.direction) {
      case 'lte': return effectiveCount <= deviation.threshold;
      case 'lt': return effectiveCount < deviation.threshold;
      case 'gt': return effectiveCount > deviation.threshold;
      default: return effectiveCount >= deviation.threshold;
    }
  }

  /**
   * Resolve the deviation that actually applies at the current count.
   *
   * When several index plays exist for the same hand (e.g. Zen Count has both
   * "surrender 15 vs 10 at TC >= 0" and "stand 15 vs 10 at TC >= +4"), the one
   * whose threshold is furthest in the direction of the count wins - that is the
   * play designed for the more extreme count.
   *
   * @param hand - Player's hand descriptor
   * @param dealerCard - Dealer's up card
   * @param effectiveCount - Current effective count
   * @returns The applicable deviation, or undefined
   */
  resolveDeviation(
    hand: DeviationHandInfo,
    dealerCard: Card,
    effectiveCount: number
  ): StrategyDeviation | undefined {
    const applicable = this.findDeviations(hand, dealerCard).filter((d) =>
      this.shouldDeviate(d, effectiveCount)
    );

    if (applicable.length <= 1) return applicable[0];

    // Most extreme threshold wins (highest for 'gte', lowest for 'lte')
    return applicable.reduce((best, d) => {
      const score = (x: StrategyDeviation) =>
        x.direction === 'lte' || x.direction === 'lt' ? -x.threshold : x.threshold;
      return score(d) > score(best) ? d : best;
    });
  }

  /**
   * Determine if insurance should be taken
   *
   * Insurance decision is based on the system-specific insurance index.
   * Different counting systems have different optimal insurance thresholds:
   * - Hi-Lo: TC +3
   * - KO: RC +3
   * - Omega II: TC +6 (approximately 2x Hi-Lo due to multi-level counting)
   * - Zen Count: TC +3
   *
   * @param effectiveCount - Current effective count (TC for balanced, RC for unbalanced)
   * @param insuranceIndex - System-specific insurance threshold from CountingSystem
   * @returns true if insurance should be taken
   */
  shouldTakeInsurance(effectiveCount: number, insuranceIndex: number): boolean {
    return effectiveCount >= insuranceIndex;
  }

  /**
   * Get the strategy set being used
   *
   * @returns The current strategy set
   */
  getStrategySet(): StrategySet {
    return this.strategySet;
  }

  /**
   * Get all deviations in this strategy set
   *
   * Useful for displaying available index plays in UI.
   *
   * @returns Array of all deviations
   */
  getAllDeviations(): StrategyDeviation[] {
    return this.strategySet.deviations;
  }

  /**
   * Get deviation count
   *
   * @returns Number of deviations in this strategy set
   */
  getDeviationCount(): number {
    return this.strategySet.deviations.length;
  }
}
