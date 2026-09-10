import { StrategySet } from '../../types/strategy.types';

/**
 * REKO index plays.
 *
 * REKO's whole design is that every index play happens at the same number, so
 * there is nothing to memorise beyond "+2". Source: QFIT, "A Simple Card
 * Counting Strategy" (https://www.qfit.com/simplecardcountingstrategy.htm):
 *
 *   "If the count is +2 or higher, we stand on the following hands: 16 vs Ten,
 *    15 vs Ten, 12 vs 2, 12 vs 3, 12 vs 4. If the count is +2 or higher, we
 *    double the following hands: 11 vs ace, 10 vs ace, 9 vs 2, 9 vs 7, 8 vs 5,
 *    8 vs 6, Ace 8 vs 5, Ace 8 vs 6."
 *
 * These are running counts, not true counts - REKO is unbalanced and anchors
 * its running count with a per-deck Initial Running Count instead.
 */
const REKO_INDEX = 2;

const stand = (hand: string, dealer: string) => ({
  hand,
  dealer,
  basicAction: 'H',
  deviationAction: 'S',
  threshold: REKO_INDEX,
  direction: 'gte' as const,
  description: `Stand ${hand} vs ${dealer} at RC >= +${REKO_INDEX}`,
});

const double = (hand: string, dealer: string) => ({
  hand,
  dealer,
  basicAction: 'H',
  deviationAction: 'DH',
  threshold: REKO_INDEX,
  direction: 'gte' as const,
  description: `Double ${hand} vs ${dealer} at RC >= +${REKO_INDEX}`,
});

export const REKO_INDICES: StrategySet = {
  id: 'reko_indices',
  name: 'REKO Indices',
  systemId: 'reko',
  usesTrueCount: false,
  description: 'REKO 的全部指數都在 +2，不需要記住不同門檻',
  deviations: [
    {
      hand: 'any',
      dealer: 'A',
      basicAction: 'decline',
      deviationAction: 'take_insurance',
      threshold: REKO_INDEX,
      direction: 'gte',
      description: `Take insurance at RC >= +${REKO_INDEX}`,
    },
    stand('16', '10'),
    stand('15', '10'),
    stand('12', '2'),
    stand('12', '3'),
    stand('12', '4'),
    double('11', 'A'),
    double('10', 'A'),
    double('9', '2'),
    double('9', '7'),
    double('8', '5'),
    double('8', '6'),
    double('A8', '5'),
    double('A8', '6'),
  ],
};
