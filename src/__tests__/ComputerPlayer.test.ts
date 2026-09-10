/**
 * Computer-controlled seats
 *
 * They play basic strategy and hold no chips. What matters for the rest of the
 * game is that they consume the right cards from the shoe and report every card
 * they drew, so the running count stays correct.
 */

import { playComputerTurn, createComputerHand } from '../lib/ai/ComputerPlayer';
import { BasicStrategy } from '../lib/strategy/BasicStrategy';
import { Card } from '../types/card.types';
import { GameRules } from '../types/game.types';
import { HandEvaluator } from '../lib/hand/HandEvaluator';

const card = (rank: Card['rank'], suit: Card['suit'] = 'spades'): Card => ({ rank, suit });

const rules: GameRules = {
  deckCount: 6, penetration: 0.75, dealerHitsSoft17: false, blackjackPayout: 1.5,
  doubleAfterSplit: true, lateSurrender: true, maxSplits: 3, canResplitAces: false,
  canHitSplitAces: false, insuranceAllowed: true, midShoeEntry: true, doubleOn: 'any',
};

const strategy = new BasicStrategy(rules);

/** Deals the given cards in order, then keeps dealing 5s */
const deckOf = (...cards: Card[]) => {
  let i = 0;
  return () => cards[i++] ?? card('5', 'clubs');
};

const play = (
  initial: Card[],
  dealerUp: Card,
  draw: () => Card,
  overrides: Partial<GameRules> = {}
) =>
  playComputerTurn(
    [createComputerHand(initial)],
    dealerUp,
    { ...rules, ...overrides },
    overrides.dealerHitsSoft17 !== undefined || overrides.doubleAfterSplit !== undefined
      ? new BasicStrategy({ ...rules, ...overrides })
      : strategy,
    draw
  );

describe('Computer player', () => {
  it('stands on a stiff hand against a weak up card', () => {
    const result = play([card('10'), card('6')], card('6', 'hearts'), deckOf());

    expect(result.hands).toHaveLength(1);
    expect(result.hands[0].status).toBe('stand');
    expect(result.drawnCards).toHaveLength(0);
  });

  it('surrenders 16 vs 10 when the table allows it', () => {
    const result = play([card('10'), card('6')], card('10', 'hearts'), deckOf(card('2'), card('3')));

    expect(result.hands[0].status).toBe('surrender');
    expect(result.drawnCards).toHaveLength(0);
  });

  it('hits 16 vs 10 when surrender is not allowed', () => {
    const result = play(
      [card('10'), card('6')],
      card('10', 'hearts'),
      deckOf(card('K', 'clubs')),
      { lateSurrender: false }
    );

    expect(result.hands[0].status).toBe('bust');
    expect(result.drawnCards).toHaveLength(1);
  });

  it('takes exactly one card when basic strategy doubles', () => {
    const result = play([card('6'), card('5')], card('6', 'hearts'), deckOf(card('4'), card('4')));

    expect(result.hands[0].cards).toHaveLength(3);
    expect(result.hands[0].status).toBe('stand');
    expect(result.drawnCards).toHaveLength(1);
  });

  it('splits pairs and plays both hands', () => {
    const result = play(
      [card('8'), card('8', 'hearts')],
      card('6', 'hearts'),
      deckOf(card('2'), card('3'), card('10', 'clubs'), card('9', 'diamonds'))
    );

    expect(result.hands).toHaveLength(2);
    for (const hand of result.hands) {
      expect(hand.status).not.toBe('active');
      expect(hand.value).toBe(HandEvaluator.calculateValue(hand.cards));
    }
  });

  it('gives split aces one card each when the rules say so', () => {
    const result = play(
      [card('A'), card('A', 'hearts')],
      card('6', 'hearts'),
      deckOf(card('5'), card('6', 'clubs'))
    );

    expect(result.hands).toHaveLength(2);
    expect(result.hands.map(h => h.cards.length)).toEqual([2, 2]);
    expect(result.hands.map(h => h.status)).toEqual(['stand', 'stand']);
    expect(result.drawnCards).toHaveLength(2);
  });

  it('does not treat 21 after a split as a blackjack', () => {
    const result = play(
      [card('A'), card('A', 'hearts')],
      card('6', 'hearts'),
      deckOf(card('K'), card('Q', 'clubs')),
      { canHitSplitAces: true }
    );

    expect(result.hands.map(h => h.value)).toEqual([21, 21]);
    expect(result.hands.every(h => h.status !== 'blackjack')).toBe(true);
  });

  it('stands pat on a dealt blackjack', () => {
    const result = play([card('A'), card('K')], card('6', 'hearts'), deckOf());

    expect(result.hands[0].status).toBe('blackjack');
    expect(result.drawnCards).toHaveLength(0);
  });

  it('reports every card it drew exactly once', () => {
    for (let trial = 0; trial < 200; trial++) {
      const ranks: Card['rank'][] = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
      const random = () => card(ranks[Math.floor(Math.random() * ranks.length)]);
      const initial = [random(), random()];
      const drawn: Card[] = [];

      const result = playComputerTurn(
        [createComputerHand(initial)],
        random(),
        rules,
        strategy,
        () => { const c = random(); drawn.push(c); return c; }
      );

      // Cards on the table = the two dealt + everything drawn
      const onTable = result.hands.reduce((n, h) => n + h.cards.length, 0);
      expect(onTable).toBe(initial.length + drawn.length);
      expect(result.drawnCards).toEqual(drawn);
      expect(result.hands.every(h => h.status !== 'active')).toBe(true);
    }
  });
});
