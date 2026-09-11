/**
 * Selector functions for derived state
 * These compute values on-demand instead of storing in state
 */

import { ComputerPlayer, GameState } from '../types/game.types';
import { StrategySet } from '../types/strategy.types';
import { SYSTEM_STRATEGY_MAP } from '../constants/systemStrategyPairs';

/**
 * Calculate true count from running count and cards remaining
 *
 * True count = Running count / Decks remaining
 * Used for bet sizing and strategy deviations in card counting
 *
 * @param runningCount - Current running count from card counting system
 * @param cardsRemaining - Number of cards left in shoe
 * @returns True count rounded to 1 decimal place, or 0 if no decks remain
 */
export function getTrueCount(runningCount: number, cardsRemaining: number): number {
  const decksRemaining = cardsRemaining / 52;

  if (decksRemaining <= 0) {
    return 0;
  }

  return Math.round((runningCount / decksRemaining) * 10) / 10;
}

/**
 * Get the active strategy set for the current counting system
 *
 * Returns the strategy set that is paired with the active counting system.
 * The pairing is hard-locked:
 * - Hi-Lo → Illustrious 18
 * - KO → KO Preferred
 * - Omega II → Omega II Matrix
 * - Zen Count → Zen Indices
 *
 * @param state - Current game state
 * @returns The paired strategy set
 * @throws Error if no strategy set found for the system (should never happen with valid state)
 */
export function getActiveStrategySet(state: GameState): StrategySet {
  const strategySet = SYSTEM_STRATEGY_MAP[state.countingSystem.id];
  if (!strategySet) {
    throw new Error(`No strategy set found for counting system: ${state.countingSystem.id}`);
  }
  return strategySet;
}

/**
 * Get effective count for strategy decisions
 *
 * Returns:
 * - True Count for balanced systems (Hi-Lo, Omega II, Zen Count)
 * - Running Count for unbalanced systems (KO)
 *
 * This is the count value that should be used for:
 * - Strategy deviation decisions (index plays)
 * - Insurance decisions
 * - Bet sizing (though bet sizing typically uses TC for all systems)
 *
 * @param state - Current game state
 * @returns Effective count (TC or RC depending on system type)
 */
export function getEffectiveCount(state: GameState): number {
  if (state.countingSystem.isBalanced) {
    // Balanced systems: Convert RC to TC
    return getTrueCount(state.runningCount, state.cardsRemaining);
  }

  // Unbalanced systems (KO): Use RC directly
  return state.runningCount;
}

/**
 * One position at the table, in the order the dealer deals and players act.
 */
export type TableSeat =
  | { kind: 'player'; spot: number }
  | { kind: 'computer'; index: number };

/**
 * Every position at the table in deal order.
 *
 * The player is inserted at `playerSeatIndex`; when sitting out they are simply
 * absent and the other seats close ranks.
 */
export function getSeatOrder(state: GameState): TableSeat[] {
  const seats: TableSeat[] = state.computerPlayers.map((_, index) => ({
    kind: 'computer' as const,
    index,
  }));

  if (state.playerSeated) {
    // The player's spots are consecutive boxes, so they go in as one block
    const spots: TableSeat[] = Array.from({ length: state.playerSpots }, (_, spot) => ({
      kind: 'player' as const,
      spot,
    }));
    seats.splice(clampSeatIndex(state.playerSeatIndex, state.computerPlayers.length), 0, ...spots);
  }

  return seats;
}

/** Keep a seat position inside the table */
export function clampSeatIndex(index: number, computerPlayerCount: number): number {
  return Math.max(0, Math.min(index, computerPlayerCount));
}

/**
 * Computer seats that act before the player.
 * Their cards are face up before the player has to decide - sitting at third
 * base means seeing more of the round than sitting at first base.
 */
export function getComputerSeatsBeforePlayer(state: GameState): number[] {
  if (!state.playerSeated) return [];
  const position = clampSeatIndex(state.playerSeatIndex, state.computerPlayers.length);
  return state.computerPlayers.map((_, index) => index).slice(0, position);
}

/** Computer seats that act after the player (all of them while sitting out) */
export function getComputerSeatsAfterPlayer(state: GameState): number[] {
  if (!state.playerSeated) return state.computerPlayers.map((_, index) => index);
  const position = clampSeatIndex(state.playerSeatIndex, state.computerPlayers.length);
  return state.computerPlayers.map((_, index) => index).slice(position);
}

/** True while any of the given seats still has a hand waiting to be played */
export function hasPendingSeats(players: ComputerPlayer[], seatIndexes: number[]): boolean {
  return seatIndexes.some(index =>
    players[index]?.hands.some(hand => hand.status === 'active')
  );
}

/**
 * True while the insurance decision is still open.
 *
 * Insurance is offered to the player before anyone acts, so the seats sitting
 * before the player wait for it too.
 */
export function isInsuranceDecisionPending(state: GameState): boolean {
  return (
    state.phase === 'player_turn' &&
    state.playerSeated &&
    state.dealerHand[0]?.rank === 'A' &&
    state.rules.insuranceAllowed &&
    state.insuranceBet === 0 &&
    // Before any action on any spot: every hand is still two cards, untouched
    state.hands.length > 0 &&
    state.hands.every(hand => hand.cards.length === 2 && !hand.split) &&
    state.hands.some(hand => hand.status !== 'blackjack')
  );
}

/** Total staked across the player's spots this round (before doubling) */
export function getTotalBet(state: GameState): number {
  if (state.hands.length > 0) {
    return state.hands
      .filter(hand => !hand.split)
      .reduce((sum, hand) => sum + (hand.doubled ? hand.bet / 2 : hand.bet), 0);
  }
  return state.currentBet * state.playerSpots;
}

/**
 * Whether the player may take a seat right now.
 *
 * With `midShoeEntry` off, a shoe that has already been dealt into is closed:
 * wait for the shuffle or change tables.
 */
export function canJoinTable(state: GameState): boolean {
  if (state.playerSeated) return false;
  if (state.phase !== 'betting' && state.phase !== 'resolution') return false;
  return state.rules.midShoeEntry || state.cardsRemaining >= state.totalCards;
}

/**
 * Whether the player may step away from the table and watch.
 *
 * Only where mid-shoe entry is allowed: at a table that bars it there is no
 * way back in until the shuffle, so standing behind the table to count is not
 * an option - the player is either in the game or at another table.
 */
export function canLeaveTable(state: GameState): boolean {
  if (!state.playerSeated) return false;
  if (state.phase !== 'betting' && state.phase !== 'resolution') return false;
  return state.rules.midShoeEntry;
}
