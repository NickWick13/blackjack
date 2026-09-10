/**
 * Insurance ordering
 *
 * Insurance is settled before anything else happens at the table. Getting this
 * order wrong deadlocked the AI: the seats sitting before the player wait for
 * the insurance decision, and the AI was waiting for those seats before making
 * it, so neither side ever moved.
 */

import { gameReducer, createInitialState } from '../context/gameReducer';
import {
  isInsuranceDecisionPending,
  getComputerSeatsBeforePlayer,
  hasPendingSeats,
} from '../context/gameSelectors';
import { Card } from '../types/card.types';
import { GameState } from '../types/game.types';

const card = (rank: Card['rank'], suit: Card['suit'] = 'spades'): Card => ({ rank, suit });

/** Two computer seats, the player sitting behind both of them */
const dealtBehindTwoSeats = (holeCard: Card): GameState => {
  let state = createInitialState();
  state = gameReducer(state, { type: 'SET_COMPUTER_PLAYER_COUNT', count: 2 });
  state = gameReducer(state, { type: 'SET_PLAYER_SEAT_INDEX', index: 2 });
  state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
  return gameReducer(state, {
    type: 'DEAL_INITIAL_CARDS',
    playerCards: [[card('10'), card('7', 'hearts')]],
    dealerCards: [card('A'), holeCard],
    computerCards: [[card('5'), card('6')], [card('9'), card('4')]],
  });
};

describe('Insurance with seats acting before the player', () => {
  it('is pending while those seats have not played', () => {
    const state = dealtBehindTwoSeats(card('9', 'clubs'));

    expect(isInsuranceDecisionPending(state)).toBe(true);
    // Both seats are still waiting - this is the state the AI used to hang in
    expect(hasPendingSeats(state.computerPlayers, getComputerSeatsBeforePlayer(state))).toBe(true);
    expect(getComputerSeatsBeforePlayer(state)).toEqual([0, 1]);
  });

  it('clears once the decision is made, letting those seats play', () => {
    let state = dealtBehindTwoSeats(card('9', 'clubs'));
    state = gameReducer(state, { type: 'DECLINE_INSURANCE' });

    expect(isInsuranceDecisionPending(state)).toBe(false);
    expect(state.phase).toBe('player_turn');
    expect(hasPendingSeats(state.computerPlayers, getComputerSeatsBeforePlayer(state))).toBe(true);
  });

  it('ends the round on the peek without those seats ever playing', () => {
    let state = dealtBehindTwoSeats(card('K', 'clubs'));
    state = gameReducer(state, { type: 'DECLINE_INSURANCE' });

    expect(state.phase).toBe('dealer_turn');
    expect(state.message).toBe('dealerBlackjack');
  });

  it('pays the insurance when the peek finds a blackjack', () => {
    let state = dealtBehindTwoSeats(card('K', 'clubs'));
    const before = state.balance;
    state = gameReducer(state, { type: 'TAKE_INSURANCE' });

    expect(state.insuranceBet).toBe(50);
    expect(state.phase).toBe('dealer_turn');

    const resolved = gameReducer(state, {
      type: 'RESOLVE_HANDS', dealerValue: 21, dealerBlackjack: true,
    });
    // Lost $100 on the hand, insurance returned $150
    expect(resolved.balance).toBe(before + 100);
  });
});
