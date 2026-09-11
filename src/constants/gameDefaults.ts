import { GameRules } from '../types/game.types';

// Re-export counting systems from the new centralized location
export { HI_LO, KO, OMEGA_II, ZEN_COUNT, CAC2, ALL_COUNTING_SYSTEMS } from './countingSystems';

// Default Vegas Strip rules
export const VEGAS_STRIP_RULES: GameRules = {
  deckCount: 6,
  penetration: 0.75,
  dealerHitsSoft17: false, // S17
  blackjackPayout: 1.5, // 3:2
  doubleAfterSplit: true,
  lateSurrender: true,
  maxSplits: 3,
  canResplitAces: false,
  canHitSplitAces: false,
  insuranceAllowed: true,
  midShoeEntry: true,
  doubleOn: 'any',
};

// Single deck rules (often less favorable)
export const SINGLE_DECK_RULES: GameRules = {
  deckCount: 1,
  penetration: 0.60,
  dealerHitsSoft17: true, // H17
  blackjackPayout: 1.2, // 6:5
  doubleAfterSplit: false,
  lateSurrender: false,
  maxSplits: 1,
  canResplitAces: false,
  canHitSplitAces: false,
  insuranceAllowed: true,
  midShoeEntry: false, // tighter game: no jumping in mid-shoe
  doubleOn: '10-11',
};

// Atlantic City rules
export const ATLANTIC_CITY_RULES: GameRules = {
  deckCount: 8,
  penetration: 0.70,
  dealerHitsSoft17: false, // S17
  blackjackPayout: 1.5, // 3:2
  doubleAfterSplit: true,
  lateSurrender: true,
  maxSplits: 3,
  canResplitAces: false,
  canHitSplitAces: false,
  insuranceAllowed: true,
  midShoeEntry: true,
  doubleOn: 'any',
};

export const DEFAULT_STARTING_BALANCE = 25000;

/**
 * Pace of the table in milliseconds: how long the dealer and the other seats
 * wait between cards, and how often the AI player acts. One value drives all
 * of them so the whole round speeds up or slows down together.
 */
export const DEFAULT_GAME_SPEED = 500;

/**
 * Most computer-controlled seats that can share the table.
 * More seats burn through the shoe faster, which is the point: the count moves
 * quicker and fewer rounds fit before the shuffle, exactly as at a full table.
 */
export const MAX_COMPUTER_PLAYERS = 5;

/**
 * Most betting spots one player can cover at once.
 * Casinos let a player buy several consecutive boxes; for a counter it means
 * more money on the table when the count is good, and a faster shoe.
 */
export const MAX_PLAYER_SPOTS = 3;
export const DEFAULT_MIN_BET = 25;
export const DEFAULT_MAX_BET = 5000;
