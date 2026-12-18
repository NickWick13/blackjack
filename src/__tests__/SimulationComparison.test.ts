import { compare, asCsv, defaults, validSettings, strategies, fractions } from '../lib/simulation/comparison';
import { referenceRounds, ReferenceRound } from '../lib/simulation/headless';
import { HI_LO } from '../constants/countingSystems';
import { getKellyBet, getSpreadBet } from '../lib/ai/BankrollManager';

const hand = (net: number, exposure = 1, count = 4): ReferenceRound => ({ net, exposure, count, played: true });
const one = { ...defaults, sessions: 1, rounds: 1 };

describe('paired bankroll simulation', () => {
  it('deals once per session, reuses outcomes and calculates drawdown from the peak', () => {
    const deal = jest.fn(() => [hand(1), hand(-2, 2), hand(0.5)]);
    const result = compare({ ...defaults, sessions: 2, rounds: 3, seed: 0xffffffff }, deal);
    expect(deal.mock.calls).toEqual([[0xffffffff, 3, 'hi-lo', true], [0, 3, 'hi-lo', true]]);
    expect(result.sessions).toHaveLength(10);
    expect(result.sessions[0]).toMatchObject({ bets: 3, wagered: 100, peak: 25025, balance: 24987.5 });
    expect(result.sessions[0].drawdown).toBeCloseTo(50 / 25025);
    expect(result.curve.map(p => p.flat)).toEqual([25000, 25025, 24975, 24987.5]);
    expect(result.summaries[0].medianDrawdown).toBe(result.sessions[0].drawdown);
  });

  it.each(['direct', 'spread'] as const)('resizes %s bets after losses for every fraction', mode => {
    const result = compare({ ...one, rounds: 30, mode }, () => Array(30).fill(hand(-1)));
    for (const path of result.sessions) {
      const key = path.strategy;
      let bankroll = one.bankroll;
      for (let round = 0; round < 30; round++) {
        const input = {
          bankroll, effectiveCount: 4, edgeModel: HI_LO.edgeModel, minBet: 25, maxBet: 5000,
          kellyFraction: key === 'flat' ? 0 : fractions[key],
        };
        const stake = key === 'flat' ? 25 : mode === 'direct'
          ? getKellyBet({ ...input, spots: 1 }).betPerSpot
          : getSpreadBet({ ...input, betThresholds: HI_LO.betThresholds, entryCount: 2, maxSpots: 1 }).betPerSpot;
        bankroll -= stake;
      }
      expect(path.balance).toBe(bankroll);
    }
    expect(result.sessions[4].balance).toBeLessThan(result.sessions[1].balance);
  });

  it('freezes balances below the minimum, even if later bets would win', () => {
    const result = compare({ ...one, bankroll: 25, rounds: 3 }, () => [hand(-0.5), hand(1), hand(1)]);
    for (const path of result.sessions) {
      expect(path).toMatchObject({ stop: 'minimum', stopRound: 1, bets: 1, balance: 12.5, drawdown: 0.5 });
    }
    expect(result.curve[3].full).toBe(12.5);
    expect(result.summaries[0].stops).toBe(1);
    expect(result.summaries[0].interval[1]).toBe(1);
  });

  it('does not borrow or use a winning outcome to finance extra exposure', () => {
    const result = compare({ ...one, bankroll: 25 }, () => [hand(2, 2)]);
    expect(result.sessions[0]).toMatchObject({ stop: 'exposure', stopRound: 1, bets: 0, balance: 25 });
    const exact = compare({ ...one, bankroll: 50 }, () => [hand(2, 2)]);
    expect(exact.sessions[0]).toMatchObject({ stop: null, bets: 1, balance: 100 });
  });

  it('counts observed rounds without spending and keeps stopped sessions in the denominator', () => {
    const watch = { ...hand(0, 0), played: false };
    const result = compare({ ...one, bankroll: 25, sessions: 2, rounds: 2 },
      seed => [watch, hand(seed === one.seed ? -1 : 1)]);
    expect(result.summaries[0]).toMatchObject({
      medianEnd: 25, medianDrawdown: 0.5, profitable: 1, meanBets: 1, stops: 1,
    });
    expect(result.curve[1].flat).toBe(25);
    expect(result.summaries[0].interval[0]).toBeCloseTo(0.09453, 4);
  });

  it('exports one replayable CSV row per strategy and seed, including both endpoints of the chart', () => {
    const settings = { ...defaults, sessions: 3, rounds: 143 };
    const progress: number[] = [];
    const result = compare(settings, referenceRounds, value => progress.push(value));
    expect(compare(settings, referenceRounds)).toEqual(result);
    expect(progress).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
    expect(result.curve).toHaveLength(121);
    for (const row of result.summaries) {
      expect(result.curve[0][row.strategy]).toBe(settings.bankroll);
      expect(result.curve[120][row.strategy]).toBe(row.medianEnd);
    }
    expect(result.curve[120].round).toBe(143);
    const lines = asCsv(result).trim().split('\r\n');
    expect(lines).toHaveLength(1 + strategies.length * 3);
    expect(lines[1]).toMatch(/^42,hi-lo,true,direct,143,flat,25000,/);
    expect(lines[15]).toMatch(/^44,hi-lo,true,direct,143,full,25000,/);
  });

  it('reports uncertainty even without observed ruin', () => {
    const result = compare({ ...one, sessions: 100 }, () => [hand(0)]);
    expect(result.summaries[0].interval[0]).toBe(0);
    expect(result.summaries[0].interval[1]).toBeCloseTo(0.03699, 4);
  });

  it('rejects invalid runs before touching the shoe', () => {
    for (const patch of [
      { seed: -1 }, { seed: 2 ** 32 }, { bankroll: 24 }, { bankroll: NaN }, { rounds: Infinity },
      { sessions: 1001 }, { rounds: 0 }, { sessions: 1.5 }, { rounds: 10001 }, { systemId: 'other' },
    ]) {
      expect(validSettings({ ...defaults, ...patch })).toBe(false);
    }
    expect(validSettings({ ...defaults, rounds: 10000 })).toBe(true);
    expect(() => compare({ ...one, seed: -1 }, referenceRounds)).toThrow(RangeError);
  });
});
