import { StrategySet } from '../../types/strategy.types';

/**
 * Hi-Opt II Indices - measured, not scaled.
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
 * (2x), which is what this file used to contain. This count's true count has a
 * standard deviation of 3.94 in real play, so the honest scale factor is
 * neither its level nor a round number, and the level-scaled table asked for
 * counts that were systematically too extreme - it made the deviations too late
 * or never.
 *
 * "basic" below is whatever this app's own BasicStrategy plays for that cell
 * under the default six-deck S17 / DAS / late-surrender rules, so each entry is
 * a real departure from what would otherwise happen.
 */
export const HI_OPT_II_INDICES: StrategySet = {
  id: 'hi_opt_ii_indices',
  name: 'Hi-Opt II Indices',
  systemId: 'hi-opt-ii',
  usesTrueCount: true,
  description: 'Hi-Opt II index plays measured from this engine, ranked by EV gain per round',
  deviations: [
    // Insurance - measured crossing at TC 4.40
    {
      hand: 'any',
      dealer: 'A',
      basicAction: 'decline',
      deviationAction: 'take_insurance',
      threshold: 4,
      direction: 'gte',
      description: 'Take insurance at TC >= +4',
    },

    //  2. 15 vs 10: measured -0.94 +/- 0.10, worth 1.597e-4 units/round
    {
      hand: '15',
      dealer: '10',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 15 vs 10 at TC <= -1 (basic: surrender)',
    },

    //  3. 12 vs 4: measured 0.50 +/- 0.10, worth 1.068e-4 units/round
    {
      hand: '12',
      dealer: '4',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: 0,
      direction: 'lte',
      description: 'Hit 12 vs 4 at TC <= 0 (basic: stand)',
    },

    //  4. 11 vs A: measured 1.24 +/- 0.07, worth 0.864e-4 units/round
    {
      hand: '11',
      dealer: 'A',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: 1,
      direction: 'lte',
      description: 'Hit 11 vs A at TC <= +1 (basic: double)',
    },

    //  5. 13 vs 2: measured -0.80 +/- 0.10, worth 0.696e-4 units/round
    {
      hand: '13',
      dealer: '2',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 13 vs 2 at TC <= -1 (basic: stand)',
    },

    //  6. 12 vs 6: measured -1.37 +/- 0.10, worth 0.538e-4 units/round
    {
      hand: '12',
      dealer: '6',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 12 vs 6 at TC <= -1 (basic: stand)',
    },

    //  7. 14 vs 10: measured 4.25 +/- 0.11, worth 0.466e-4 units/round
    {
      hand: '14',
      dealer: '10',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 4,
      direction: 'gte',
      description: 'Surrender 14 vs 10 at TC >= +4 (basic: hit)',
    },

    //  8. 12 vs 5: measured -1.93 +/- 0.12, worth 0.436e-4 units/round
    {
      hand: '12',
      dealer: '5',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -2,
      direction: 'lte',
      description: 'Hit 12 vs 5 at TC <= -2 (basic: stand)',
    },

    //  9. 13 vs 3: measured -2.87 +/- 0.11, worth 0.354e-4 units/round
    {
      hand: '13',
      dealer: '3',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -3,
      direction: 'lte',
      description: 'Hit 13 vs 3 at TC <= -3 (basic: stand)',
    },

    // 10. 16 vs 9: measured -0.59 +/- 0.10, worth 0.345e-4 units/round
    {
      hand: '16',
      dealer: '9',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 16 vs 9 at TC <= -1 (basic: surrender)',
    },

    // 11. 16 vs 10: measured -4.79 +/- 0.11, worth 0.323e-4 units/round
    {
      hand: '16',
      dealer: '10',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -5,
      direction: 'lte',
      description: 'Hit 16 vs 10 at TC <= -5 (basic: surrender)',
    },

    // 12. 12 vs 3: measured 2.73 +/- 0.16, worth 0.313e-4 units/round
    {
      hand: '12',
      dealer: '3',
      basicAction: 'H',
      deviationAction: 'S',
      threshold: 3,
      direction: 'gte',
      description: 'Stand 12 vs 3 at TC >= +3 (basic: hit)',
    },

    // 13. 9 vs 3: measured -1.56 +/- 0.10, worth 0.206e-4 units/round
    {
      hand: '9',
      dealer: '3',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -2,
      direction: 'lte',
      description: 'Hit 9 vs 3 at TC <= -2 (basic: double)',
    },

    // 14. 9 vs 2: measured 1.68 +/- 0.09, worth 0.200e-4 units/round
    {
      hand: '9',
      dealer: '2',
      basicAction: 'H',
      deviationAction: 'DH',
      threshold: 2,
      direction: 'gte',
      description: 'Double 9 vs 2 at TC >= +2 (basic: hit)',
    },

    // 15. 12 vs 2: measured 4.57 +/- 0.18, worth 0.158e-4 units/round
    {
      hand: '12',
      dealer: '2',
      basicAction: 'H',
      deviationAction: 'S',
      threshold: 5,
      direction: 'gte',
      description: 'Stand 12 vs 2 at TC >= +5 (basic: hit)',
    },

    // 16. 13 vs 4: measured -5.08 +/- 0.13, worth 0.158e-4 units/round
    {
      hand: '13',
      dealer: '4',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -5,
      direction: 'lte',
      description: 'Hit 13 vs 4 at TC <= -5 (basic: stand)',
    },

    // 17. 11 vs 10: measured -6.37 +/- 0.23, worth 0.146e-4 units/round
    {
      hand: '11',
      dealer: '10',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -6,
      direction: 'lte',
      description: 'Hit 11 vs 10 at TC <= -6 (basic: double)',
    },

    // 18. 15 vs 9: measured 3.65 +/- 0.13, worth 0.143e-4 units/round
    {
      hand: '15',
      dealer: '9',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 4,
      direction: 'gte',
      description: 'Surrender 15 vs 9 at TC >= +4 (basic: hit)',
    },

    // 19. 10 vs 9: measured -2.46 +/- 0.15, worth 0.141e-4 units/round
    {
      hand: '10',
      dealer: '9',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -2,
      direction: 'lte',
      description: 'Hit 10 vs 9 at TC <= -2 (basic: double)',
    },

    // 20. 14 vs 2: measured -5.09 +/- 0.16, worth 0.134e-4 units/round
    {
      hand: '14',
      dealer: '2',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -5,
      direction: 'lte',
      description: 'Hit 14 vs 2 at TC <= -5 (basic: stand)',
    },

    // 21. 15 vs A: measured 2.45 +/- 0.14, worth 0.129e-4 units/round
    {
      hand: '15',
      dealer: 'A',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 2,
      direction: 'gte',
      description: 'Surrender 15 vs A at TC >= +2 (basic: hit)',
    },

    // 22. 8 vs 6: measured 2.41 +/- 0.09, worth 0.113e-4 units/round
    {
      hand: '8',
      dealer: '6',
      basicAction: 'H',
      deviationAction: 'DH',
      threshold: 2,
      direction: 'gte',
      description: 'Double 8 vs 6 at TC >= +2 (basic: hit)',
    },

    // 23. A8 vs 6: measured 1.15 +/- 0.10, worth 0.111e-4 units/round
    {
      hand: 'A8',
      dealer: '6',
      basicAction: 'S',
      deviationAction: 'DH',
      threshold: 1,
      direction: 'gte',
      description: 'Double A8 vs 6 at TC >= +1 (basic: stand)',
    },
  ],
};
