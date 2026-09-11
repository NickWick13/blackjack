/**
 * Bankroll management
 *
 * The old scheme staked a fixed unit that never shrank after a loss. Measured
 * over 20,000 rounds from a $25,000 bankroll it went broke 5.7% of the time and
 * halved 25% of the time. Betting a fraction of the live bankroll instead takes
 * ruin to essentially zero at the same growth.
 */

import {
  getKellyBet,
  estimateEdge,
  spotAdjustedVariance,
  getRecommendedBankroll,
  ROUND_VARIANCE,
  SPOT_CORRELATION,
  DEFAULT_KELLY_FRACTION,
  getSpreadBet,
  spreadUnitsForCount,
} from '../lib/ai/BankrollManager';
import { HI_LO, ALL_COUNTING_SYSTEMS } from '../constants/countingSystems';

const bet = (over: Partial<Parameters<typeof getKellyBet>[0]> = {}) =>
  getKellyBet({
    bankroll: 25000,
    effectiveCount: 4,
    edgeModel: HI_LO.edgeModel,
    spots: 1,
    minBet: 25,
    maxBet: 5000,
    ...over,
  });

describe('Edge model', () => {
  it('rises with the count', () => {
    expect(estimateEdge(0, HI_LO.edgeModel)).toBeLessThan(0);
    expect(estimateEdge(2, HI_LO.edgeModel)).toBeGreaterThan(0);
    expect(estimateEdge(4, HI_LO.edgeModel)).toBeGreaterThan(estimateEdge(3, HI_LO.edgeModel));
  });

  it('gives every system its own line, not a shared one', () => {
    // A shared curve reached through a scale conversion over-bet KO by 26%
    const models = ALL_COUNTING_SYSTEMS.map(s => s.edgeModel);
    for (const m of models) {
      expect(m.slope).toBeGreaterThan(0);
      expect(Number.isFinite(m.intercept)).toBe(true);
    }
    expect(new Set(models.map(m => m.slope)).size).toBe(models.length);
  });

  it('agrees across systems at the count each one enters on', () => {
    // Every system sits in at betThresholds[1]; the advantage it sees there
    // should be in the same ballpark, since it is the same game underneath
    for (const system of ALL_COUNTING_SYSTEMS) {
      const edge = estimateEdge(system.betThresholds[1], system.edgeModel);
      expect(edge).toBeGreaterThan(0);
      expect(edge).toBeLessThan(0.02);
    }
  });

  it('shifts the whole line down for a worse game', () => {
    const vegas = estimateEdge(3, HI_LO.edgeModel, 0);
    const sixToFive = estimateEdge(3, HI_LO.edgeModel, 0.014); // 6:5 costs ~1.4%
    expect(sixToFive).toBeCloseTo(vegas - 0.014, 6);
  });
});

describe('Spot correlation', () => {
  it('grows the variance of extra spots by less than their count', () => {
    expect(spotAdjustedVariance(1)).toBeCloseTo(ROUND_VARIANCE, 6);
    expect(spotAdjustedVariance(2)).toBeCloseTo(ROUND_VARIANCE * (1 + SPOT_CORRELATION), 6);
    // Two spots are riskier than one but not twice as risky
    expect(spotAdjustedVariance(2)).toBeLessThan(ROUND_VARIANCE * 2);
  });

  it('shrinks the per-spot stake as spots are added', () => {
    const one = bet({ spots: 1 }).betPerSpot;
    const two = bet({ spots: 2 }).betPerSpot;
    const three = bet({ spots: 3 }).betPerSpot;

    expect(two).toBeLessThan(one);
    expect(three).toBeLessThan(two);
    // More money on the table overall, but well short of N times the single bet
    expect(bet({ spots: 2 }).totalStake).toBeGreaterThan(one);
    expect(bet({ spots: 3 }).totalStake).toBeLessThan(one * 3);
  });
});

describe('Kelly stake', () => {
  it('is a fraction of the bankroll, not a fixed unit', () => {
    const rich = bet({ bankroll: 100000 });
    const poor = bet({ bankroll: 10000 });

    expect(rich.betPerSpot).toBeGreaterThan(poor.betPerSpot);
    expect(rich.bankrollFraction).toBeCloseTo(poor.bankrollFraction, 2);
  });

  it('stakes half Kelly by default', () => {
    const half = bet();
    const full = bet({ kellyFraction: 1 });

    expect(DEFAULT_KELLY_FRACTION).toBe(0.5);
    expect(half.betPerSpot).toBeLessThan(full.betPerSpot);
    expect(half.betPerSpot / full.betPerSpot).toBeCloseTo(0.5, 1);
  });

  it('matches the Kelly formula at a known count', () => {
    // f = edge / variance, halved
    const result = bet({ bankroll: 100000, spots: 1 });
    const expected = (0.5 * estimateEdge(4, HI_LO.edgeModel)) / ROUND_VARIANCE * 100000;

    expect(result.betPerSpot).toBeCloseTo(Math.round(expected / 25) * 25, 6);
  });

  it('drops to the table minimum when there is no edge', () => {
    for (const count of [-5, 0]) {
      const result = bet({ effectiveCount: count });
      expect(result.betPerSpot).toBe(25);
      expect(result.edge).toBeLessThan(0);
      expect(result.withinKelly).toBe(false); // the minimum is already an over-bet
    }
  });

  it('never exceeds the table maximum', () => {
    expect(bet({ bankroll: 50000000, effectiveCount: 8 }).betPerSpot).toBe(5000);
  });

  it('keeps a small bankroll off a big table', () => {
    // $500 left on a $25 table at a good count: Kelly wants far less than $25
    const result = bet({ bankroll: 500, effectiveCount: 2 });
    expect(result.betPerSpot).toBe(25);
    expect(result.withinKelly).toBe(false);
  });
});

describe('Recommended bankroll', () => {
  it('is a few hundred minimum bets at the count the AI enters on', () => {
    // The AI sits in at true count +2, where half Kelly stakes 0.34% of the
    // bankroll - so a $25 table wants roughly $7.5k behind it
    const recommended = getRecommendedBankroll(25, 2, 0.5);
    expect(recommended / 25).toBeGreaterThan(200);
    expect(recommended / 25).toBeLessThan(500);
  });

  it('demands far more from someone who bets into marginal counts', () => {
    // At true count +1 the edge is a third of what it is at +2, so Kelly wants
    // a much smaller stake - which the table minimum can only honour with a
    // much bigger bankroll behind it
    expect(getRecommendedBankroll(25, 1, 0.5)).toBeGreaterThan(
      getRecommendedBankroll(25, 2, 0.5) * 2
    );
  });

  it('asks for less as the player bets more cautiously into higher counts', () => {
    expect(getRecommendedBankroll(25, 3, 0.5)).toBeLessThan(getRecommendedBankroll(25, 2, 0.5));
    expect(getRecommendedBankroll(25, 2, 1)).toBeLessThan(getRecommendedBankroll(25, 2, 0.5));
  });
});

describe('1-12 spread, spots first', () => {
  const spread = (over: Partial<Parameters<typeof getSpreadBet>[0]> = {}) =>
    getSpreadBet({
      bankroll: 25000,
      effectiveCount: 4,
      edgeModel: HI_LO.edgeModel,
      betThresholds: HI_LO.betThresholds,
      entryCount: HI_LO.betThresholds[1],
      maxSpots: 3,
      minBet: 25,
      maxBet: 5000,
      ...over,
    });

  it('asks for 1, 2, 4, 8 and 12 units at the four thresholds', () => {
    const [t2, t4, t8, t12] = HI_LO.betThresholds;
    expect(spreadUnitsForCount(t2 - 1, HI_LO.betThresholds)).toBe(1);
    expect(spreadUnitsForCount(t2, HI_LO.betThresholds)).toBe(2);
    expect(spreadUnitsForCount(t4, HI_LO.betThresholds)).toBe(4);
    expect(spreadUnitsForCount(t8, HI_LO.betThresholds)).toBe(8);
    expect(spreadUnitsForCount(t12, HI_LO.betThresholds)).toBe(12);
    expect(spreadUnitsForCount(t12 + 10, HI_LO.betThresholds)).toBe(12);
  });

  it('anchors the unit so the bet at the entry count is the Kelly bet, not a fixed chip', () => {
    const entry = HI_LO.betThresholds[1];
    const b = spread({ effectiveCount: entry });
    expect(b.unit * spreadUnitsForCount(entry, HI_LO.betThresholds)).toBeCloseTo(
      bet({ effectiveCount: entry }).betPerSpot
    );
    // chip rounding aside, the whole table carries what Kelly wanted on one box
    expect(Math.abs(b.totalStake - bet({ effectiveCount: entry }).betPerSpot)).toBeLessThanOrEqual(
      b.spots * 25
    );
    expect(spread({ bankroll: 100000 }).unit).toBeGreaterThan(spread({ bankroll: 25000 }).unit);
  });

  it('opens boxes before it stacks chips', () => {
    const [, t4, , t12] = HI_LO.betThresholds;
    // Four units at the entry count go on three boxes, not one box of four
    const four = spread({ effectiveCount: t4, bankroll: 1e7 });
    expect(four.spots).toBe(3);
    expect(four.betPerSpot).toBeLessThan(2 * four.unit);
    // Two units, with only two boxes allowed, are two boxes of one unit
    const two = spread({ effectiveCount: t4, bankroll: 1e7, maxSpots: 2 });
    expect(two.spots).toBe(2);
    // At the top of the spread every box is open and only then do the chips go up
    const twelve = spread({ effectiveCount: t12, bankroll: 1e7 });
    expect(twelve.spots).toBe(3);
    expect(twelve.betPerSpot).toBeGreaterThan(four.betPerSpot);
  });

  it('never stakes more than twelve units', () => {
    for (const count of [-2, 0, 2, 4, 6, 8, 12, 20]) {
      const b = spread({ effectiveCount: count, bankroll: 1e7 });
      expect(b.unitsStaked).toBeLessThanOrEqual(12 + 0.5); // chip rounding
      expect(b.totalStake).toBeLessThanOrEqual(12 * b.unit + b.spots * 25);
    }
  });

  it('never stakes more than Kelly allows for that many boxes', () => {
    for (const count of [1, 2, 3, 4, 5, 6]) {
      const b = spread({ effectiveCount: count });
      const kelly = bet({ effectiveCount: count, spots: b.spots });
      expect(b.totalStake).toBeLessThanOrEqual(kelly.totalStake + b.spots * 25);
    }
  });

  it('is one box at the table minimum when there is no edge', () => {
    const b = spread({ effectiveCount: -3 });
    expect(b.spots).toBe(1);
    expect(b.betPerSpot).toBe(25);
  });

  it('stays on one box when spreading is off', () => {
    const b = spread({ effectiveCount: 8, maxSpots: 1 });
    expect(b.spots).toBe(1);
    expect(b.betPerSpot).toBeGreaterThan(b.unit);
  });

  it('shrinks every box, not the box count, after a losing run', () => {
    const before = spread({ effectiveCount: 6, bankroll: 25000 });
    const after = spread({ effectiveCount: 6, bankroll: 12500 });
    expect(after.spots).toBe(before.spots);
    expect(after.betPerSpot).toBeLessThan(before.betPerSpot);
  });
});
