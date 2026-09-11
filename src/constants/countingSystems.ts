/**
 * Card counting system definitions
 *
 * Each counting system is paired with a specific strategy set (index plays).
 * This pairing is HARD LOCKED - you cannot mix systems and strategies.
 */

import { CountingSystem } from '../types/game.types';

/**
 * Hi-Lo Counting System
 *
 * Level: 1 (single-level)
 * Type: Balanced (requires true count conversion)
 * Paired Strategy: Illustrious 18
 *
 * Card values:
 * - Low cards (2-6): +1 (good for player when removed)
 * - Neutral (7-9): 0
 * - High cards (10-A): -1 (bad for player when removed)
 *
 * Most popular system due to simplicity and effectiveness.
 */
export const HI_LO: CountingSystem = {
  id: 'hi-lo',
  name: 'Hi-Lo',
  values: {
    '2': 1,
    '3': 1,
    '4': 1,
    '5': 1,
    '6': 1,
    '7': 0,
    '8': 0,
    '9': 0,
    '10': -1,
    'J': -1,
    'Q': -1,
    'K': -1,
    'A': -1,
  },
  isBalanced: true,
  bettingCorrelation: 0.97,
  playingEfficiency: 0.51,
  strategySetId: 'illustrious18',
  insuranceIndex: 3, // Take insurance at TC >= +3
  tagSumPerDeck: 0,
  edgeModel: { intercept: -0.007587, slope: 0.006954 }, // 5M betting rounds
  betThresholds: [1, 2, 3, 4], // Hi-Lo true count
};

/**
 * KO (Knock-Out) Counting System
 *
 * Level: 1 (single-level)
 * Type: Unbalanced (uses running count directly, no TC conversion needed)
 * Paired Strategy: KO Preferred
 *
 * Card values:
 * - Low cards (2-7): +1 (note: 7 is counted, unlike Hi-Lo)
 * - Neutral (8-9): 0
 * - High cards (10-A): -1
 *
 * Easier than Hi-Lo because no true count conversion required.
 * Uses pivot points: IRC (Initial Running Count), Key Count, Pivot.
 */
export const KO: CountingSystem = {
  id: 'ko',
  name: 'KO',
  values: {
    '2': 1,
    '3': 1,
    '4': 1,
    '5': 1,
    '6': 1,
    '7': 1, // Different from Hi-Lo!
    '8': 0,
    '9': 0,
    '10': -1,
    'J': -1,
    'Q': -1,
    'K': -1,
    'A': -1,
  },
  isBalanced: false, // Unbalanced system
  bettingCorrelation: 0.98,
  playingEfficiency: 0.55,
  strategySetId: 'ko_preferred',
  insuranceIndex: 2, // measured crossing at RC 1.89 (was 3)
  tagSumPerDeck: 4, // Unbalanced: IRC = -4 x (decks - 1), pivot at RC 0
  edgeModel: { intercept: 0.009008, slope: 0.002627 }, // 5M betting rounds
  betThresholds: [-4, -2, 0, 2], // Running count, anchored to the KO pivot
};

/**
 * Omega II Counting System
 *
 * Level: 2 (multi-level)
 * Type: Balanced (requires true count conversion)
 * Paired Strategy: Omega II Matrix
 *
 * Card values:
 * - +2: 4, 5, 6
 * - +1: 2, 3, 7
 * - 0: 8, 9, A (Ace is neutral!)
 * - -1: 9 (wait, this is listed in neutral above - typo in plan?)
 * - -2: 10, J, Q, K
 *
 * More accurate than Hi-Lo but requires more mental effort.
 * Thresholds are approximately 2x Hi-Lo values due to multi-level counting.
 */
export const OMEGA_II: CountingSystem = {
  id: 'omega-ii',
  name: 'Omega II',
  values: {
    '2': 1,
    '3': 1,
    '4': 2,
    '5': 2,
    '6': 2,
    '7': 1,
    '8': 0,
    '9': -1, // Required for the system to balance (sums to 0 over a full deck)
    '10': -2,
    'J': -2,
    'Q': -2,
    'K': -2,
    'A': 0, // Ace is neutral in Omega II
  },
  isBalanced: true,
  bettingCorrelation: 0.99,
  playingEfficiency: 0.67,
  strategySetId: 'omega_matrix',
  insuranceIndex: 5, // measured crossing at TC 5.02 (was 6)
  tagSumPerDeck: 0,
  edgeModel: { intercept: -0.005134, slope: 0.003206 }, // 5M betting rounds
  betThresholds: [2, 4, 6, 8], // Level-2 count: roughly 2x the Hi-Lo scale
};

/**
 * Zen Count Counting System
 *
 * Level: 2 (multi-level)
 * Type: Balanced (requires true count conversion)
 * Paired Strategy: Zen Indices
 *
 * Card values:
 * - +2: 4, 5, 6
 * - +1: 2, 3, 7
 * - 0: 8, 9
 * - -1: A (Ace is negative, unlike Omega II)
 * - -2: 10, J, Q, K
 *
 * Similar to Omega II but treats Ace as -1 instead of 0.
 * This gives better playing efficiency than Omega II.
 * Developed by Arnold Snyder.
 */
export const ZEN_COUNT: CountingSystem = {
  id: 'zen',
  name: 'Zen Count',
  values: {
    '2': 1,
    '3': 1,
    '4': 2,
    '5': 2,
    '6': 2,
    '7': 1,
    '8': 0,
    '9': 0,
    '10': -2,
    'J': -2,
    'Q': -2,
    'K': -2,
    'A': -1, // Different from Omega II!
  },
  isBalanced: true,
  bettingCorrelation: 0.96,
  playingEfficiency: 0.63,
  strategySetId: 'zen_indices',
  insuranceIndex: 5, // measured crossing at TC 4.75 (was 3)
  tagSumPerDeck: 0,
  edgeModel: { intercept: -0.006511, slope: 0.003539 }, // 5M betting rounds
  betThresholds: [2, 4, 6, 8], // Level-2 count: roughly 2x the Hi-Lo scale
};

/**
 * CAC2 (Catch And Count 2) Counting System
 *
 * Level: 2 (multi-level)
 * Type: Balanced (requires true count conversion)
 * Paired Strategy: Catch 22
 *
 * Card values:
 * - +2: 3, 4, 5
 * - +1: 2, 6, 7
 * - 0: 8, 9
 * - -1: A (Ace is negative)
 * - -2: 10, J, Q, K
 *
 * CAC2 is a mathematical product in the public domain.
 * Features 22 index plays (the most of any system implemented here).
 * Similar to Omega II but with different tag distribution.
 */
export const CAC2: CountingSystem = {
  id: 'cac2',
  name: 'CAC2',
  values: {
    '2': 1,
    '3': 2,
    '4': 2,
    '5': 2,
    '6': 1,
    '7': 1,
    '8': 0,
    '9': 0,
    '10': -2,
    'J': -2,
    'Q': -2,
    'K': -2,
    'A': -1,
  },
  isBalanced: true,
  bettingCorrelation: 0.98, // Estimated, similar to KO
  playingEfficiency: 0.60, // Estimated, between Hi-Lo and Omega II
  strategySetId: 'catch22',
  insuranceIndex: 5, // measured crossing at TC 4.75 (was 3)
  tagSumPerDeck: 0,
  edgeModel: { intercept: -0.005613, slope: 0.003391 }, // 5M betting rounds
  betThresholds: [2, 4, 6, 8], // Level-2 count: roughly 2x the Hi-Lo scale
};

/**
 * Hi-Opt I (Highly Optimum I)
 *
 * Level: 1
 * Type: Balanced
 * Paired Strategy: Hi-Opt I Indices (measured from this engine)
 *
 * Card values:
 * - +1: 3, 4, 5, 6
 * -  0: 2, 7, 8, 9, A
 * - -1: 10, J, Q, K
 *
 * Simpler than Hi-Lo to keep (fewer cards move the count) and better at playing
 * decisions, but the Ace counts zero - it is designed to be run with a separate
 * side count of Aces, which this app does not track.
 */
export const HI_OPT_I: CountingSystem = {
  id: 'hi-opt-i',
  name: 'Hi-Opt I',
  values: {
    '2': 0,
    '3': 1,
    '4': 1,
    '5': 1,
    '6': 1,
    '7': 0,
    '8': 0,
    '9': 0,
    '10': -1,
    'J': -1,
    'Q': -1,
    'K': -1,
    'A': 0, // Ace neutral - intended for use with an Ace side count
  },
  isBalanced: true,
  bettingCorrelation: 0.88,
  playingEfficiency: 0.61,
  strategySetId: 'hi_opt_i_indices',
  insuranceIndex: 3,
  tagSumPerDeck: 0,
  edgeModel: { intercept: -0.004266, slope: 0.006138 }, // 5M betting rounds
  betThresholds: [1, 2, 3, 4],
};

/**
 * Hi-Opt II (Highly Optimum II)
 *
 * Level: 2
 * Type: Balanced
 *
 * Card values:
 * - +2: 4, 5
 * - +1: 2, 3, 6, 7
 * -  0: 8, 9, A
 * - -2: 10, J, Q, K
 *
 * Stronger at playing decisions than Hi-Opt I. Ace neutral, so it too expects an
 * Ace side count for betting.
 */
export const HI_OPT_II: CountingSystem = {
  id: 'hi-opt-ii',
  name: 'Hi-Opt II',
  values: {
    '2': 1,
    '3': 1,
    '4': 2,
    '5': 2,
    '6': 1,
    '7': 1,
    '8': 0,
    '9': 0,
    '10': -2,
    'J': -2,
    'Q': -2,
    'K': -2,
    'A': 0, // Ace neutral
  },
  isBalanced: true,
  bettingCorrelation: 0.91,
  playingEfficiency: 0.67,
  strategySetId: 'hi_opt_ii_indices',
  insuranceIndex: 4, // measured crossing at TC 4.40 (was 6)
  tagSumPerDeck: 0,
  edgeModel: { intercept: -0.005362, slope: 0.003718 }, // 5M betting rounds
  betThresholds: [2, 4, 6, 8],
};

/**
 * Uston APC (Advanced Point Count)
 *
 * Level: 3
 * Type: Balanced
 *
 * Card values:
 * - +3: 5
 * - +2: 3, 4, 6, 7
 * - +1: 2, 8
 * -  0: A
 * - -1: 9
 * - -3: 10, J, Q, K
 *
 * The most demanding count here: three levels, every rank but the Ace carries a
 * value. Highest playing efficiency of the set, again at the cost of an Ace that
 * counts zero.
 */
export const USTON_APC: CountingSystem = {
  id: 'uston-apc',
  name: 'Uston APC',
  values: {
    '2': 1,
    '3': 2,
    '4': 2,
    '5': 3,
    '6': 2,
    '7': 2,
    '8': 1,
    '9': -1,
    '10': -3,
    'J': -3,
    'Q': -3,
    'K': -3,
    'A': 0, // Ace neutral
  },
  isBalanced: true,
  bettingCorrelation: 0.91,
  playingEfficiency: 0.69,
  strategySetId: 'uston_apc_indices',
  insuranceIndex: 7, // measured crossing at TC 6.68 (was 9)
  tagSumPerDeck: 0,
  edgeModel: { intercept: -0.003393, slope: 0.002274 }, // 5M betting rounds
  betThresholds: [3, 6, 9, 12],
};

/**
 * FELT - "Fairly Easy Level Two"
 *
 * Level: 2
 * Type: Balanced
 * Source: Norm Wattenberger, "Modern Blackjack" (qfit.com)
 *
 * Card values:
 * - +2: 3, 4, 5, 6
 * - +1: 2, 7
 * -  0: 8, 9
 * - -2: 10, J, Q, K, A
 *
 * Derived from the Revere Point Count with simplified indices. Unlike the
 * Hi-Opt / Omega / Uston family it gives the Ace the same weight as a ten, so
 * it needs no Ace side count - which is why its betting correlation (0.98) is
 * the highest here while its playing efficiency (0.55) is modest.
 */
export const FELT: CountingSystem = {
  id: 'felt',
  name: 'FELT',
  values: {
    '2': 1,
    '3': 2,
    '4': 2,
    '5': 2,
    '6': 2,
    '7': 1,
    '8': 0,
    '9': 0,
    '10': -2,
    'J': -2,
    'Q': -2,
    'K': -2,
    'A': -2, // Ace weighted like a ten - no side count needed
  },
  isBalanced: true,
  bettingCorrelation: 0.98,
  playingEfficiency: 0.55,
  strategySetId: 'felt_f_indices',
  insuranceIndex: 6,
  tagSumPerDeck: 0,
  edgeModel: { intercept: -0.003433, slope: 0.003132 }, // 5M betting rounds
  betThresholds: [2, 4, 6, 8],
};

/**
 * REKO - "Ridiculously Easy KO"
 *
 * Level: 1
 * Type: Unbalanced
 * Source: QFIT, "A Simple Card Counting Strategy"
 *         (https://www.qfit.com/simplecardcountingstrategy.htm)
 *
 * Card values are KO's (2-7 = +1, 8-9 = 0, 10-A = -1). What makes it REKO is
 * the pair of simplifications: a published Initial Running Count per deck
 * count, and every index play sitting at the same number, +2.
 */
export const REKO: CountingSystem = {
  id: 'reko',
  name: 'REKO',
  values: {
    '2': 1,
    '3': 1,
    '4': 1,
    '5': 1,
    '6': 1,
    '7': 1,
    '8': 0,
    '9': 0,
    '10': -1,
    'J': -1,
    'Q': -1,
    'K': -1,
    'A': -1,
  },
  isBalanced: false,
  bettingCorrelation: 0.98,
  playingEfficiency: 0.55,
  strategySetId: 'reko_indices',
  insuranceIndex: 2, // every REKO index play is +2
  tagSumPerDeck: 4,
  // Published table rather than the KO formula
  initialRunningCounts: { 1: -1, 2: -5, 6: -20, 8: -27 },
  edgeModel: { intercept: 0.009429, slope: 0.002345 }, // 5M betting rounds
  betThresholds: [-4, -2, 0, 2],
};

/**
 * RAPC - Revere Advanced Point Count
 *
 * Level: 4
 * Type: Balanced
 * Source: QFIT card counting strategies
 *         (https://www.qfit.com/cardcounting/Revere-RAPC/)
 *
 * Card values:
 * - +4: 5
 * - +3: 3, 4, 6
 * - +2: 2, 7
 * -  0: 8
 * - -1: 9
 * - -3: 10, J, Q, K
 * - -4: A
 *
 * The only system here with a betting correlation of 1.00 - its tags track the
 * true effect of removing each rank almost exactly. The price is four levels
 * and a value on nearly every rank, which makes it the hardest count to run.
 */
export const RAPC: CountingSystem = {
  id: 'rapc',
  name: 'RAPC',
  values: {
    '2': 2,
    '3': 3,
    '4': 3,
    '5': 4,
    '6': 3,
    '7': 2,
    '8': 0,
    '9': -1,
    '10': -3,
    'J': -3,
    'Q': -3,
    'K': -3,
    'A': -4,
  },
  isBalanced: true,
  bettingCorrelation: 1.0,
  playingEfficiency: 0.53,
  strategySetId: 'rapc_indices',
  insuranceIndex: 10, // measured crossing at TC 9.76 (was 12)
  tagSumPerDeck: 0,
  edgeModel: { intercept: -0.004468, slope: 0.001946 }, // 5M betting rounds
  betThresholds: [4, 8, 12, 16],
};

/**
 * All available counting systems
 *
 * Use this array for UI display (counting system selector).
 */
export const ALL_COUNTING_SYSTEMS: CountingSystem[] = [
  HI_LO,
  KO,
  OMEGA_II,
  ZEN_COUNT,
  CAC2,
  HI_OPT_I,
  HI_OPT_II,
  USTON_APC,
  FELT,
  REKO,
  RAPC,
];

/**
 * Get counting system by ID
 *
 * @param id - System ID ("hi-lo", "ko", "omega-ii", "zen")
 * @returns CountingSystem or undefined if not found
 */
export function getCountingSystemById(id: string): CountingSystem | undefined {
  return ALL_COUNTING_SYSTEMS.find((system) => system.id === id);
}

/**
 * Validate that a counting system exists
 *
 * @param id - System ID to validate
 * @returns true if system exists
 */
export function isValidCountingSystemId(id: string): boolean {
  return ALL_COUNTING_SYSTEMS.some((system) => system.id === id);
}

/**
 * Initial Running Count for a system at a given deck count.
 *
 * Balanced systems start at 0. Unbalanced systems (KO) must start at
 * -tagSum x (decks - 1) so that the running count still means the same thing
 * regardless of how many decks are in the shoe - starting KO at 0 shifts every
 * index and every bet threshold by 20 in a six-deck game.
 *
 * @param system - The active counting system
 * @param deckCount - Number of decks in the shoe
 * @returns The running count a freshly shuffled shoe starts from
 */
export function getInitialRunningCount(system: CountingSystem, deckCount: number): number {
  const published = system.initialRunningCounts;
  if (published) {
    if (published[deckCount] !== undefined) return published[deckCount];

    // Interpolate between the published deck counts for the sizes it omits
    const points = Object.keys(published).map(Number).sort((a, b) => a - b);
    const below = [...points].reverse().find(d => d < deckCount);
    const above = points.find(d => d > deckCount);
    if (below === undefined) return published[points[0]];
    if (above === undefined) return published[points[points.length - 1]];
    const span = above - below;
    const ratio = (deckCount - below) / span;
    return Math.round(published[below] + (published[above] - published[below]) * ratio);
  }

  if (!system.tagSumPerDeck) return 0;
  return system.tagSumPerDeck * (1 - deckCount);
}
