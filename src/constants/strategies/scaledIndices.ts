import { StrategySet, StrategyDeviation } from '../../types/strategy.types';
import { ILLUSTRIOUS_18 } from './illustrious18';

/**
 * Index plays for systems that have no published set of their own here.
 *
 * The Illustrious 18 thresholds are expressed in Hi-Lo true counts. A level-2
 * count runs on roughly twice that scale and a level-3 count on three times it,
 * so the same play happens at the same real advantage once the threshold is
 * multiplied by the count's level.
 *
 * This is a scale conversion, not a published index set: the exact index for a
 * given play also depends on how efficiently a particular count tracks that
 * play. Treat these as a good approximation rather than as authoritative
 * numbers, and replace them with measured indices if better ones are available.
 */
export function scaleStrategySet(
  base: StrategySet,
  level: number,
  meta: { id: string; name: string; systemId: string; description: string }
): StrategySet {
  const deviations: StrategyDeviation[] = base.deviations.map(deviation => ({
    ...deviation,
    threshold: deviation.threshold * level,
    description: `${deviation.description}（由 Hi-Lo 索引 x${level} 換算）`,
  }));

  return { ...meta, usesTrueCount: true, deviations };
}

/** Hi-Opt I is a level-1 count, so its indices match Hi-Lo's directly */
export const HI_OPT_I_INDICES = scaleStrategySet(ILLUSTRIOUS_18, 1, {
  id: 'hi_opt_i_indices',
  name: 'Hi-Opt I Indices',
  systemId: 'hi-opt-i',
  description: 'Illustrious 18 的門檻，Hi-Opt I 與 Hi-Lo 同為 level-1，刻度相同',
});

export const HI_OPT_II_INDICES = scaleStrategySet(ILLUSTRIOUS_18, 2, {
  id: 'hi_opt_ii_indices',
  name: 'Hi-Opt II Indices',
  systemId: 'hi-opt-ii',
  description: 'Illustrious 18 的門檻，依 level-2 刻度換算（x2）',
});

export const USTON_APC_INDICES = scaleStrategySet(ILLUSTRIOUS_18, 3, {
  id: 'uston_apc_indices',
  name: 'Uston APC Indices',
  systemId: 'uston-apc',
  description: 'Illustrious 18 的門檻，依 level-3 刻度換算（x3）',
});

/** FELT is a balanced level-2 count, so the Hi-Lo indices double */
export const FELT_INDICES = scaleStrategySet(ILLUSTRIOUS_18, 2, {
  id: 'felt_indices',
  name: 'FELT Indices',
  systemId: 'felt',
  description: 'Illustrious 18 的門檻，依 level-2 刻度換算（x2）',
});

/** RAPC is a level-4 count, so the Hi-Lo indices quadruple */
export const RAPC_INDICES = scaleStrategySet(ILLUSTRIOUS_18, 4, {
  id: 'rapc_indices',
  name: 'RAPC Indices',
  systemId: 'rapc',
  description: 'Illustrious 18 的門檻，依 level-4 刻度換算（x4）',
});
