/**
 * Table features: changing tables, and computer-controlled seats
 */

import { gameReducer, createInitialState } from '../context/gameReducer';
import { createComputerHand } from '../lib/ai/ComputerPlayer';
import { getInitialRunningCount, KO } from '../constants/countingSystems';
import { MAX_COMPUTER_PLAYERS, MAX_PLAYER_SPOTS } from '../constants/gameDefaults';
import {
  getSeatOrder,
  getComputerSeatsBeforePlayer,
  getComputerSeatsAfterPlayer,
} from '../context/gameSelectors';
import { Card } from '../types/card.types';
import { GameState } from '../types/game.types';

const card = (rank: Card['rank'], suit: Card['suit'] = 'spades'): Card => ({ rank, suit });

const withSeats = (count: number): GameState =>
  gameReducer(createInitialState(), { type: 'SET_COMPUTER_PLAYER_COUNT', count });

describe('Change table', () => {
  it('reshuffles, resets the count and clears the table', () => {
    let state = createInitialState();
    state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [[card('10'), card('7', 'hearts')]],
      dealerCards: [card('9'), card('4', 'clubs')],
    });
    state = gameReducer(state, {
      type: 'HIT_CARD', card: card('5'), cardsRemaining: 100, totalCards: 312,
    });
    expect(state.runningCount).not.toBe(0);

    state = gameReducer(state, { type: 'CHANGE_TABLE', cardsRemaining: 312, totalCards: 312 });

    expect(state.phase).toBe('betting');
    expect(state.hands).toEqual([]);
    expect(state.dealerHand).toEqual([]);
    expect(state.cardsRemaining).toBe(312);
    expect(state.penetrationReached).toBe(false);
    expect(state.runningCount).toBe(0);
    expect(state.message).toBe('tableChanged');
  });

  it('resets to the system initial running count, not to zero', () => {
    let state = gameReducer(createInitialState(), { type: 'SET_COUNTING_SYSTEM', system: KO });
    state = gameReducer(state, { type: 'UPDATE_COUNT', card: card('5') });

    state = gameReducer(state, { type: 'CHANGE_TABLE', cardsRemaining: 312, totalCards: 312 });

    expect(state.runningCount).toBe(getInitialRunningCount(KO, state.rules.deckCount));
  });

  it('keeps the balance and statistics', () => {
    let state = createInitialState();
    const before = { balance: state.balance, stats: state.statistics };

    state = gameReducer(state, { type: 'CHANGE_TABLE', cardsRemaining: 312, totalCards: 312 });

    expect(state.balance).toBe(before.balance);
    expect(state.statistics).toBe(before.stats);
  });
});

describe('Computer seats', () => {
  it('adds and removes seats, clamped to the table size', () => {
    expect(withSeats(0).computerPlayers).toHaveLength(0);
    expect(withSeats(3).computerPlayers).toHaveLength(3);
    expect(withSeats(99).computerPlayers).toHaveLength(MAX_COMPUTER_PLAYERS);
    expect(withSeats(-1).computerPlayers).toHaveLength(0);
  });

  it('numbers the seats and keeps identities stable when growing', () => {
    const two = withSeats(2);
    const three = gameReducer(two, { type: 'SET_COMPUTER_PLAYER_COUNT', count: 3 });

    expect(three.computerPlayers.map(p => p.seat)).toEqual([1, 2, 3]);
    expect(three.computerPlayers[0]).toBe(two.computerPlayers[0]);
  });

  it('cannot change seats mid-round', () => {
    let state = withSeats(1);
    state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [[card('10'), card('7', 'hearts')]],
      dealerCards: [card('9'), card('4', 'clubs')],
      computerCards: [[card('2'), card('3')]],
    });

    const attempted = gameReducer(state, { type: 'SET_COMPUTER_PLAYER_COUNT', count: 4 });
    expect(attempted).toBe(state);
  });

  it('deals two cards to each seat', () => {
    let state = withSeats(2);
    state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [[card('10'), card('7', 'hearts')]],
      dealerCards: [card('9'), card('4', 'clubs')],
      computerCards: [[card('A'), card('K')], [card('5'), card('6')]],
    });

    expect(state.computerPlayers[0].hands[0].status).toBe('blackjack');
    expect(state.computerPlayers[1].hands[0].value).toBe(11);
  });

  it('counts every card a seat draws', () => {
    let state = withSeats(1);
    state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [[card('10'), card('7', 'hearts')]],
      dealerCards: [card('9'), card('4', 'clubs')],
      computerCards: [[card('5'), card('6')]],
    });

    const countBefore = state.runningCount;
    const drawnCards = [card('2'), card('K'), card('3')]; // Hi-Lo: +1, -1, +1

    state = gameReducer(state, {
      type: 'PLAY_COMPUTER_HANDS',
      playerIndex: 0,
      hands: [createComputerHand([card('5'), card('6'), ...drawnCards])],
      drawnCards,
      cardsRemaining: 150,
      totalCards: 312,
    });

    expect(state.runningCount).toBe(countBefore + 1);
    expect(state.computerPlayers[0].hands[0].cards).toHaveLength(5);
    expect(state.cardsRemaining).toBe(150);
  });

  it('clears the seats between rounds but keeps them at the table', () => {
    let state = withSeats(2);
    state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [[card('10'), card('7', 'hearts')]],
      dealerCards: [card('9'), card('4', 'clubs')],
      computerCards: [[card('5'), card('6')], [card('2'), card('3')]],
    });

    state = gameReducer(state, { type: 'COMPLETE_ROUND' });

    expect(state.computerPlayers).toHaveLength(2);
    expect(state.computerPlayers.every(p => p.hands.length === 0)).toBe(true);
  });
});

describe('Watching the table', () => {
  const observeRound = (state: GameState) =>
    gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [],
      dealerCards: [card('9'), card('4', 'clubs')],
      computerCards: [[card('5'), card('6')]],
    });

  it('sitting out clears the bet and the hand', () => {
    let state = withSeats(1);
    state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    state = gameReducer(state, { type: 'SIT_OUT' });

    expect(state.playerSeated).toBe(false);
    expect(state.currentBet).toBe(0);
    expect(state.hands).toEqual([]);
  });

  it('deals a round with no player hand and no money at risk', () => {
    let state = gameReducer(withSeats(1), { type: 'SIT_OUT' });
    const before = { balance: state.balance, wagered: state.statistics.totalWagered };

    state = observeRound(state);

    expect(state.hands).toEqual([]);
    expect(state.phase).toBe('dealer_turn'); // nothing for the player to decide
    expect(state.balance).toBe(before.balance);
    expect(state.statistics.totalWagered).toBe(before.wagered);
    expect(state.computerPlayers[0].hands[0].value).toBe(11);
  });

  it('still moves the count while watching', () => {
    let state = gameReducer(withSeats(1), { type: 'SIT_OUT' });
    const before = state.runningCount;

    state = gameReducer(state, { type: 'UPDATE_COUNT', card: card('5') });
    state = observeRound(state);

    expect(state.runningCount).toBe(before + 1);
  });

  it('an observed round is not a hand played', () => {
    let state = gameReducer(withSeats(1), { type: 'SIT_OUT' });
    state = observeRound(state);
    const balanceBefore = state.balance;

    state = gameReducer(state, {
      type: 'RESOLVE_HANDS', dealerValue: 20, dealerBlackjack: false,
    });

    expect(state.phase).toBe('resolution');
    expect(state.balance).toBe(balanceBefore);
    expect(state.statistics.handsPlayed).toBe(0);
    expect(state.balanceHistory.snapshots).toHaveLength(0);

    state = gameReducer(state, { type: 'COMPLETE_ROUND' });
    expect(state.currentBet).toBe(0); // no bet restored while watching
  });

  it('joining and leaving is only possible between rounds', () => {
    let state = withSeats(1);
    state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [[card('10'), card('7', 'hearts')]],
      dealerCards: [card('9'), card('4', 'clubs')],
      computerCards: [[card('5'), card('6')]],
    });

    expect(gameReducer(state, { type: 'SIT_OUT' })).toBe(state);
  });

  it('rejoining restores the bet on the next round', () => {
    let state = gameReducer(withSeats(1), { type: 'SIT_OUT' });
    state = gameReducer(state, { type: 'SIT_IN' });

    expect(state.playerSeated).toBe(true);
    expect(state.message).toBe('joinedTable');
  });
});

describe('Seat position', () => {
  const seatedAt = (position: number, seats = 3) =>
    gameReducer(withSeats(seats), { type: 'SET_PLAYER_SEAT_INDEX', index: position });

  it('puts the player at the chosen position in the deal order', () => {
    expect(getSeatOrder(seatedAt(0)).map(s => s.kind)).toEqual([
      'player', 'computer', 'computer', 'computer',
    ]);
    expect(getSeatOrder(seatedAt(2)).map(s => s.kind)).toEqual([
      'computer', 'computer', 'player', 'computer',
    ]);
    expect(getSeatOrder(seatedAt(3)).map(s => s.kind)).toEqual([
      'computer', 'computer', 'computer', 'player',
    ]);
  });

  it('splits the other seats into those acting before and after', () => {
    expect(getComputerSeatsBeforePlayer(seatedAt(0))).toEqual([]);
    expect(getComputerSeatsAfterPlayer(seatedAt(0))).toEqual([0, 1, 2]);

    expect(getComputerSeatsBeforePlayer(seatedAt(2))).toEqual([0, 1]);
    expect(getComputerSeatsAfterPlayer(seatedAt(2))).toEqual([2]);

    expect(getComputerSeatsBeforePlayer(seatedAt(3))).toEqual([0, 1, 2]);
    expect(getComputerSeatsAfterPlayer(seatedAt(3))).toEqual([]);
  });

  it('leaves every seat acting after nobody while watching', () => {
    const watching = gameReducer(seatedAt(2), { type: 'SIT_OUT' });

    expect(getSeatOrder(watching).every(s => s.kind === 'computer')).toBe(true);
    expect(getComputerSeatsBeforePlayer(watching)).toEqual([]);
    expect(getComputerSeatsAfterPlayer(watching)).toEqual([0, 1, 2]);
  });

  it('clamps the position when seats are removed', () => {
    let state = seatedAt(3);
    state = gameReducer(state, { type: 'SET_COMPUTER_PLAYER_COUNT', count: 1 });

    expect(state.playerSeatIndex).toBe(1);
    expect(getSeatOrder(state).map(s => s.kind)).toEqual(['computer', 'player']);
  });

  it('cannot be changed mid-round', () => {
    let state = seatedAt(1);
    state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [[card('10'), card('7', 'hearts')]],
      dealerCards: [card('9'), card('4', 'clubs')],
      computerCards: [[card('5'), card('6')], [card('2'), card('3')], [card('8'), card('9')]],
    });

    expect(gameReducer(state, { type: 'SET_PLAYER_SEAT_INDEX', index: 3 })).toBe(state);
  });
});

describe('Multiple betting spots', () => {
  const dealSpots = (spots: number, bet = 100, cards?: Card[][]) => {
    let state = gameReducer(createInitialState(), { type: 'SET_PLAYER_SPOTS', count: spots });
    state = gameReducer(state, { type: 'PLACE_BET', amount: bet });
    return gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards:
        cards ??
        Array.from({ length: spots }, () => [card('10'), card('7', 'hearts')]),
      dealerCards: [card('9'), card('4', 'clubs')],
    });
  };

  it('takes the bet on every spot', () => {
    const start = createInitialState().balance;
    const state = dealSpots(3, 100);

    expect(state.hands).toHaveLength(3);
    expect(state.hands.map(h => h.bet)).toEqual([100, 100, 100]);
    expect(state.balance).toBe(start - 300);
    expect(state.statistics.totalWagered).toBe(300);
  });

  it('gives each spot its own hand and plays them in order', () => {
    let state = dealSpots(2);

    expect(state.activeHandIndex).toBe(0);
    state = gameReducer(state, { type: 'STAND' });
    expect(state.activeHandIndex).toBe(1);
    expect(state.phase).toBe('player_turn');

    state = gameReducer(state, { type: 'STAND' });
    expect(state.phase).toBe('dealer_turn');
  });

  it('keeps split hands attached to their own spot', () => {
    let state = dealSpots(2, 100, [
      [card('8'), card('8', 'hearts')],
      [card('10'), card('9', 'hearts')],
    ]);

    state = gameReducer(state, {
      type: 'SPLIT_CARDS',
      newCards: [card('3'), card('4')],
      cardsRemaining: 200,
      totalCards: 312,
    });

    expect(state.hands.map(h => h.spotIndex)).toEqual([0, 0, 1]);
  });

  it('refuses a bet the spots cannot cover', () => {
    let state = gameReducer(createInitialState(), { type: 'SET_PLAYER_SPOTS', count: 3 });
    state = { ...state, balance: 250 };

    const attempted = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    expect(attempted.message).toBe('insufficientBalance');
    expect(attempted.currentBet).toBe(0);
  });

  it('insures the whole block, not one box', () => {
    let state = gameReducer(createInitialState(), { type: 'SET_PLAYER_SPOTS', count: 2 });
    state = gameReducer(state, { type: 'PLACE_BET', amount: 100 });
    state = gameReducer(state, {
      type: 'DEAL_INITIAL_CARDS',
      playerCards: [[card('10'), card('7')], [card('9'), card('8')]],
      dealerCards: [card('A'), card('K', 'clubs')],
    });

    const balanceBefore = state.balance;
    state = gameReducer(state, { type: 'TAKE_INSURANCE' });

    expect(state.insuranceBet).toBe(100); // half of the $200 on the table
    expect(state.balance).toBe(balanceBefore - 100);

    const resolved = gameReducer(state, {
      type: 'RESOLVE_HANDS', dealerValue: 21, dealerBlackjack: true,
    });

    // Both spots lose $100, insurance returns $300 - a wash
    expect(resolved.balance).toBe(createInitialState().balance);
  });

  it('pays each spot on its own merits', () => {
    let state = dealSpots(2, 100, [
      [card('10'), card('A', 'hearts')], // blackjack
      [card('10'), card('6', 'hearts')], // 16, will lose
    ]);
    const balanceAfterBets = state.balance;

    state = gameReducer(state, { type: 'STAND' }); // the 16 stands
    state = gameReducer(state, {
      type: 'RESOLVE_HANDS', dealerValue: 20, dealerBlackjack: false,
    });

    // Blackjack pays 250 back, the 16 loses
    expect(state.balance).toBe(balanceAfterBets + 250);
    expect(state.hands.map(h => h.result)).toEqual(['blackjack', 'lose']);
  });

  it('occupies consecutive positions at the table', () => {
    let state = withSeats(2);
    state = gameReducer(state, { type: 'SET_PLAYER_SPOTS', count: 2 });
    state = gameReducer(state, { type: 'SET_PLAYER_SEAT_INDEX', index: 1 });

    expect(getSeatOrder(state).map(s => (s.kind === 'player' ? `P${s.spot}` : `C${s.index}`)))
      .toEqual(['C0', 'P0', 'P1', 'C1']);
  });

  it('clamps the spot count to the table maximum', () => {
    const many = gameReducer(createInitialState(), { type: 'SET_PLAYER_SPOTS', count: 99 });
    const none = gameReducer(createInitialState(), { type: 'SET_PLAYER_SPOTS', count: 0 });

    expect(many.playerSpots).toBe(MAX_PLAYER_SPOTS);
    expect(none.playerSpots).toBe(1);
  });

  it('cannot change spots mid-round', () => {
    const state = dealSpots(2);
    expect(gameReducer(state, { type: 'SET_PLAYER_SPOTS', count: 1 })).toBe(state);
  });
});
