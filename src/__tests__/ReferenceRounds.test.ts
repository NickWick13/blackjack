import { ALL_COUNTING_SYSTEMS } from '../constants/countingSystems';
import { Shoe } from '../lib/deck/Shoe';
import { referenceRounds } from '../lib/simulation/headless';
import type { Rank } from '../types/card.types';

describe('paired reference rounds', () => {
  afterEach(() => jest.restoreAllMocks());

  it('keeps the seeded shuffle private, including when two runs are interleaved', () => {
    const crypto = globalThis.crypto;
    const random = jest.spyOn(crypto, 'getRandomValues');
    const run = (seed: number) => referenceRounds(seed, 100, 'hi-lo', false);
    const a = run(1);
    const b = run(2);
    const first = Array.from({ length: 100 }, () => [a.next().value, b.next().value]);
    expect(first.map(pair => pair[0])).toEqual([...run(1)]);
    expect(first.map(pair => pair[1])).toEqual([...run(2)]);
    expect([...run(1)]).not.toEqual([...run(2)]);
    expect(globalThis.crypto).toBe(crypto);
    expect(random).not.toHaveBeenCalled();
  });

  it('uses the pre-deal entry threshold and carries no wagers through watched rounds', () => {
    const rounds = [...referenceRounds(42, 250, 'hi-lo', true)];
    expect(rounds[0]).toEqual({ count: 0, played: false, net: 0, exposure: 0 });
    expect(rounds.some(r => r.played)).toBe(true);
    expect(rounds.every(r => r.played === (r.count >= 2))).toBe(true);
    expect(rounds.every(r => r.played ? r.exposure >= 1 : r.exposure === 0 && r.net === 0)).toBe(true);
    expect([...referenceRounds(42, 250, 'hi-lo', false)].every(r => r.played)).toBe(true);
  });

  it('supports all paired strategies, including running-count systems', () => {
    for (const system of ALL_COUNTING_SYSTEMS) {
      const rounds = [...referenceRounds(42, 100, system.id, true)];
      expect(rounds.every(r => r.played === (r.count >= system.betThresholds[1]))).toBe(true);
    }
    expect(() => [...referenceRounds(42, 1, 'unknown', true)]).toThrow('Unknown counting system');
  });

  it('accounts for split aces, doubles, insurance and blackjack in opening bet units', () => {
    // Deal order: player, two computer seats, dealer. Two passes, then draws.
    const double: Rank[] = ['6', '4', '4', '7', '5', '5', '5', '10', '8', '9', '9'];
    const cards: Rank[] = [
      'A', '10', '10', '10', 'A', '9', '9', '9', '10', '9', // 21 and 20 vs 19
      'A', '10', '10', '10', '10', '9', '9', '9', // blackjack vs 19
      ...Array(7).fill(double).flat(), // +5 to running count each time
      '10', '10', '10', 'A', '9', '9', '9', '10', // insure vs blackjack
    ];
    const deal = Shoe.prototype.deal;
    jest.spyOn(Shoe.prototype, 'deal').mockImplementation(function (this: Shoe) {
      const card = deal.call(this);
      const rank = cards.shift();
      if (!rank) throw new Error('Drew an extra card');
      return { ...card, rank };
    });
    const rounds = [...referenceRounds(0, 10, 'hi-lo', false)];
    expect(cards).toHaveLength(0);
    expect(rounds[0]).toMatchObject({ net: 2, exposure: 2 });
    expect(rounds[1]).toMatchObject({ net: 1.5, exposure: 1 });
    expect(rounds[2]).toMatchObject({ net: 2, exposure: 2 });
    expect(rounds[9]).toMatchObject({ net: 0, exposure: 1.5 });
  });
});
