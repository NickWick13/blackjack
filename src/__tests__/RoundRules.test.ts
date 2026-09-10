/**
 * Round flow rules that were not enforced
 *
 * - The dealer never peeked for blackjack, so a player could double or split
 *   into a dealt blackjack and lose that extra money (a European no-hole-card
 *   rule the strategy tables here are not written for).
 * - SURRENDER jumped straight to the dealer, abandoning any remaining split
 *   hands - they were settled on whatever two cards they happened to hold.
 * - Split aces could be hit and resplit regardless of the rules.
 */

import { gameReducer, createInitialState } from '../context/gameReducer';
import { Card } from '../types/card.types';
import { GameState } from '../types/game.types';

const card = (rank: Card['rank'], suit: Card['suit'] = 'spades'): Card => ({ rank, suit });

const dealt = (playerCards: Card[], dealerCards: Card[], bet = 100): GameState => {
  let state = createInitialState();
  state = gameReducer(state, { type: 'PLACE_BET', amount: bet });
  return gameReducer(state, {
    type: 'DEAL_INITIAL_CARDS',
    playerCards: [playerCards], // one betting spot
    dealerCards,
  });
};

describe('Dealer peek', () => {
  it('ends the round immediately when a ten-up dealer has blackjack', () => {
    const state = dealt([card('10'), card('A', 'hearts')], [card('K'), card('A', 'clubs')]);
    // Player has blackjack too here, so use a non-blackjack player hand:
    const state2 = dealt([card('5'), card('6', 'hearts')], [card('K'), card('A', 'clubs')]);

    expect(state2.phase).toBe('dealer_turn');
    expect(state2.message).toBe('dealerBlackjack');
    expect(state.phase).toBe('dealer_turn');
  });

  it('lets the player act when the dealer has no blackjack', () => {
    const state = dealt([card('5'), card('6', 'hearts')], [card('K'), card('9', 'clubs')]);
    expect(state.phase).toBe('player_turn');
  });

  it('defers the peek until the insurance decision when an Ace is showing', () => {
    const state = dealt([card('5'), card('6', 'hearts')], [card('A'), card('K', 'clubs')]);

    // Insurance must still be offered before the round ends
    expect(state.phase).toBe('player_turn');

    const declined = gameReducer(state, { type: 'DECLINE_INSURANCE' });
    expect(declined.phase).toBe('dealer_turn');
  });

  it('never puts doubled money at risk against a dealt blackjack', () => {
    const state = dealt([card('6'), card('5', 'hearts')], [card('10'), card('A', 'clubs')]);
    // Player would have doubled 11 vs 10; the peek ends the round first
    expect(state.phase).toBe('dealer_turn');
    expect(state.hands[0].bet).toBe(100);
  });
});

describe('Surrender', () => {
  it('ends only the surrendered hand, not the rest of the split', () => {
    let state = dealt([card('8'), card('8', 'hearts')], [card('10'), card('9', 'clubs')]);
    state = gameReducer(state, {
      type: 'SPLIT_CARDS',
      newCards: [card('7', 'clubs'), card('3', 'diamonds')],
      cardsRemaining: 200,
      totalCards: 312,
    });
    expect(state.hands).toHaveLength(2);

    state = gameReducer(state, { type: 'SURRENDER' });

    expect(state.hands[0].status).toBe('surrender');
    expect(state.phase).toBe('player_turn');       // second hand still to play
    expect(state.activeHandIndex).toBe(1);
    expect(state.hands[1].status).toBe('active');
  });

  it('moves to the dealer when the only hand surrenders', () => {
    let state = dealt([card('10'), card('6', 'hearts')], [card('10'), card('9', 'clubs')]);
    state = gameReducer(state, { type: 'SURRENDER' });

    expect(state.phase).toBe('dealer_turn');
    expect(state.hands[0].status).toBe('surrender');
  });
});

describe('Split aces', () => {
  const splitAces = (canHitSplitAces: boolean) => {
    let state = dealt([card('A'), card('A', 'hearts')], [card('6'), card('9', 'clubs')]);
    state = gameReducer(state, {
      type: 'SET_RULES',
      rules: { ...state.rules, canHitSplitAces },
    });
    return gameReducer(state, {
      type: 'SPLIT_CARDS',
      newCards: [card('5', 'clubs'), card('7', 'diamonds')],
      cardsRemaining: 200,
      totalCards: 312,
    });
  };

  it('gives one card each and stands when hitting split aces is not allowed', () => {
    const state = splitAces(false);

    expect(state.hands.map(h => h.status)).toEqual(['stand', 'stand']);
    expect(state.phase).toBe('dealer_turn');
  });

  it('leaves the hands playable when the rules allow hitting split aces', () => {
    const state = splitAces(true);

    expect(state.hands.map(h => h.status)).toEqual(['active', 'active']);
    expect(state.phase).toBe('player_turn');
  });
});

describe('Hand advancement', () => {
  it('busting one split hand moves to the next, not past it', () => {
    let state = dealt([card('8'), card('8', 'hearts')], [card('10'), card('9', 'clubs')]);
    state = gameReducer(state, {
      type: 'SPLIT_CARDS',
      newCards: [card('9', 'clubs'), card('3', 'diamonds')],
      cardsRemaining: 200,
      totalCards: 312,
    });

    // First hand is 8,9 = 17 - hit it into a bust
    state = gameReducer(state, {
      type: 'HIT_CARD', card: card('K', 'hearts'), cardsRemaining: 199, totalCards: 312,
    });

    expect(state.hands[0].status).toBe('bust');
    expect(state.activeHandIndex).toBe(1);
    expect(state.phase).toBe('player_turn');
  });
});
