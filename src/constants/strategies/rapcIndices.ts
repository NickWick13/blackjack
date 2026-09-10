import { StrategySet } from '../../types/strategy.types';

/**
 * RAPC Indices - measured, not scaled.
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
 * (4x), which is what this file used to contain. This count's true count has a
 * standard deviation of 7.52 in real play, so the honest scale factor is
 * neither its level nor a round number, and the level-scaled table asked for
 * counts that were systematically too extreme - it made the deviations too late
 * or never.
 *
 * "basic" below is whatever this app's own BasicStrategy plays for that cell
 * under the default six-deck S17 / DAS / late-surrender rules, so each entry is
 * a real departure from what would otherwise happen.
 */
export const RAPC_INDICES: StrategySet = {
  id: 'rapc_indices',
  name: 'RAPC Indices',
  systemId: 'rapc',
  usesTrueCount: true,
  description: 'RAPC index plays measured from this engine, ranked by EV gain per round',
  deviations: [
    // Insurance - measured crossing at TC 9.76
    {
      hand: 'any',
      dealer: 'A',
      basicAction: 'decline',
      deviationAction: 'take_insurance',
      threshold: 10,
      direction: 'gte',
      description: 'Take insurance at TC >= +10',
    },

    //  2. 15 vs 10: measured -1.32 +/- 0.14, worth 1.756e-4 units/round
    {
      hand: '15',
      dealer: '10',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 15 vs 10 at TC <= -1 (basic: surrender)',
    },

    //  3. 12 vs 4: measured 1.05 +/- 0.23, worth 0.942e-4 units/round
    {
      hand: '12',
      dealer: '4',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: 1,
      direction: 'lte',
      description: 'Hit 12 vs 4 at TC <= +1 (basic: stand)',
    },

    //  4. 13 vs 2: measured -1.14 +/- 0.19, worth 0.701e-4 units/round
    {
      hand: '13',
      dealer: '2',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 13 vs 2 at TC <= -1 (basic: stand)',
    },

    //  5. 11 vs A: measured 1.82 +/- 0.14, worth 0.669e-4 units/round
    {
      hand: '11',
      dealer: 'A',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: 2,
      direction: 'lte',
      description: 'Hit 11 vs A at TC <= +2 (basic: double)',
    },

    //  6. 14 vs 10: measured 8.65 +/- 0.28, worth 0.444e-4 units/round
    {
      hand: '14',
      dealer: '10',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 9,
      direction: 'gte',
      description: 'Surrender 14 vs 10 at TC >= +9 (basic: hit)',
    },

    //  7. 12 vs 6: measured -3.12 +/- 0.34, worth 0.360e-4 units/round
    {
      hand: '12',
      dealer: '6',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -3,
      direction: 'lte',
      description: 'Hit 12 vs 6 at TC <= -3 (basic: stand)',
    },

    //  8. 16 vs 9: measured -0.90 +/- 0.17, worth 0.345e-4 units/round
    {
      hand: '16',
      dealer: '9',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 16 vs 9 at TC <= -1 (basic: surrender)',
    },

    //  9. 12 vs 5: measured -4.26 +/- 0.25, worth 0.342e-4 units/round
    {
      hand: '12',
      dealer: '5',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -4,
      direction: 'lte',
      description: 'Hit 12 vs 5 at TC <= -4 (basic: stand)',
    },

    // 10. 13 vs 3: measured -5.35 +/- 0.26, worth 0.335e-4 units/round
    {
      hand: '13',
      dealer: '3',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -5,
      direction: 'lte',
      description: 'Hit 13 vs 3 at TC <= -5 (basic: stand)',
    },

    // 11. 16 vs 10: measured -9.39 +/- 0.24, worth 0.285e-4 units/round
    {
      hand: '16',
      dealer: '10',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -9,
      direction: 'lte',
      description: 'Hit 16 vs 10 at TC <= -9 (basic: surrender)',
    },

    // 12. 9 vs 2: measured 3.10 +/- 0.19, worth 0.184e-4 units/round
    {
      hand: '9',
      dealer: '2',
      basicAction: 'H',
      deviationAction: 'DH',
      threshold: 3,
      direction: 'gte',
      description: 'Double 9 vs 2 at TC >= +3 (basic: hit)',
    },

    // 13. 9 vs 3: measured -3.13 +/- 0.18, worth 0.184e-4 units/round
    {
      hand: '9',
      dealer: '3',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -3,
      direction: 'lte',
      description: 'Hit 9 vs 3 at TC <= -3 (basic: double)',
    },

    // 14. 12 vs 3: measured 7.13 +/- 0.32, worth 0.181e-4 units/round
    {
      hand: '12',
      dealer: '3',
      basicAction: 'H',
      deviationAction: 'S',
      threshold: 7,
      direction: 'gte',
      description: 'Stand 12 vs 3 at TC >= +7 (basic: hit)',
    },

    // 15. 15 vs A: measured 3.68 +/- 0.25, worth 0.171e-4 units/round
    {
      hand: '15',
      dealer: 'A',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 4,
      direction: 'gte',
      description: 'Surrender 15 vs A at TC >= +4 (basic: hit)',
    },

    // 16. 15 vs 9: measured 6.81 +/- 0.20, worth 0.158e-4 units/round
    {
      hand: '15',
      dealer: '9',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 7,
      direction: 'gte',
      description: 'Surrender 15 vs 9 at TC >= +7 (basic: hit)',
    },

    // 17. 13 vs 4: measured -10.26 +/- 0.40, worth 0.147e-4 units/round
    {
      hand: '13',
      dealer: '4',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -10,
      direction: 'lte',
      description: 'Hit 13 vs 4 at TC <= -10 (basic: stand)',
    },

    // 18. A8 vs 6: measured 1.53 +/- 0.19, worth 0.118e-4 units/round
    {
      hand: 'A8',
      dealer: '6',
      basicAction: 'S',
      deviationAction: 'DH',
      threshold: 2,
      direction: 'gte',
      description: 'Double A8 vs 6 at TC >= +2 (basic: stand)',
    },

    // 19. 10 vs 10: measured 11.09 +/- 0.66, worth 0.110e-4 units/round
    {
      hand: '10',
      dealer: '10',
      basicAction: 'H',
      deviationAction: 'DH',
      threshold: 11,
      direction: 'gte',
      description: 'Double 10 vs 10 at TC >= +11 (basic: hit)',
    },

    // 20. 10 vs 9: measured -5.42 +/- 0.36, worth 0.110e-4 units/round
    {
      hand: '10',
      dealer: '9',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -5,
      direction: 'lte',
      description: 'Hit 10 vs 9 at TC <= -5 (basic: double)',
    },

    // 21. 10,10 vs 6: measured 14.70 +/- 0.29, worth 0.106e-4 units/round
    {
      hand: '10,10',
      dealer: '6',
      basicAction: 'S',
      deviationAction: 'SP',
      threshold: 15,
      direction: 'gte',
      description: 'Split 10,10 vs 6 at TC >= +15 (basic: stand)',
    },

    // 22. 14 vs 2: measured -10.94 +/- 0.35, worth 0.106e-4 units/round
    {
      hand: '14',
      dealer: '2',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -11,
      direction: 'lte',
      description: 'Hit 14 vs 2 at TC <= -11 (basic: stand)',
    },

    // 23. A8 vs 5: measured 3.48 +/- 0.23, worth 0.099e-4 units/round
    {
      hand: 'A8',
      dealer: '5',
      basicAction: 'S',
      deviationAction: 'DH',
      threshold: 3,
      direction: 'gte',
      description: 'Double A8 vs 5 at TC >= +3 (basic: stand)',
    },
  ],
};
