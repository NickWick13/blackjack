import { StrategySet } from '../../types/strategy.types';

/**
 * Uston APC Indices - measured, not scaled.
 *
 * Every published Hi-Opt / Uston / Revere index table lives in a book or in a
 * Casino Verite binary, so rather than copy numbers of unknown provenance these
 * were measured from this project's own engine. The method mirrors how index
 * tables are generated commercially, and it reproduces the published Hi-Lo
 * numbers it can be checked against (Illustrious 18: 12 vs 4 = 0, 12 vs 3 = +2,
 * 13 vs 3 = -2, 9 vs 2 = +1, 11 vs A = +1, 10 vs 10 = +4, 10,10 vs 5 = +5,
 * insurance = +3; Fab 4: 14 vs 10 = +3, 15 vs 9 = +2).
 *
 * Method (see README, "索引表怎麼算出來的"):
 *  1. Each decision cell is replayed 2,000,000 times from partially dealt
 *     six-deck shoes, at every penetration up to the cut card.
 *  2. Within a trial every candidate action is played out from the same shoe
 *     and the same dealer hole card (common random numbers), so the difference
 *     between two actions is measured directly instead of being the difference
 *     of two independently noisy averages.
 *  3. EV(deviation) - EV(basic) is fitted as a line in the count; the count
 *     where it crosses zero is the index.
 *  4. Plays are ranked by what the index is worth per round - the fitted gain
 *     integrated over the true-count distribution actually observed in 700,000
 *     rounds of live play, times how often the hand comes up - and the top
 *     22 are kept. That is the same selection rule that produced the
 *     Illustrious 18.
 *
 * Note the indices are NOT the Hi-Lo indices multiplied by the count's level
 * (3x), which is what this file used to contain. This count's true count has a
 * standard deviation of 5.94 in real play, so the honest scale factor is
 * neither its level nor a round number, and the level-scaled table asked for
 * counts that were systematically too extreme - it made the deviations too late
 * or never.
 *
 * "basic" below is whatever this app's own BasicStrategy plays for that cell
 * under the default six-deck S17 / DAS / late-surrender rules, so each entry is
 * a real departure from what would otherwise happen.
 */
export const USTON_APC_INDICES: StrategySet = {
  id: 'uston_apc_indices',
  name: 'Uston APC Indices',
  systemId: 'uston-apc',
  usesTrueCount: true,
  description: 'Uston APC index plays measured from this engine, ranked by EV gain per round',
  deviations: [
    // Insurance - measured crossing at TC 6.68
    {
      hand: 'any',
      dealer: 'A',
      basicAction: 'decline',
      deviationAction: 'take_insurance',
      threshold: 7,
      direction: 'gte',
      description: 'Take insurance at TC >= +7',
    },

    //  2. 15 vs 10: measured -1.41 +/- 0.10, worth 1.592e-4 units/round
    {
      hand: '15',
      dealer: '10',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 15 vs 10 at TC <= -1 (basic: surrender)',
    },

    //  3. 12 vs 4: measured 0.32 +/- 0.15, worth 0.969e-4 units/round
    {
      hand: '12',
      dealer: '4',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: 0,
      direction: 'lte',
      description: 'Hit 12 vs 4 at TC <= 0 (basic: stand)',
    },

    //  4. 11 vs A: measured 1.99 +/- 0.10, worth 0.879e-4 units/round
    {
      hand: '11',
      dealer: 'A',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: 2,
      direction: 'lte',
      description: 'Hit 11 vs A at TC <= +2 (basic: double)',
    },

    //  5. 13 vs 2: measured -1.09 +/- 0.13, worth 0.794e-4 units/round
    {
      hand: '13',
      dealer: '2',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 13 vs 2 at TC <= -1 (basic: stand)',
    },

    //  6. 14 vs 10: measured 5.82 +/- 0.20, worth 0.533e-4 units/round
    {
      hand: '14',
      dealer: '10',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 6,
      direction: 'gte',
      description: 'Surrender 14 vs 10 at TC >= +6 (basic: hit)',
    },

    //  7. 12 vs 6: measured -2.06 +/- 0.15, worth 0.530e-4 units/round
    {
      hand: '12',
      dealer: '6',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -2,
      direction: 'lte',
      description: 'Hit 12 vs 6 at TC <= -2 (basic: stand)',
    },

    //  8. 13 vs 3: measured -3.64 +/- 0.16, worth 0.444e-4 units/round
    {
      hand: '13',
      dealer: '3',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -4,
      direction: 'lte',
      description: 'Hit 13 vs 3 at TC <= -4 (basic: stand)',
    },

    //  9. 12 vs 5: measured -3.07 +/- 0.16, worth 0.415e-4 units/round
    {
      hand: '12',
      dealer: '5',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -3,
      direction: 'lte',
      description: 'Hit 12 vs 5 at TC <= -3 (basic: stand)',
    },

    // 10. 12 vs 3: measured 4.10 +/- 0.19, worth 0.310e-4 units/round
    {
      hand: '12',
      dealer: '3',
      basicAction: 'H',
      deviationAction: 'S',
      threshold: 4,
      direction: 'gte',
      description: 'Stand 12 vs 3 at TC >= +4 (basic: hit)',
    },

    // 11. 16 vs 9: measured -1.07 +/- 0.14, worth 0.300e-4 units/round
    {
      hand: '16',
      dealer: '9',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 16 vs 9 at TC <= -1 (basic: surrender)',
    },

    // 12. 16 vs 10: measured -7.62 +/- 0.21, worth 0.261e-4 units/round
    {
      hand: '16',
      dealer: '10',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -8,
      direction: 'lte',
      description: 'Hit 16 vs 10 at TC <= -8 (basic: surrender)',
    },

    // 13. 9 vs 2: measured 2.08 +/- 0.14, worth 0.228e-4 units/round
    {
      hand: '9',
      dealer: '2',
      basicAction: 'H',
      deviationAction: 'DH',
      threshold: 2,
      direction: 'gte',
      description: 'Double 9 vs 2 at TC >= +2 (basic: hit)',
    },

    // 14. 9 vs 3: measured -2.24 +/- 0.13, worth 0.221e-4 units/round
    {
      hand: '9',
      dealer: '3',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -2,
      direction: 'lte',
      description: 'Hit 9 vs 3 at TC <= -2 (basic: double)',
    },

    // 15. 13 vs 4: measured -7.09 +/- 0.16, worth 0.197e-4 units/round
    {
      hand: '13',
      dealer: '4',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -7,
      direction: 'lte',
      description: 'Hit 13 vs 4 at TC <= -7 (basic: stand)',
    },

    // 16. 12 vs 2: measured 6.47 +/- 0.21, worth 0.174e-4 units/round
    {
      hand: '12',
      dealer: '2',
      basicAction: 'H',
      deviationAction: 'S',
      threshold: 6,
      direction: 'gte',
      description: 'Stand 12 vs 2 at TC >= +6 (basic: hit)',
    },

    // 17. 11 vs 10: measured -9.07 +/- 0.34, worth 0.161e-4 units/round
    {
      hand: '11',
      dealer: '10',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -9,
      direction: 'lte',
      description: 'Hit 11 vs 10 at TC <= -9 (basic: double)',
    },

    // 18. 15 vs 9: measured 5.34 +/- 0.18, worth 0.142e-4 units/round
    {
      hand: '15',
      dealer: '9',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 5,
      direction: 'gte',
      description: 'Surrender 15 vs 9 at TC >= +5 (basic: hit)',
    },

    // 19. 14 vs 2: measured -7.79 +/- 0.24, worth 0.133e-4 units/round
    {
      hand: '14',
      dealer: '2',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -8,
      direction: 'lte',
      description: 'Hit 14 vs 2 at TC <= -8 (basic: stand)',
    },

    // 20. 15 vs A: measured 3.66 +/- 0.20, worth 0.132e-4 units/round
    {
      hand: '15',
      dealer: 'A',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 4,
      direction: 'gte',
      description: 'Surrender 15 vs A at TC >= +4 (basic: hit)',
    },

    // 21. 10 vs 9: measured -4.15 +/- 0.25, worth 0.125e-4 units/round
    {
      hand: '10',
      dealer: '9',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -4,
      direction: 'lte',
      description: 'Hit 10 vs 9 at TC <= -4 (basic: double)',
    },

    // 22. A8 vs 6: measured 2.13 +/- 0.16, worth 0.103e-4 units/round
    {
      hand: 'A8',
      dealer: '6',
      basicAction: 'S',
      deviationAction: 'DH',
      threshold: 2,
      direction: 'gte',
      description: 'Double A8 vs 6 at TC >= +2 (basic: stand)',
    },

    // 23. 8 vs 6: measured 3.98 +/- 0.15, worth 0.099e-4 units/round
    {
      hand: '8',
      dealer: '6',
      basicAction: 'H',
      deviationAction: 'DH',
      threshold: 4,
      direction: 'gte',
      description: 'Double 8 vs 6 at TC >= +4 (basic: hit)',
    },
  ],
};
