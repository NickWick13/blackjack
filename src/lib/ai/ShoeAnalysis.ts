import { Card, Rank, RANKS } from '../../types/card.types';
import { CountingSystem } from '../../types/game.types';
import { getInitialRunningCount } from '../../constants/countingSystems';

/**
 * Reading what is left in the shoe.
 *
 * A counter who has watched every card knows exactly which cards remain - that
 * is just perfect card tracking, not peeking at the deck. These helpers work
 * from the cards that have been turned face up, so they are only meaningful
 * between rounds, when the previous hole card has already been exposed.
 */

/** How many of each rank are still unseen */
export function getRemainingRankCounts(
  seenCards: Card[],
  deckCount: number
): Record<Rank, number> {
  const remaining = {} as Record<Rank, number>;
  for (const rank of RANKS) remaining[rank] = deckCount * 4;
  for (const card of seenCards) remaining[card.rank] -= 1;
  return remaining;
}

/**
 * How many cards can still be dealt before the cut card forces a shuffle.
 * The shoe is reshuffled once the dealt fraction reaches the penetration.
 */
export function getCardsBeforeCut(
  seenCount: number,
  totalCards: number,
  penetration: number
): number {
  return Math.max(0, Math.floor(totalCards * penetration) - seenCount);
}

/**
 * The highest true count this shoe could still reach before the shuffle, even
 * if every remaining card fell in the most favourable order possible.
 *
 * This is a hard ceiling, not a forecast: it takes the actual unseen
 * composition and deals the highest-tag cards first. If that ceiling is below
 * the count the player would need to bet, the shoe is dead - no amount of
 * waiting can make it worth playing, so the table is worth leaving.
 *
 * @param seenCards - Every card turned face up since the shuffle
 * @param deckCount - Decks in the shoe
 * @param penetration - Fraction of the shoe dealt before the shuffle
 * @param system - Active counting system
 * @returns Best reachable effective count (true count, or running count for
 *          unbalanced systems). -Infinity when no cards can be dealt at all.
 */
export function getMaxAchievableTrueCount(
  seenCards: Card[],
  deckCount: number,
  penetration: number,
  system: CountingSystem
): number {
  const totalCards = deckCount * 52;
  const cardsRemaining = totalCards - seenCards.length;
  if (cardsRemaining <= 0) return -Infinity;

  const runningCount = seenCards.reduce(
    (count, card) => count + (system.values[card.rank] || 0),
    getInitialRunningCount(system, deckCount)
  );

  const effective = (count: number, cardsLeft: number) =>
    system.isBalanced ? count / (cardsLeft / 52) : count;

  const playable = Math.min(
    getCardsBeforeCut(seenCards.length, totalCards, penetration),
    cardsRemaining - 1 // at least one card has to stay in the shoe
  );

  // The best-case order: highest tags first
  const remaining = getRemainingRankCounts(seenCards, deckCount);
  const tags: number[] = [];
  for (const rank of RANKS) {
    for (let i = 0; i < remaining[rank]; i++) tags.push(system.values[rank] || 0);
  }
  tags.sort((a, b) => b - a);

  let best = effective(runningCount, cardsRemaining);
  let gain = 0;
  for (let dealt = 1; dealt <= playable; dealt++) {
    gain += tags[dealt - 1] ?? 0;
    best = Math.max(best, effective(runningCount + gain, cardsRemaining - dealt));
  }

  return best;
}

/**
 * True when the shoe can no longer reach the count the player needs.
 *
 * @param seenCards - Cards turned face up since the shuffle
 * @param deckCount - Decks in the shoe
 * @param penetration - Penetration before the shuffle
 * @param system - Active counting system
 * @param entryCount - Count at which the player would want to be betting
 */
export function isShoeDead(
  seenCards: Card[],
  deckCount: number,
  penetration: number,
  system: CountingSystem,
  entryCount: number
): boolean {
  return getMaxAchievableTrueCount(seenCards, deckCount, penetration, system) < entryCount;
}
