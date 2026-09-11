/**
 * Strategy deviation (index play) resolution
 *
 * Two bugs lived here:
 * 1. The comparison direction was inferred from the sign of the threshold, so
 *    "hit 12 vs 4 at TC <= 0" fired at TC >= 0 - the exact opposite - and KO's
 *    "stand 16 vs 10 at RC >= -4" was inverted too.
 * 2. Lookup was by hand total only, so a soft 16 (A,5) picked up the hard-16
 *    index play and got surrendered whenever the count was non-negative.
 */

import { AIPlayer } from '../lib/ai/AIPlayer';
import { BasicStrategy } from '../lib/strategy/BasicStrategy';
import { StrategyResolver } from '../lib/strategy/StrategyResolver';
import { Card } from '../types/card.types';
import { GameRules, PlayerHand } from '../types/game.types';
import { HI_OPT_I, HI_OPT_II, RAPC, USTON_APC } from '../constants/countingSystems';
import { HandEvaluator } from '../lib/hand/HandEvaluator';
import { ILLUSTRIOUS_18 } from '../constants/strategies/illustrious18';
import { KO_PREFERRED } from '../constants/strategies/koPreferred';
import { ALL_STRATEGY_SETS, SYSTEM_STRATEGY_MAP, getStrategySetById } from '../constants/systemStrategyPairs';

const card = (rank: Card['rank'], suit: Card['suit'] = 'spades'): Card => ({ rank, suit });

const hand = (cards: Card[]): PlayerHand => ({
  id: 'h', spotIndex: 0, cards, value: HandEvaluator.calculateValue(cards), bet: 100,
  status: 'active', doubled: false, split: false, splitCount: 0,
});

const rules: GameRules = {
  deckCount: 6, penetration: 0.75, dealerHitsSoft17: true, blackjackPayout: 1.5,
  doubleAfterSplit: true, lateSurrender: true, maxSplits: 3, canResplitAces: false,
  canHitSplitAces: false, insuranceAllowed: true, midShoeEntry: true, doubleOn: 'any',
};

const makeAI = (set = ILLUSTRIOUS_18) =>
  new AIPlayer(new BasicStrategy(rules), new StrategyResolver(set), ((k: string) => k) as any);

describe('Strategy deviations', () => {
  describe('every deviation declares its comparison direction', () => {
    it('catalogues every paired strategy set', () => {
      const pairedIds = Object.values(SYSTEM_STRATEGY_MAP).map(set => set.id).sort();

      expect(ALL_STRATEGY_SETS.map(set => set.id).sort()).toEqual(pairedIds);
      for (const id of pairedIds) expect(getStrategySetById(id)?.id).toBe(id);
    });

    it.each(Object.entries(SYSTEM_STRATEGY_MAP))('%s', (_id, set) => {
      for (const d of set.deviations) {
        expect(['gte', 'lte', 'gt', 'lt']).toContain(d.direction);

        // Where the description states the comparison, it must agree - the
        // direction can never be inferred from the sign of the threshold
        if (d.description.includes('<=')) expect(d.direction).toBe('lte');
        else if (d.description.includes('>=')) expect(d.direction).toBe('gte');
        else if (/below/i.test(d.description)) expect(d.direction).toBe('lt');
      }
    });
  });

  describe('threshold direction is independent of sign', () => {
    it('hits 12 vs 4 only at TC <= 0 (threshold 0 is a "lte" rule)', () => {
      const ai = makeAI();
      const h = hand([card('9'), card('3')]); // hard 12

      expect(ai.decideAction(h, card('4'), false, false, false, -1).action).toBe('hit');
      expect(ai.decideAction(h, card('4'), false, false, false, 0).action).toBe('hit');
      // Positive count: basic strategy stands on 12 vs 4
      expect(ai.decideAction(h, card('4'), false, false, false, 1).action).toBe('stand');
      expect(ai.decideAction(h, card('4'), false, false, false, 4).action).toBe('stand');
    });

    it('applies KO "stand 16 vs 10 at RC >= -4" upward, not downward', () => {
      const ai = makeAI(KO_PREFERRED);
      const h = hand([card('10'), card('6')]);

      // No surrender available, so the deviation decides between hit and stand
      expect(ai.decideAction(h, card('10'), false, false, false, -4).action).toBe('stand');
      expect(ai.decideAction(h, card('10'), false, false, false, 5).action).toBe('stand');
      expect(ai.decideAction(h, card('10'), false, false, false, -10).action).toBe('hit');
    });
  });

  describe('hard index plays never apply to soft hands', () => {
    it('does not surrender soft 16 (A,5) vs 10', () => {
      const ai = makeAI();
      const soft16 = hand([card('A'), card('5')]);
      const hard16 = hand([card('10'), card('6')]);

      // The hard 16 vs 10 index play is available at TC >= 0...
      expect(ai.decideAction(hard16, card('10'), false, false, true, 2).action).toBe('surrender');
      // ...but a soft 16 must simply hit
      expect(ai.decideAction(soft16, card('10'), false, false, true, 2).action).toBe('hit');
    });

    it('does not stand soft 13 (A,2) vs 2 on the hard-13 index', () => {
      const ai = makeAI();
      const soft13 = hand([card('A'), card('2')]);
      expect(ai.decideAction(soft13, card('2'), false, false, false, -3).action).toBe('hit');
    });

    it('still applies soft index plays keyed by composition', () => {
      const ai = makeAI(SYSTEM_STRATEGY_MAP['cac2']); // has "A8 vs 6" double
      const soft19 = hand([card('A'), card('8')]);

      expect(ai.decideAction(soft19, card('6'), true, false, false, 0).action).toBe('stand');
      expect(ai.decideAction(soft19, card('6'), true, false, false, 2).action).toBe('doubleDown');
    });
  });

  describe('multiple index plays for the same hand', () => {
    it('picks the play designed for the more extreme count', () => {
      // Zen has both "surrender 15 vs 10 at TC >= 0" and "stand 15 vs 10 at TC >= +4"
      const resolver = new StrategyResolver(SYSTEM_STRATEGY_MAP['zen']);
      const info = { value: 15, isSoft: false, isPair: false };

      expect(resolver.resolveDeviation(info, card('10'), 1)?.deviationAction).toBe('SU');
      expect(resolver.resolveDeviation(info, card('10'), 5)?.deviationAction).toBe('S');
      expect(resolver.resolveDeviation(info, card('10'), -1)).toBeUndefined();
    });
  });
});

describe('FELT-F published index tables', () => {
  const felt = SYSTEM_STRATEGY_MAP['felt'];
  const find = (hand: string, dealer: string) =>
    felt.deviations.find(d => d.hand === hand && d.dealer === dealer);

  it('insures at the six-deck index, not a scaled Hi-Lo one', () => {
    // The published table reads: 1 deck TC 3, 2 decks TC 5, 4/6/8 decks TC 6
    expect(find('any', 'A')).toMatchObject({ threshold: 6, direction: 'gte' });
  });

  it('adds the surrenders basic strategy does not make', () => {
    expect(find('15', '9')).toMatchObject({ deviationAction: 'SU', threshold: 4, direction: 'gte' });
    expect(find('14', '10')).toMatchObject({ deviationAction: 'SU', threshold: 5, direction: 'gte' });
    expect(find('13', '10')).toMatchObject({ deviationAction: 'SU', threshold: 13, direction: 'gte' });
    expect(find('8,8', '10')).toMatchObject({ deviationAction: 'SU', threshold: 1, direction: 'gte' });
  });

  it('stops surrendering below the index where basic strategy would', () => {
    // Basic strategy surrenders 16 vs 9 always; the table says only from -1 up
    expect(find('16', '9')).toMatchObject({ deviationAction: 'H', threshold: -1, direction: 'lt' });
    expect(find('16', '10')).toMatchObject({ deviationAction: 'H', threshold: -6, direction: 'lt' });
  });

  it('carries the soft and hard double indices', () => {
    expect(find('A8', '6')).toMatchObject({ deviationAction: 'DH', threshold: 0 });
    expect(find('A7', '2')).toMatchObject({ deviationAction: 'DH', threshold: 1 });
    expect(find('10', '10')).toMatchObject({ deviationAction: 'DH', threshold: 13 });
    expect(find('9', '7')).toMatchObject({ deviationAction: 'DH', threshold: 10 });
    expect(find('8', '6')).toMatchObject({ deviationAction: 'DH', threshold: 5 });
  });

  it('stops doubling below the index where basic strategy would', () => {
    expect(find('11', 'A')).toMatchObject({ deviationAction: 'DH', threshold: 2, direction: 'gte' });
    expect(find('9', '4')).toMatchObject({ deviationAction: 'H', threshold: -5, direction: 'lt' });
  });

  it('actually changes play at the published counts', () => {
    const ai = makeAI(felt);
    const soft19 = hand([card('A'), card('8')]);

    // A8 vs 6: stand below TC 0, double at 0 and above
    expect(ai.decideAction(soft19, card('6'), true, false, false, -1).action).toBe('stand');
    expect(ai.decideAction(soft19, card('6'), true, false, false, 0).action).toBe('doubleDown');

    // 16 vs 9: basic surrenders, the table hits below -1
    const hard16 = hand([card('10'), card('6')]);
    expect(ai.decideAction(hard16, card('9'), false, false, true, 0).action).toBe('surrender');
    expect(ai.decideAction(hard16, card('9'), false, false, true, -3).action).toBe('hit');
  });
});

describe('Measured Hi-Opt / Uston / RAPC index tables', () => {
  const measuredSystems = ['hi-opt-i', 'hi-opt-ii', 'uston-apc', 'rapc'] as const;

  it.each(measuredSystems)('%s is a full measured table, not a level-scaled Illustrious 18 copy', (id) => {
    const set = SYSTEM_STRATEGY_MAP[id];

    // Insurance plus the top 22 deviations. A scaled I18 set only has 18.
    expect(set.deviations).toHaveLength(23);
    expect(set.deviations.find(d => d.hand === 'any' && d.dealer === 'A')).toMatchObject({
      deviationAction: 'take_insurance',
      direction: 'gte',
    });
  });

  it('preserves the measured low-count surrender fallback for Hi-Opt II', () => {
    const ai = makeAI(SYSTEM_STRATEGY_MAP['hi-opt-ii']);
    const hard15 = hand([card('10'), card('5')]);

    // Basic strategy surrenders 15 vs 10. The measured table hits only below -1.
    expect(ai.decideAction(hard15, card('10'), false, false, true, -2).action).toBe('hit');
    expect(ai.decideAction(hard15, card('10'), false, false, true, -1).action).toBe('hit');
    expect(ai.decideAction(hard15, card('10'), false, false, true, 0).action).toBe('surrender');
  });

  it('uses RAPC insurance at measured TC +10 rather than the former scaled +12', () => {
    const insurance = SYSTEM_STRATEGY_MAP['rapc'].deviations.find(
      d => d.hand === 'any' && d.dealer === 'A'
    );
    expect(insurance).toMatchObject({ threshold: 10, direction: 'gte' });
  });

  it('keeps the AI insurance thresholds aligned with each measured table', () => {
    expect(HI_OPT_I.insuranceIndex).toBe(3);
    expect(HI_OPT_II.insuranceIndex).toBe(4);
    expect(USTON_APC.insuranceIndex).toBe(7);
    expect(RAPC.insuranceIndex).toBe(10);
  });
});
