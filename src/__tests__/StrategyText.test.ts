import i18n from '../i18n/config';
import { describeDeviation, formatThreshold } from '../i18n/strategyText';
import { ALL_STRATEGY_SETS } from '../constants/systemStrategyPairs';
import { ILLUSTRIOUS_18 } from '../constants/strategies/illustrious18';

const sv = i18n.getFixedT('sv');

it('distinguishes strict and inclusive thresholds', () => {
  const rule = ILLUSTRIOUS_18.deviations[0];
  expect(formatThreshold({ ...rule, threshold: -1, direction: 'lt' })).toBe('< -1');
  expect(formatThreshold({ ...rule, threshold: -1, direction: 'lte' })).toBe('≤ -1');
  expect(formatThreshold({ ...rule, threshold: 1, direction: 'gt' })).toBe('> +1');
  expect(formatThreshold({ ...rule, threshold: 0, direction: 'gte' })).toBe('≥ 0');
});

it('formats each Swedish deviation with the correct count and keeps the original fallback', () => {
  const en = i18n.getFixedT('en');
  for (const { deviations, usesTrueCount } of ALL_STRATEGY_SETS) {
    for (const dev of deviations) {
      const text = describeDeviation(sv, dev, usesTrueCount);
      expect(text).toContain(`vid ${usesTrueCount ? 'TC' : 'RC'} ${formatThreshold(dev)}`);
      expect(text).not.toMatch(/{{|strategy:/);
      expect(describeDeviation(en, dev, usesTrueCount)).toBe(dev.description);
    }
  }
});
