/**
 * Reading the remaining shoe
 *
 * The AI leaves a table when the shoe can no longer reach a count worth betting
 * into. That verdict has to be a hard ceiling, not a guess: the true count is a
 * martingale, so "it will probably not improve" is never a reason to leave - only
 * "it cannot improve enough" is.
 */

import {
  getRemainingRankCounts,
  getCardsBeforeCut,
  getMaxAchievableTrueCount,
  isShoeDead,
} from '../lib/ai/ShoeAnalysis';
import { HI_LO, KO, ALL_COUNTING_SYSTEMS } from '../constants/countingSystems';
import { Card, Rank, RANKS } from '../types/card.types';

const card = (rank: Rank): Card => ({ rank, suit: 'spades' });

/** Build a list of seen cards from a rank -> count map */
const seen = (counts: Partial<Record<Rank, number>>): Card[] => {
  const cards: Card[] = [];
  for (const [rank, n] of Object.entries(counts)) {
    for (let i = 0; i < (n ?? 0); i++) cards.push(card(rank as Rank));
  }
  return cards;
};

describe('Remaining shoe', () => {
  it('counts what is left of each rank', () => {
    const remaining = getRemainingRankCounts(seen({ A: 5, K: 2 }), 6);

    expect(remaining.A).toBe(24 - 5);
    expect(remaining.K).toBe(24 - 2);
    expect(remaining['7']).toBe(24);
  });

  it('knows how many cards are left before the cut card', () => {
    // 6 decks, 75% penetration -> 234 cards are dealt before the shuffle
    expect(getCardsBeforeCut(0, 312, 0.75)).toBe(234);
    expect(getCardsBeforeCut(200, 312, 0.75)).toBe(34);
    expect(getCardsBeforeCut(300, 312, 0.75)).toBe(0);
  });
});

describe('Maximum achievable true count', () => {
  it('is wide open at the top of a fresh shoe', () => {
    expect(getMaxAchievableTrueCount([], 6, 0.75, HI_LO)).toBeGreaterThan(10);
  });

  it('is unreachable once the cut card is here', () => {
    // Everything up to the cut card has been dealt: no more rounds
    const dealt = seen({ '7': 24, '8': 24, '9': 24 }).concat(
      Array.from({ length: 234 - 72 }, () => card('9'))
    );
    const max = getMaxAchievableTrueCount(dealt.slice(0, 234), 6, 0.75, HI_LO);
    const now = 0; // only neutral cards were dealt, so the count has not moved

    expect(max).toBeCloseTo(now, 5);
  });

  it('calls a deeply negative shoe dead near the cut card', () => {
    // 230 of 312 cards gone with the count at -30: only four cards can still be
    // dealt before the shuffle, nowhere near enough to climb back to +1
    const dealt = seen({
      '2': 24, '3': 24, '4': 24, '5': 13,            // 85 low cards
      '10': 24, J: 24, Q: 24, K: 24, A: 19,          // 115 high cards
      '7': 24, '8': 6,                               // 30 neutral
    });
    expect(dealt).toHaveLength(230);

    const runningCount = 85 - 115;
    expect(runningCount).toBe(-30);
    expect(getCardsBeforeCut(230, 312, 0.75)).toBe(4);

    expect(getMaxAchievableTrueCount(dealt, 6, 0.75, HI_LO)).toBeLessThan(0);
    expect(isShoeDead(dealt, 6, 0.75, HI_LO, 1)).toBe(true);
  });

  it('leaves the same count alone when there is still shoe to play', () => {
    // The identical -30 count with half the shoe left can still recover: the
    // unseen cards are low-card rich, which is exactly what lifts the count
    const dealt = seen({
      '2': 12, '3': 12, '4': 11,                     // 35 low cards
      '10': 24, J: 24, Q: 17,                        // 65 high cards
      '7': 20,                                       // 20 neutral
    });
    expect(dealt).toHaveLength(120);

    expect(isShoeDead(dealt, 6, 0.75, HI_LO, 1)).toBe(false);
  });

  it('still sees a good shoe when low cards remain', () => {
    const dealt = seen({ '10': 24, J: 24, Q: 12 });
    expect(isShoeDead(dealt, 6, 0.75, HI_LO, 1)).toBe(false);
  });

  it('never calls a fresh shoe dead, for any system or deck count', () => {
    // A false positive here would make the AI change tables forever without
    // ever playing a hand
    for (const system of ALL_COUNTING_SYSTEMS) {
      for (const decks of [1, 2, 6, 8]) {
        for (const penetration of [0.5, 0.75, 0.9]) {
          // Both the old entry point and the measured one the AI actually uses
          for (const entry of [system.betThresholds[0], system.betThresholds[1]]) {
            expect(isShoeDead([], decks, penetration, system, entry)).toBe(false);
          }
        }
      }
    }
  });

  it('uses the running count directly for unbalanced systems', () => {
    // KO starts at -20 in a six-deck shoe and every low card lifts it by one
    const max = getMaxAchievableTrueCount([], 6, 0.75, KO);
    // 144 cards tagged +1 (2-7), all of them dealable before the cut
    expect(max).toBe(-20 + 144);
  });

  it('reports the whole shoe consumed as no future at all', () => {
    const everything: Card[] = [];
    for (const rank of RANKS) for (let i = 0; i < 24; i++) everything.push(card(rank));
    expect(getMaxAchievableTrueCount(everything, 6, 0.75, HI_LO)).toBe(-Infinity);
  });
});
