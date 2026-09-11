import { Card } from './card.types';
import { HandResult, SessionStats, CompletedHand } from './stats.types';

export type GamePhase = 'betting' | 'dealing' | 'player_turn' | 'dealer_turn' | 'resolution' | 'game_over';

export type HandStatus = 'active' | 'stand' | 'bust' | 'blackjack' | 'surrender';

export interface GameRules {
  // Deck configuration
  deckCount: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  penetration: number; // 0.5 to 0.9 (percentage)

  // Dealer rules
  dealerHitsSoft17: boolean; // H17 vs S17

  // Payout
  blackjackPayout: 1.5 | 1.2; // 3:2 or 6:5

  // Player options
  doubleAfterSplit: boolean; // DAS
  lateSurrender: boolean;
  maxSplits: number; // 0-3 (how many times can split)
  canResplitAces: boolean;
  canHitSplitAces: boolean;

  // Insurance
  insuranceAllowed: boolean;

  /**
   * Whether a player may join a shoe that has already been dealt into.
   * Casinos that say "no mid-shoe entry" kill back-counting: you either play
   * the shoe from the top or wait for the shuffle.
   */
  midShoeEntry: boolean;

  // Optional: Double restrictions
  doubleOn: 'any' | '9-11' | '10-11';
}

export interface PlayerHand {
  id: string;
  /** Which of the player's betting spots this hand belongs to (0-based) */
  spotIndex: number;
  cards: Card[];
  value: number;
  bet: number;
  status: HandStatus;
  doubled: boolean;
  split: boolean;
  splitCount: number; // Track split depth
  result?: HandResult;
  payout?: number;
}

/**
 * One hand belonging to a computer-controlled seat.
 *
 * Computer players have no chips: they exist to consume cards from the shoe the
 * way real players at the table would, which is what makes the count - and the
 * cards the human receives - realistic. They never bet, win or lose money.
 */
export interface ComputerHand {
  cards: Card[];
  value: number;
  status: HandStatus;
}

/**
 * A computer-controlled seat that plays basic strategy only (no counting,
 * no index plays, no money).
 */
export interface ComputerPlayer {
  id: string;
  /** 1-based seat number, for display */
  seat: number;
  /** Usually one hand; more after a split */
  hands: ComputerHand[];
}

export interface CountingSystem {
  /**
   * Unique identifier for this counting system
   * Examples: "hi-lo", "ko", "omega-ii", "zen"
   */
  id: string;

  /**
   * Display name
   * Examples: "Hi-Lo", "KO", "Omega II", "Zen Count"
   */
  name: string;

  /**
   * Card rank to count value mapping
   * Examples: { '2': 1, '3': 1, ..., 'K': -1, 'A': -1 }
   */
  values: Record<string, number>;

  /**
   * Whether this is a balanced counting system
   * - true: Requires true count conversion (Hi-Lo, Omega II, Zen)
   * - false: Uses running count directly (KO)
   */
  isBalanced: boolean;

  /**
   * Betting correlation (0-1)
   * Higher is better for bet sizing decisions
   */
  bettingCorrelation: number;

  /**
   * Playing efficiency (0-1)
   * Higher is better for playing strategy decisions
   */
  playingEfficiency: number;

  /**
   * ID of the strategy set this system is paired with
   * Examples: "illustrious18", "ko_preferred", "omega_matrix", "zen_indices"
   *
   * IMPORTANT: This creates a hard lock between counting system and strategy.
   * Hi-Lo must use Illustrious 18, KO must use KO Preferred, etc.
   */
  strategySetId: string;

  /**
   * Insurance decision threshold
   * Take insurance when effective count >= this value
   * - For balanced systems: True Count threshold
   * - For unbalanced systems: Running Count threshold
   *
   * Typical values:
   * - Hi-Lo: TC +3
   * - KO: RC +3
   * - Omega II: TC +6 (approximately 2x Hi-Lo)
   * - Zen Count: TC +3
   */
  insuranceIndex: number;

  /**
   * Sum of all tags in a single deck.
   *
   * 0 for a balanced system. Unbalanced systems (KO: +4 per deck) use this to
   * derive their Initial Running Count: IRC = -tagSum * (decks - 1), which puts
   * the system's pivot at a running count of 0 regardless of deck count.
   */
  tagSumPerDeck: number;

  /**
   * Published Initial Running Count per deck count, when the system specifies
   * its own table rather than following `-tagSumPerDeck x (decks - 1)`.
   * REKO does this: its IRC is -1 / -5 / -20 / -27 for 1 / 2 / 6 / 8 decks.
   */
  initialRunningCounts?: Record<number, number>;

  /**
   * Measured advantage as a straight line in this system's own count:
   * `advantage = intercept + slope x count`.
   *
   * Fitted over the range the player actually bets into (count >= the second
   * bet threshold), because that is the only place the number is used - a fit
   * over the whole range extrapolates badly and made KO over-bet by 26%.
   * Measured on the default rules (6 decks, S17, DAS, late surrender, 3:2).
   */
  edgeModel: { intercept: number; slope: number };

  /**
   * Bet ramp thresholds: the effective count at which the AI moves to
   * 2 / 4 / 8 / 12 units. These are system-specific - a level-2 count runs on
   * roughly twice the scale of Hi-Lo, and KO ramps on a pivot-anchored running
   * count, so Hi-Lo's 1/2/3/4 cannot be reused across systems.
   */
  betThresholds: number[];
}

/**
 * Balance snapshot - single balance record point
 */
export interface BalanceSnapshot {
  balance: number;        // Balance at this point
  timestamp: number;      // Unix timestamp (milliseconds)
  handNumber: number;     // Which hand number
}

/**
 * Balance history - keeps up to 1000 snapshots
 */
export interface BalanceHistory {
  snapshots: BalanceSnapshot[];
  maxSize: number;  // 1000
}

export interface GameState {
  // Game phase
  phase: GamePhase;

  // Configuration
  rules: GameRules;

  // Deck/Shoe state
  cardsRemaining: number;
  totalCards: number;
  penetrationReached: boolean;

  // Player state
  balance: number;
  currentBet: number;
  lastBet: number; // Remember previous round bet amount
  hands: PlayerHand[];
  activeHandIndex: number;
  insuranceBet: number;

  // Other seats at the table (basic strategy only, no chips)
  computerPlayers: ComputerPlayer[];

  /**
   * Whether the player is in the game or standing behind the table watching.
   * Sitting out still deals rounds to the other seats, so the count keeps
   * moving - that is the whole point of back-counting a shoe before joining.
   */
  playerSeated: boolean;

  /**
   * How many consecutive betting spots the player is covering.
   * Each spot gets its own hand and its own bet of `currentBet`.
   */
  playerSpots: number;

  /**
   * Where the player's spots start among the other seats, 0 = first base.
   * Seats before this position act first and their cards are on the table
   * before the player has to decide; seats after act later.
   */
  playerSeatIndex: number;

  /**
   * Pace of the table in milliseconds. Drives the dealer's card delay, the
   * other seats' turns and the AI player's polling interval alike.
   */
  gameSpeed: number;

  // Dealer state
  dealerHand: Card[];
  dealerValue: number;
  dealerHoleCardHidden: boolean;

  // Statistics
  statistics: SessionStats;

  // Balance history tracking
  balanceHistory: BalanceHistory;

  // Card counting
  runningCount: number;
  countingSystem: CountingSystem;

  // UI state
  showStrategyHint: boolean;
  showCountDisplay: boolean;
  showStatsPanel: boolean;
  message: string; // Display messages to user

  // History for replay
  handHistory: CompletedHand[];
}

export type StrategyAction = 'H' | 'S' | 'D' | 'SP' | 'SU' | 'DS' | 'DH';
// H=Hit, S=Stand, D=Double, SP=Split, SU=Surrender, DS=Double or Stand, DH=Double or Hit
