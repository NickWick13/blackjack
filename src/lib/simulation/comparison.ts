import { getCountingSystemById } from '../../constants/countingSystems';
import { DEFAULT_MAX_BET, DEFAULT_MIN_BET, DEFAULT_STARTING_BALANCE } from '../../constants/gameDefaults';
import { getKellyBet, getSpreadBet } from '../ai/BankrollManager';
import type { ReferenceRound } from './headless';

export const strategies = ['flat', 'quarter', 'half', 'threeQuarter', 'full'] as const;
export type Strategy = typeof strategies[number];
export const fractions = { quarter: 0.25, half: 0.5, threeQuarter: 0.75, full: 1 };

export interface Settings {
  seed: number;
  bankroll: number;
  sessions: number;
  rounds: number;
  systemId: string;
  backCount: boolean;
  mode: 'direct' | 'spread';
}

export const defaults: Settings = {
  seed: 42, bankroll: DEFAULT_STARTING_BALANCE, sessions: 100, rounds: 1000,
  systemId: 'hi-lo', backCount: true, mode: 'direct',
};

export const MAX_ROUNDS = 1_000_000;
export const MAX_SESSIONS = 1000;
export const MAX_SEED = 0xffffffff;
export const MAX_BALANCE = 10_000_000;

export function validSettings(s: Settings): boolean {
  const within = (value: number, min: number, max: number) =>
    Number.isInteger(value) && value >= min && value <= max;
  return within(s.sessions, 1, MAX_SESSIONS) && within(s.rounds, 1, MAX_ROUNDS) &&
    s.sessions * s.rounds <= MAX_ROUNDS && within(s.seed, 0, MAX_SEED) &&
    within(s.bankroll, DEFAULT_MIN_BET, MAX_BALANCE) && !!getCountingSystemById(s.systemId) &&
    typeof s.backCount === 'boolean' && (s.mode === 'direct' || s.mode === 'spread');
}

export interface Session {
  seed: number;
  strategy: Strategy;
  balance: number;
  peak: number;
  drawdown: number;
  bets: number;
  wagered: number;
  stop: 'minimum' | 'exposure' | null;
  stopRound: number | null;
}

export interface Summary {
  strategy: Strategy;
  medianEnd: number;
  medianDrawdown: number;
  profitable: number;
  stops: number;
  interval: [number, number];
  meanBets: number;
}

export interface Comparison {
  settings: Settings;
  summaries: Summary[];
  curve: Array<{ round: number } & Record<Strategy, number>>;
  sessions: Session[];
}

export type WorkerMessage =
  | { type: 'progress'; percent: number }
  | { type: 'complete'; result: Comparison }
  | { type: 'error' };

function median(values: number[]) {
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

// One Bernoulli trial per session, not per hand. Avoid zero-width intervals
// for a short run with no stops (or all stops).
function wilson(stops: number, n: number): [number, number] {
  const z = 1.959963984540054;
  const p = stops / n;
  const center = p + z * z / (2 * n);
  const radius = z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n);
  const scale = 1 + z * z / n;
  return [stops === 0 ? 0 : (center - radius) / scale, stops === n ? 1 : (center + radius) / scale];
}

function settle(path: Session, hand: ReferenceRound, bet: number, round: number) {
  // A different play when short of cash would invalidate the shared deal.
  // Stop before an unaffordable round, without using its return or borrowing.
  if (bet * hand.exposure > path.balance) {
    path.stop = 'exposure';
    path.stopRound = round;
    return;
  }
  path.bets++;
  path.wagered += bet * hand.exposure;
  path.balance += bet * hand.net;
  path.peak = Math.max(path.peak, path.balance);
  path.drawdown = Math.max(path.drawdown, 1 - path.balance / path.peak);
  if (path.balance < DEFAULT_MIN_BET) {
    path.stop = 'minimum';
    path.stopRound = round;
  }
}

type Deal = (seed: number, rounds: number, systemId: string, backCount: boolean) => Iterable<ReferenceRound>;

// Generate each round once. Only the stake changes between the five ledgers.
// At most 121 snapshots per path, even for one million rounds.
export function compare(settings: Settings, deal: Deal, progress?: (percent: number) => void): Comparison {
  if (!validSettings(settings)) throw new RangeError('Invalid simulation settings');
  const { sessions, rounds, systemId, bankroll, mode, backCount } = settings;
  const { betThresholds, edgeModel } = getCountingSystemById(systemId)!;
  const samples = Math.min(120, rounds);
  const checkpoints = Array.from({ length: samples + 1 }, (_, i) => Math.round(i * rounds / samples));
  const history = checkpoints.map(() => strategies.map(() => [] as number[]));
  const results: Session[] = [];
  let lastPercent = 0;
  for (let i = 0; i < sessions; i++) {
    const seed = (settings.seed + i) >>> 0;
    const paths = strategies.map((strategy): Session => ({
      strategy, seed, balance: bankroll, peak: bankroll, drawdown: 0,
      bets: 0, wagered: 0, stop: null, stopRound: null,
    }));
    let round = 0;
    let sample = 0;
    const record = () => {
      paths.forEach((path, j) => history[sample][j].push(path.balance));
      sample++;
    };
    record();

    for (const hand of deal(seed, rounds, systemId, backCount)) {
      round++;
      if (hand.played) {
        for (const path of paths) {
          if (path.stop) continue;
          let stake = DEFAULT_MIN_BET;
          if (path.strategy !== 'flat') {
            const input = {
              bankroll: path.balance, effectiveCount: hand.count, edgeModel,
              minBet: DEFAULT_MIN_BET, maxBet: DEFAULT_MAX_BET,
              kellyFraction: fractions[path.strategy],
            };
            stake = mode === 'direct'
              ? getKellyBet({ ...input, spots: 1 }).betPerSpot
              : getSpreadBet({ ...input, betThresholds, entryCount: betThresholds[1], maxSpots: 1 }).betPerSpot;
          }
          settle(path, hand, stake, round);
        }
      }
      if (round === checkpoints[sample]) record();
      const percent = Math.floor(100 * (i * rounds + round) / (sessions * rounds));
      if (percent > lastPercent) {
        lastPercent = percent;
        progress?.(percent);
      }
    }
    if (round !== rounds) throw new Error('Incomplete reference session');
    results.push(...paths);
  }

  const summaries = strategies.map(strategy => {
    const paths = results.filter(p => p.strategy === strategy);
    const stops = paths.filter(p => p.stop).length;
    return {
      strategy, stops, interval: wilson(stops, sessions),
      medianEnd: median(paths.map(p => p.balance)),
      medianDrawdown: median(paths.map(p => p.drawdown)),
      profitable: paths.filter(p => p.balance > bankroll).length,
      meanBets: paths.reduce((sum, p) => sum + p.bets, 0) / sessions,
    };
  });

  const curve = checkpoints.map((round, i) => {
    const balances = {} as Record<Strategy, number>;
    strategies.forEach((strategy, j) => { balances[strategy] = median(history[i][j]); });
    return { round, ...balances };
  });
  return { settings: { ...settings }, summaries, curve, sessions: results };
}

export function asCsv(result: Comparison): string {
  const { systemId, backCount, mode, bankroll, rounds } = result.settings;
  // Only validated numbers, enumerated keys and booleans. One common seed per
  // group makes it possible to do paired comparisons after export.
  const header = 'seed,system,back_count,mode,rounds,strategy,start_usd,end_usd,return_pct,max_drawdown_pct,bets,wagered_usd,stop_reason,stop_round';
  return [header, ...result.sessions.map(s => [
    s.seed, systemId, backCount, mode, rounds, s.strategy, bankroll, s.balance,
    ((s.balance / bankroll - 1) * 100).toFixed(6), (s.drawdown * 100).toFixed(6),
    s.bets, s.wagered, s.stop, s.stopRound,
  ].join(','))].join('\r\n') + '\r\n';
}
