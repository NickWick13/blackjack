import type { StrategyDeviation } from '../types/strategy.types';

type Translate = (key: string, options?: Record<string, unknown>) => string;

const operators = { gte: '≥', lte: '≤', gt: '>', lt: '<' };
const actionKeys: Record<string, string> = {
  H: 'hit', S: 'stand', D: 'doubleDown', DH: 'doubleDown', DS: 'doubleDown',
  SP: 'split', SU: 'surrender',
};

export function formatThreshold({ direction, threshold }: StrategyDeviation) {
  return `${operators[direction]} ${threshold > 0 ? '+' : ''}${threshold}`;
}

// Use the same structured rule in the table, hint and AI explanation. Keep the
// original description for languages without a localized template.
export function describeDeviation(t: Translate, dev: StrategyDeviation, usesTrueCount: boolean) {
  const options = {
    defaultValue: dev.description,
    countType: usesTrueCount ? 'TC' : 'RC',
    threshold: formatThreshold(dev),
  };
  if (dev.deviationAction === 'take_insurance') {
    return t('strategy:insuranceAtCount', options);
  }
  const actionKey = actionKeys[dev.deviationAction];
  if (!actionKey) return dev.description;
  return t('strategy:playAtCount', {
    ...options,
    action: t(`strategy:${actionKey}`),
    hand: dev.hand,
    dealer: dev.dealer,
  });
}
