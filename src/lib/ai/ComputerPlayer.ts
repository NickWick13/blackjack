import { Card } from '../../types/card.types';
import { ComputerHand, GameRules, StrategyAction } from '../../types/game.types';
import { BasicStrategy } from '../strategy/BasicStrategy';
import { HandEvaluator } from '../hand/HandEvaluator';
import { isPair } from '../deck/Card';

/**
 * Computer-controlled seats at the table.
 *
 * These players exist so the shoe is consumed the way it would be at a real
 * table: more seats means more cards per round, a faster moving count and fewer
 * rounds before the shuffle. They play textbook basic strategy - no counting, no
 * index plays - and they have no chips, so "double down" simply means taking
 * exactly one more card and stopping.
 */

const MAX_ITERATIONS = 40;

export interface ComputerTurnResult {
  /** The seat's finished hands */
  hands: ComputerHand[];
  /** Every card drawn during the turn, in order, for the running count */
  drawnCards: Card[];
}

/** Build a fresh hand from a set of cards */
export function createComputerHand(cards: Card[]): ComputerHand {
  return {
    cards,
    value: HandEvaluator.calculateValue(cards),
    status: HandEvaluator.isBlackjack(cards) ? 'blackjack' : 'active',
  };
}

interface WorkingHand extends ComputerHand {
  split: boolean;
  splitCount: number;
}

/**
 * Play out one computer seat with basic strategy.
 *
 * @param initialHands - The seat's hands as dealt (normally exactly one)
 * @param dealerUpCard - Dealer's up card
 * @param rules - Table rules (split limits, DAS, surrender, split aces)
 * @param strategy - Basic strategy tables for the current rules
 * @param drawCard - Draws the next card from the shoe
 * @returns The finished hands plus every card that was drawn
 */
export function playComputerTurn(
  initialHands: ComputerHand[],
  dealerUpCard: Card,
  rules: GameRules,
  strategy: BasicStrategy,
  drawCard: () => Card
): ComputerTurnResult {
  const drawnCards: Card[] = [];
  const draw = (): Card => {
    const card = drawCard();
    drawnCards.push(card);
    return card;
  };

  const hands: WorkingHand[] = initialHands.map(hand => ({
    ...hand,
    split: false,
    splitCount: 0,
  }));

  const settle = (hand: WorkingHand): void => {
    hand.value = HandEvaluator.calculateValue(hand.cards);
    if (hand.value > 21) hand.status = 'bust';
  };

  for (let i = 0; i < hands.length; i++) {
    const hand = hands[i];
    let iterations = 0;

    while (hand.status === 'active' && iterations++ < MAX_ITERATIONS) {
      const twoCards = hand.cards.length === 2;

      const doubleAllowedForTotal =
        rules.doubleOn === 'any' ||
        (rules.doubleOn === '9-11' && hand.value >= 9 && hand.value <= 11) ||
        (rules.doubleOn === '10-11' && hand.value >= 10 && hand.value <= 11);

      // No chips, so doubling is free - but it still costs the extra card
      const canDouble = twoCards && (!hand.split || rules.doubleAfterSplit) && doubleAllowedForTotal;

      const canSplit =
        twoCards &&
        isPair(hand.cards) &&
        hand.splitCount < rules.maxSplits &&
        !(hand.cards[0].rank === 'A' && !rules.canResplitAces && hand.splitCount > 0);

      // Surrender is a first-decision play and is not offered after a split
      const canSurrender = rules.lateSurrender && twoCards && hands.length === 1;

      const action: StrategyAction = strategy.getOptimalAction(
        hand.cards,
        dealerUpCard,
        canDouble,
        canSplit,
        canSurrender
      );

      if (action === 'SP') {
        const splitAces = hand.cards[0].rank === 'A';
        const [first, second] = hand.cards;

        const left: WorkingHand = {
          ...createComputerHand([first, draw()]),
          split: true,
          splitCount: hand.splitCount + 1,
        };
        const right: WorkingHand = {
          ...createComputerHand([second, draw()]),
          split: true,
          splitCount: hand.splitCount + 1,
        };

        // A split hand of 21 is not a blackjack
        for (const h of [left, right]) {
          if (h.status === 'blackjack') h.status = 'active';
          if (splitAces && !rules.canHitSplitAces) h.status = 'stand';
        }

        hands.splice(i, 1, left, right);
        i--; // re-enter the loop on the first of the two new hands
        break;
      }

      if (action === 'SU') {
        hand.status = 'surrender';
      } else if (action === 'S') {
        hand.status = 'stand';
      } else if (action === 'D') {
        hand.cards = [...hand.cards, draw()];
        settle(hand);
        if (hand.status === 'active') hand.status = 'stand';
      } else {
        // 'H', plus 'DH' / 'DS' if doubling was unavailable
        if (action === 'DS' && !canDouble) {
          hand.status = 'stand';
        } else {
          hand.cards = [...hand.cards, draw()];
          settle(hand);
        }
      }
    }

    // Safety net: never leave a hand unresolved
    if (hands[i] && hands[i].status === 'active') hands[i].status = 'stand';
  }

  return {
    hands: hands.map(({ cards, value, status }) => ({ cards, value, status })),
    drawnCards,
  };
}
