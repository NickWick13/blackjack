import { StrategySet } from '../../types/strategy.types';

/**
 * Hi-Opt I Indices - measured, not scaled.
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
 * (1x), which is what this file used to contain. This count's true count has a
 * standard deviation of 2.12 in real play, so the honest scale factor is
 * neither its level nor a round number, and the level-scaled table asked for
 * counts that were systematically too extreme - it made the deviations too late
 * or never.
 *
 * "basic" below is whatever this app's own BasicStrategy plays for that cell
 * under the default six-deck S17 / DAS / late-surrender rules, so each entry is
 * a real departure from what would otherwise happen.
 */
export const HI_OPT_I_INDICES: StrategySet = {
  id: 'hi_opt_i_indices',
  name: 'Hi-Opt I Indices',
  systemId: 'hi-opt-i',
  usesTrueCount: true,
  description: 'Hi-Opt I index plays measured from this engine, ranked by EV gain per round',
  deviations: [
    // Insurance - measured crossing at TC 2.55
    {
      hand: 'any',
      dealer: 'A',
      basicAction: 'decline',
      deviationAction: 'take_insurance',
      threshold: 3,
      direction: 'gte',
      description: 'Take insurance at TC >= +3',
    },

    //  2. 15 vs 10: measured -0.46 +/- 0.03, worth 1.803e-4 units/round
    {
      hand: '15',
      dealer: '10',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: 0,
      direction: 'lte',
      description: 'Hit 15 vs 10 at TC <= 0 (basic: surrender)',
    },

    //  3. 12 vs 4: measured 0.13 +/- 0.06, worth 0.897e-4 units/round
    {
      hand: '12',
      dealer: '4',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: 0,
      direction: 'lte',
      description: 'Hit 12 vs 4 at TC <= 0 (basic: stand)',
    },

    //  4. 11 vs A: measured 0.79 +/- 0.03, worth 0.858e-4 units/round
    {
      hand: '11',
      dealer: 'A',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: 1,
      direction: 'lte',
      description: 'Hit 11 vs A at TC <= +1 (basic: double)',
    },

    //  5. 13 vs 2: measured -0.46 +/- 0.07, worth 0.644e-4 units/round
    {
      hand: '13',
      dealer: '2',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: 0,
      direction: 'lte',
      description: 'Hit 13 vs 2 at TC <= 0 (basic: stand)',
    },

    //  6. 12 vs 6: measured -0.79 +/- 0.05, worth 0.477e-4 units/round
    {
      hand: '12',
      dealer: '6',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 12 vs 6 at TC <= -1 (basic: stand)',
    },

    //  7. 14 vs 10: measured 2.54 +/- 0.09, worth 0.391e-4 units/round
    {
      hand: '14',
      dealer: '10',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 3,
      direction: 'gte',
      description: 'Surrender 14 vs 10 at TC >= +3 (basic: hit)',
    },

    //  8. 16 vs 9: measured -0.16 +/- 0.05, worth 0.365e-4 units/round
    {
      hand: '16',
      dealer: '9',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: 0,
      direction: 'lte',
      description: 'Hit 16 vs 9 at TC <= 0 (basic: surrender)',
    },

    //  9. 12 vs 5: measured -1.26 +/- 0.07, worth 0.359e-4 units/round
    {
      hand: '12',
      dealer: '5',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 12 vs 5 at TC <= -1 (basic: stand)',
    },

    // 10. 13 vs 3: measured -1.40 +/- 0.07, worth 0.357e-4 units/round
    {
      hand: '13',
      dealer: '3',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 13 vs 3 at TC <= -1 (basic: stand)',
    },

    // 11. 16 vs 10: measured -2.52 +/- 0.09, worth 0.320e-4 units/round
    {
      hand: '16',
      dealer: '10',
      basicAction: 'SU',
      deviationAction: 'H',
      threshold: -3,
      direction: 'lte',
      description: 'Hit 16 vs 10 at TC <= -3 (basic: surrender)',
    },

    // 12. 12 vs 3: measured 1.60 +/- 0.08, worth 0.275e-4 units/round
    {
      hand: '12',
      dealer: '3',
      basicAction: 'H',
      deviationAction: 'S',
      threshold: 2,
      direction: 'gte',
      description: 'Stand 12 vs 3 at TC >= +2 (basic: hit)',
    },

    // 13. 9 vs 2: measured 0.73 +/- 0.08, worth 0.206e-4 units/round
    {
      hand: '9',
      dealer: '2',
      basicAction: 'H',
      deviationAction: 'DH',
      threshold: 1,
      direction: 'gte',
      description: 'Double 9 vs 2 at TC >= +1 (basic: hit)',
    },

    // 14. 15 vs 9: measured 1.73 +/- 0.04, worth 0.200e-4 units/round
    {
      hand: '15',
      dealer: '9',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 2,
      direction: 'gte',
      description: 'Surrender 15 vs 9 at TC >= +2 (basic: hit)',
    },

    // 15. 15 vs A: measured 1.10 +/- 0.06, worth 0.184e-4 units/round
    {
      hand: '15',
      dealer: 'A',
      basicAction: 'H',
      deviationAction: 'SU',
      threshold: 1,
      direction: 'gte',
      description: 'Surrender 15 vs A at TC >= +1 (basic: hit)',
    },

    // 16. 9 vs 3: measured -0.97 +/- 0.06, worth 0.160e-4 units/round
    {
      hand: '9',
      dealer: '3',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 9 vs 3 at TC <= -1 (basic: double)',
    },

    // 17. 12 vs 2: measured 2.40 +/- 0.10, worth 0.158e-4 units/round
    {
      hand: '12',
      dealer: '2',
      basicAction: 'H',
      deviationAction: 'S',
      threshold: 2,
      direction: 'gte',
      description: 'Stand 12 vs 2 at TC >= +2 (basic: hit)',
    },

    // 18. 13 vs 4: measured -2.76 +/- 0.10, worth 0.151e-4 units/round
    {
      hand: '13',
      dealer: '4',
      basicAction: 'S',
      deviationAction: 'H',
      threshold: -3,
      direction: 'lte',
      description: 'Hit 13 vs 4 at TC <= -3 (basic: stand)',
    },

    // 19. 10 vs 9: measured -1.38 +/- 0.12, worth 0.123e-4 units/round
    {
      hand: '10',
      dealer: '9',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -1,
      direction: 'lte',
      description: 'Hit 10 vs 9 at TC <= -1 (basic: double)',
    },

    // 20. A8 vs 6: measured 0.74 +/- 0.04, worth 0.112e-4 units/round
    {
      hand: 'A8',
      dealer: '6',
      basicAction: 'S',
      deviationAction: 'DH',
      threshold: 1,
      direction: 'gte',
      description: 'Double A8 vs 6 at TC >= +1 (basic: stand)',
    },

    // 21. 11 vs 10: measured -3.70 +/- 0.15, worth 0.110e-4 units/round
    {
      hand: '11',
      dealer: '10',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: -4,
      direction: 'lte',
      description: 'Hit 11 vs 10 at TC <= -4 (basic: double)',
    },

    // 22. A2 vs 5: measured -0.15 +/- 0.07, worth 0.105e-4 units/round
    {
      hand: 'A2',
      dealer: '5',
      basicAction: 'D',
      deviationAction: 'H',
      threshold: 0,
      direction: 'lte',
      description: 'Hit A2 vs 5 at TC <= 0 (basic: double)',
    },

    // 23. 8 vs 6: measured 1.57 +/- 0.05, worth 0.096e-4 units/round
    {
      hand: '8',
      dealer: '6',
      basicAction: 'H',
      deviationAction: 'DH',
      threshold: 2,
      direction: 'gte',
      description: 'Double 8 vs 6 at TC >= +2 (basic: hit)',
    },
  ],
};
