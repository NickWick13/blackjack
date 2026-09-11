/**
 * Bankroll management.
 *
 * A flat bet unit is what makes a counter go broke: the bet never shrinks after
 * a loss, so a bad run at a big spread can take the whole bankroll. Betting a
 * *fraction of the current bankroll* fixes that - the stake follows the money.
 *
 * The constants below were measured from this engine (1.5M flat-bet rounds,
 * 6 decks S17 DAS LS, Hi-Lo with Illustrious 18), not taken from a book:
 *
 *   advantage = -0.373% + 0.506% x true count      (break-even at TC +0.74)
 *   variance  = 1.311 per unit staked, per round
 *   correlation between two of the player's own spots = 0.363
 *
 * The fit is taken over the unclamped range of true counts. An earlier version
 * of this measurement bucketed everything beyond +/-8 into the edge buckets,
 * which rotated the line and overstated the advantage by about a third.
 *
 * Kelly then says: stake the fraction of the bankroll that maximises long-run
 * growth, f* = advantage / variance. Full Kelly is far too wild in practice
 * (measured: a 49% chance of halving the bankroll inside 20,000 rounds), so the
 * default is half Kelly - the same growth as the old flat-unit spread with the
 * risk of ruin taken from 5.7% down to essentially zero.
 */

/**
 * Advantage gained per point of Hi-Lo true count.
 * Kept for reference and for the recommended-bankroll helper; the AI reads the
 * active system's own `edgeModel`, which is fitted over the counts it bets into.
 */
export const EDGE_PER_TRUE_COUNT = 0.006954;

/** Intercept of that same Hi-Lo line */
export const BASE_EDGE = -0.007587;

/** Variance of one round, per unit staked */
export const ROUND_VARIANCE = 1.311;

/** Correlation between two hands the player holds in the same round */
export const SPOT_CORRELATION = 0.363;

/** Half Kelly: the fraction most counters actually play */
export const DEFAULT_KELLY_FRACTION = 0.5;

export interface EdgeModel {
  intercept: number;
  slope: number;
}

export interface KellyBetInput {
  /** Money available right now - the bet is a fraction of this */
  bankroll: number;
  /** Effective count in the active system's own units */
  effectiveCount: number;
  /** The active system's measured advantage line, in its own count units */
  edgeModel: EdgeModel;
  /** How many spots the player is covering */
  spots: number;
  minBet: number;
  maxBet: number;
  /** Fraction of full Kelly to stake (0.5 = half Kelly) */
  kellyFraction?: number;
  /**
   * House edge of the rules in play, minus the house edge of the rules the
   * model was measured on, as a fraction. Shifts the whole advantage line so a
   * worse game (6:5, single deck) is not bet as if it were the default one.
   */
  ruleEdgeShift?: number;
}

export interface KellyBet {
  /** Stake for each spot */
  betPerSpot: number;
  /** Total money going on the table this round */
  totalStake: number;
  /** Estimated advantage at this count */
  edge: number;
  /** Total stake as a fraction of the bankroll */
  bankrollFraction: number;
  /** False when even one minimum bet is more than Kelly would allow */
  withinKelly: boolean;
}

/**
 * Player advantage at a given count, using that system's own measured line.
 *
 * Each system gets its own coefficients rather than a shared curve reached
 * through a scale conversion: the counts are not simple multiples of each
 * other, and mapping KO's running count that way over-bet it by 26%.
 */
export function estimateEdge(
  effectiveCount: number,
  edgeModel: EdgeModel,
  ruleEdgeShift = 0
): number {
  return edgeModel.intercept + edgeModel.slope * effectiveCount - ruleEdgeShift;
}

/**
 * Variance of a round in which the player holds `spots` hands, per unit staked
 * on each of them. Hands share a dealer and a shoe, so they move together.
 */
export function spotAdjustedVariance(spots: number): number {
  return ROUND_VARIANCE * (1 + (spots - 1) * SPOT_CORRELATION);
}

/**
 * Kelly stake for the current count, bankroll and number of spots.
 *
 * The stake is rounded to whole chips of `minBet` and clamped to the table
 * limits. `withinKelly` reports whether the table minimum forced a bet larger
 * than Kelly would choose - the situation in which a bankroll is genuinely too
 * small for the table.
 */
export function getKellyBet({
  bankroll,
  effectiveCount,
  edgeModel,
  spots,
  minBet,
  maxBet,
  kellyFraction = DEFAULT_KELLY_FRACTION,
  ruleEdgeShift = 0,
}: KellyBetInput): KellyBet {
  const edge = estimateEdge(effectiveCount, edgeModel, ruleEdgeShift);

  // No edge, no growth: Kelly stakes nothing, so the table minimum is already
  // more than it wants
  const fraction =
    edge > 0 ? (kellyFraction * edge) / spotAdjustedVariance(spots) : 0;

  const wanted = fraction * bankroll;
  const rounded = Math.round(wanted / minBet) * minBet;
  const betPerSpot = Math.max(minBet, Math.min(rounded, maxBet));

  return {
    betPerSpot,
    totalStake: betPerSpot * spots,
    edge,
    bankrollFraction: bankroll > 0 ? (betPerSpot * spots) / bankroll : 0,
    withinKelly: rounded >= minBet,
  };
}

/**
 * Smallest bankroll that can play a table without over-betting.
 *
 * Below this, the table minimum is bigger than the Kelly stake at the counts
 * being played, and every bet is an over-bet.
 *
 * @param minBet - Table minimum
 * @param entryHiLoCount - Lowest true count the player bets into
 * @param kellyFraction - Fraction of full Kelly in use
 */
export function getRecommendedBankroll(
  minBet: number,
  entryHiLoCount = 1,
  kellyFraction = DEFAULT_KELLY_FRACTION
): number {
  const edge = BASE_EDGE + EDGE_PER_TRUE_COUNT * entryHiLoCount;
  if (edge <= 0) return Infinity;
  const fraction = (kellyFraction * edge) / ROUND_VARIANCE;
  return Math.ceil(minBet / fraction);
}

/**
 * The classic 1-2-4-8-12 bet spread: how many units go down at each of a
 * system's four betting thresholds. Twelve units at the top is the accepted
 * ceiling for a six-deck game - a wider spread draws attention faster than it
 * earns.
 */
export const SPREAD_UNITS = [1, 2, 4, 8, 12] as const;
export const MAX_SPREAD_UNITS = 12;

export function spreadUnitsForCount(effectiveCount: number, betThresholds: number[]): number {
  let units: number = SPREAD_UNITS[0];
  betThresholds.forEach((threshold, i) => {
    if (effectiveCount >= threshold) units = SPREAD_UNITS[i + 1];
  });
  return units;
}

export interface SpreadBetInput {
  bankroll: number;
  effectiveCount: number;
  edgeModel: EdgeModel;
  betThresholds: number[];
  /** The lowest count the AI bets into */
  entryCount: number;
  /**
   * Where the spread is pinned to Kelly. 'entry': one box at the entry count
   * is the Kelly bet and everything above is the 1-12 ramp, so the top of the
   * ramp is well under Kelly. 'top': twelve units on every box is the Kelly
   * total at the top threshold, so the ramp below it sits under Kelly instead.
   */
  anchor?: 'entry' | 'top';
  maxSpots: number;
  minBet: number;
  maxBet: number;
  kellyFraction?: number;
  ruleEdgeShift?: number;
}

export interface SpreadBet {
  /** Boxes to cover */
  spots: number;
  /** Chips on each box */
  betPerSpot: number;
  totalStake: number;
  /** The one-unit bet this spread is built on */
  unit: number;
  /** Units the spread asked for at this count */
  units: number;
  /** Units actually staked, after the Kelly cap and chip rounding */
  unitsStaked: number;
  /** True when Kelly, not the spread, set the total */
  cappedByKelly: boolean;
  edge: number;
  bankrollFraction: number;
}

/**
 * Lay a bet out as a 1-12 spread, spots first.
 *
 * Kelly still decides how much money may be at risk; the spread decides how
 * it is shaped and how it is laid out on the table:
 *
 * 1. The **unit** is anchored at the count the AI enters on: the Kelly stake
 *    for one box there, divided by the units the spread asks for there. So
 *    the AI's smallest bet is exactly its Kelly bet, and the ramp above it is
 *    the spread's. The unit moves with the bankroll - it is not a fixed chip.
 * 2. The count asks for 1, 2, 4, 8 or 12 units (`SPREAD_UNITS`), capped at the
 *    Kelly total for that many boxes: the spread never puts more money down
 *    than Kelly allows, and Kelly's multi-spot total already discounts the
 *    correlation between the player's own hands.
 * 3. **Spots before chips**: the money is spread over as many boxes as can
 *    each carry at least one unit, up to `maxSpots`; only then do the chips
 *    per box go up. Two units are two boxes of one unit, not one box of two.
 *    Covering more boxes at the same total is the lower-variance layout, and
 *    it is what makes a wide spread look like a table of small bets.
 */
export function getSpreadBet({
  bankroll,
  effectiveCount,
  edgeModel,
  betThresholds,
  entryCount,
  anchor = 'entry',
  maxSpots,
  minBet,
  maxBet,
  kellyFraction = DEFAULT_KELLY_FRACTION,
  ruleEdgeShift = 0,
}: SpreadBetInput): SpreadBet {
  const kellyFor = (spots: number, count: number) =>
    getKellyBet({
      bankroll,
      effectiveCount: count,
      edgeModel,
      spots,
      minBet,
      maxBet,
      kellyFraction,
      ruleEdgeShift,
    });

  const unit =
    anchor === 'top'
      ? kellyFor(maxSpots, betThresholds[betThresholds.length - 1]).totalStake / MAX_SPREAD_UNITS
      : kellyFor(1, entryCount).betPerSpot / spreadUnitsForCount(entryCount, betThresholds);
  const units = spreadUnitsForCount(effectiveCount, betThresholds);
  const wanted = units * unit;

  // Most boxes first: the first layout where every box carries a whole unit
  for (let spots = Math.max(1, Math.min(maxSpots, units)); spots >= 1; spots--) {
    const kelly = kellyFor(spots, effectiveCount);
    const total = Math.min(wanted, kelly.totalStake);
    const perSpot = Math.max(minBet, Math.min(maxBet, Math.round(total / spots / minBet) * minBet));
    if (perSpot >= unit || spots === 1) {
      const totalStake = perSpot * spots;
      return {
        spots,
        betPerSpot: perSpot,
        totalStake,
        unit,
        units,
        unitsStaked: totalStake / unit,
        cappedByKelly: kelly.totalStake < wanted,
        edge: kelly.edge,
        bankrollFraction: bankroll > 0 ? totalStake / bankroll : 0,
      };
    }
  }

  /* istanbul ignore next - the loop always returns at spots === 1 */
  throw new Error('unreachable');
}
