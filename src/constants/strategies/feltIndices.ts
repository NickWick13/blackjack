import { StrategySet, StrategyDeviation } from '../../types/strategy.types';

/**
 * FELT-F index tables, six decks, S17.
 *
 * Transcribed from the published tables in Norm Wattenberger's "Modern
 * Blackjack" (https://www.qfit.com/book/ModernBlackjackPage258.htm). The
 * FELT-Full indexes are the risk-averse set, substituted for the plain FELT
 * indexes to increase advantage.
 *
 * These are true counts on FELT's own level-2 scale. (The book notes: "To use
 * for the Revere Point Count, halve them.")
 *
 * Encoding note: a published cell such as "surrender 16 vs 9 at -1" means
 * surrender at -1 and above *and hit below it*. Where this engine's basic
 * strategy already takes the action, the departure runs the other way, so those
 * entries use `lt` to state when to stop.
 */

const su = (hand: string, dealer: string, threshold: number): StrategyDeviation => ({
  hand,
  dealer,
  basicAction: 'H',
  deviationAction: 'SU',
  threshold,
  direction: 'gte',
  description: `Surrender ${hand} vs ${dealer} at TC >= ${threshold}`,
});

/** Basic strategy already surrenders here; the index says when to stop */
const noSu = (hand: string, dealer: string, threshold: number): StrategyDeviation => ({
  hand,
  dealer,
  basicAction: 'SU',
  deviationAction: 'H',
  threshold,
  direction: 'lt',
  description: `Do not surrender ${hand} vs ${dealer} below TC ${threshold}`,
});

const dbl = (hand: string, dealer: string, threshold: number): StrategyDeviation => ({
  hand,
  dealer,
  basicAction: 'H',
  deviationAction: 'DH',
  threshold,
  direction: 'gte',
  description: `Double ${hand} vs ${dealer} at TC >= ${threshold}`,
});

/** Basic strategy already doubles here; the index says when to stop */
const noDbl = (
  hand: string,
  dealer: string,
  threshold: number,
  fallback: 'H' | 'S'
): StrategyDeviation => ({
  hand,
  dealer,
  basicAction: 'D',
  deviationAction: fallback,
  threshold,
  direction: 'lt',
  description: `Do not double ${hand} vs ${dealer} below TC ${threshold}`,
});

export const FELT_F_INDICES: StrategySet = {
  id: 'felt_f_indices',
  name: 'FELT-F Indices',
  systemId: 'felt',
  usesTrueCount: true,
  description: 'FELT-F 六副 S17 風險趨避索引表（Modern Blackjack 附錄）',
  deviations: [
    // Insurance: 1 deck TC 3, 2 decks TC 5, 4/6/8 decks TC 6
    {
      hand: 'any',
      dealer: 'A',
      basicAction: 'decline',
      deviationAction: 'take_insurance',
      threshold: 6,
      direction: 'gte',
      description: 'Take insurance at TC >= 6 (six decks)',
    },

    // ---- Surrender ----
    noSu('16', '9', -1),
    noSu('16', '10', -6),
    noSu('16', 'A', -4),
    su('15', '9', 4),
    noSu('15', '10', -1),
    su('15', 'A', 3),
    su('14', '9', 10),
    su('14', '10', 5),
    su('14', 'A', 8),
    su('13', '10', 13),
    su('8,8', '10', 1),

    // ---- Soft double ----
    dbl('A8', '4', 7),
    dbl('A8', '5', 3),
    dbl('A8', '6', 0),
    dbl('A7', '2', 1),
    dbl('A4', '4', 0),
    dbl('A2', '5', 0),

    // ---- Hard double ----
    noDbl('11', '10', -9, 'H'),
    dbl('11', 'A', 2),
    noDbl('10', '9', -3, 'H'),
    dbl('10', '10', 13),
    dbl('10', 'A', 8),
    dbl('9', '2', 2),
    noDbl('9', '3', -2, 'H'),
    noDbl('9', '4', -5, 'H'),
    dbl('9', '7', 10),
    dbl('8', '4', 14),
    dbl('8', '5', 10),
    dbl('8', '6', 5),
  ],
};
