/**
 * Counting system definitions
 *
 * Omega II was defined with 9 = 0, which made it sum to +4 per deck while still
 * being flagged as balanced. Dividing that drifting running count by the decks
 * remaining pushed the "true count" up as the shoe was dealt (+12 by 75%
 * penetration), so the AI bet the maximum on shoes carrying no advantage.
 *
 * KO always started at a running count of 0 instead of its Initial Running
 * Count of -4 x (decks - 1), shifting every index and bet threshold by 20 in a
 * six-deck game.
 */

import {
  ALL_COUNTING_SYSTEMS,
  HI_LO,
  KO,
  OMEGA_II,
  getInitialRunningCount,
} from '../constants/countingSystems';
import { gameReducer, createInitialState } from '../context/gameReducer';

const deckSum = (system: typeof HI_LO) =>
  Object.values(system.values).reduce((sum, v) => sum + v * 4, 0);

describe('Counting systems', () => {
  it.each(ALL_COUNTING_SYSTEMS.map(s => [s.name, s] as const))(
    '%s: balanced flag matches the tag sum',
    (_name, system) => {
      const sum = deckSum(system);
      expect(sum).toBe(system.isBalanced ? 0 : system.tagSumPerDeck);
      if (system.isBalanced) expect(system.tagSumPerDeck).toBe(0);
    }
  );

  it.each(ALL_COUNTING_SYSTEMS.map(s => [s.name, s] as const))(
    '%s: declares a four-step bet ramp',
    (_name, system) => {
      expect(system.betThresholds).toHaveLength(4);
      const sorted = [...system.betThresholds].sort((a, b) => a - b);
      expect(system.betThresholds).toEqual(sorted);
    }
  );

  describe('initial running count', () => {
    it('is 0 for balanced systems', () => {
      expect(getInitialRunningCount(HI_LO, 6)).toBe(0);
      expect(getInitialRunningCount(OMEGA_II, 8)).toBe(0);
    });

    it('is -4 x (decks - 1) for KO', () => {
      expect(getInitialRunningCount(KO, 6)).toBe(-20);
      expect(getInitialRunningCount(KO, 2)).toBe(-4);
      expect(getInitialRunningCount(KO, 1)).toBe(0);
    });

    it('is applied on shuffle, reset and system change', () => {
      let state = createInitialState();
      state = gameReducer(state, { type: 'SET_COUNTING_SYSTEM', system: KO });
      expect(state.runningCount).toBe(-20); // 6 decks

      state = gameReducer(state, { type: 'UPDATE_COUNT', card: { rank: '5', suit: 'spades' } });
      expect(state.runningCount).toBe(-19);

      expect(gameReducer(state, { type: 'RESET_COUNT' }).runningCount).toBe(-20);
      expect(gameReducer(state, { type: 'SHUFFLE_SHOE' }).runningCount).toBe(-20);
    });

    it('uses a published table when the system has one', () => {
      // REKO publishes its IRC rather than deriving it: -1 / -5 / -20 / -27
      const reko = ALL_COUNTING_SYSTEMS.find(s => s.id === 'reko')!;
      expect(getInitialRunningCount(reko, 1)).toBe(-1);
      expect(getInitialRunningCount(reko, 2)).toBe(-5);
      expect(getInitialRunningCount(reko, 6)).toBe(-20);
      expect(getInitialRunningCount(reko, 8)).toBe(-27);

      // The table skips 3-5 and 7, so those interpolate between neighbours
      expect(getInitialRunningCount(reko, 4)).toBeLessThan(-5);
      expect(getInitialRunningCount(reko, 4)).toBeGreaterThan(-20);
      expect(getInitialRunningCount(reko, 7)).toBeLessThan(-20);
      expect(getInitialRunningCount(reko, 7)).toBeGreaterThan(-27);
    });

    it('differs from the KO formula where REKO says so', () => {
      const reko = ALL_COUNTING_SYSTEMS.find(s => s.id === 'reko')!;
      // KO's formula would give 0 / -4 / -20 / -28
      expect(getInitialRunningCount(reko, 1)).not.toBe(getInitialRunningCount(KO, 1));
      expect(getInitialRunningCount(reko, 8)).not.toBe(getInitialRunningCount(KO, 8));
      expect(getInitialRunningCount(reko, 6)).toBe(getInitialRunningCount(KO, 6));
    });

    it('follows a deck count change', () => {
      let state = createInitialState();
      state = gameReducer(state, { type: 'SET_COUNTING_SYSTEM', system: KO });
      state = gameReducer(state, {
        type: 'SET_RULES',
        rules: { ...state.rules, deckCount: 8 },
      });
      expect(state.runningCount).toBe(-28);
    });
  });
});
