import { useCallback } from 'react';
import { Card } from '../types/card.types';
import { useGame } from '../context/GameContext';
import { HandEvaluator } from '../lib/hand/HandEvaluator';
import { playComputerTurn } from '../lib/ai/ComputerPlayer';
import {
  isInsuranceDecisionPending,
  getSeatOrder,
  getComputerSeatsBeforePlayer,
  getComputerSeatsAfterPlayer,
} from '../context/gameSelectors';

export function useGameLogic() {
  const { state, dispatch, shoe, dealerAI, strategy } = useGame();

  // One pace for the whole table - the dealer, the other seats and the AI
  // player all follow state.gameSpeed, whether or not the AI is running
  const cardDelay = Math.max(50, state.gameSpeed);
  const resolveDelay = Math.max(50, Math.floor(state.gameSpeed * 0.6));

  const dealCards = useCallback(() => {
    // Sitting out is a valid way to start a round - the other seats play it and
    // the player just counts. Only a seated player needs a bet down.
    if (state.playerSeated && state.currentBet === 0) {
      dispatch({ type: 'SET_MESSAGE', message: 'pleasePlaceBet' });
      return;
    }

    // Every spot carries the same bet, so the whole block has to be affordable
    if (state.playerSeated && state.currentBet * state.playerSpots > state.balance) {
      dispatch({ type: 'SET_MESSAGE', message: 'insufficientBalance' });
      return;
    }

    // Nothing would come out of the shoe with an empty table
    if (!state.playerSeated && state.computerPlayers.length === 0) {
      dispatch({ type: 'SET_MESSAGE', message: 'noOneAtTable' });
      return;
    }

    const dealerCards: Card[] = [];

    // Normally shuffled in newRound(); this covers a table set up mid-shoe
    if (shoe.shouldReshuffle()) {
      shoe.reset();
      dispatch({ type: 'SHUFFLE_SHOE' });
      dispatch({ type: 'RESET_COUNT' });
    }

    // Two passes round the table in seat order, exactly as a dealer would: each
    // seat in turn (the player wherever they are sitting), then the dealer.
    const seatOrder = getSeatOrder(state);
    const playerSpotCards: Card[][] = Array.from({ length: state.playerSpots }, () => []);
    const computerCards: Card[][] = state.computerPlayers.map(() => []);
    const visibleCards: Card[] = [];

    for (let pass = 0; pass < 2; pass++) {
      for (const seat of seatOrder) {
        const card = shoe.deal();
        visibleCards.push(card);
        if (seat.kind === 'player') {
          playerSpotCards[seat.spot].push(card);
        } else {
          computerCards[seat.index].push(card);
        }
      }

      // Dealer's up card is face up; the hole card waits for the reveal
      const dealerCard = shoe.deal();
      dealerCards.push(dealerCard);
      if (pass === 0) visibleCards.push(dealerCard);
    }

    visibleCards.forEach(card => {
      dispatch({ type: 'UPDATE_COUNT', card });
    });

    dispatch({
      type: 'DEAL_INITIAL_CARDS',
      playerCards: state.playerSeated ? playerSpotCards : [],
      dealerCards: [dealerCards[0], dealerCards[1]],
      computerCards,
    });

    dispatch({
      type: 'UPDATE_SHOE_STATE',
      cardsRemaining: shoe.cardsRemaining(),
      totalCards: shoe.getTotalCards(),
    });
  }, [state, dispatch, shoe]);

  /**
   * Taking any other action waves insurance off, which is when the dealer peeks.
   * That peek can end the round outright, so the action itself is guarded on the
   * phase inside the reducer.
   */
  const declineInsuranceIfPending = useCallback(() => {
    if (isInsuranceDecisionPending(state)) {
      dispatch({ type: 'DECLINE_INSURANCE' });
    }
  }, [dispatch, state]);

  const takeInsurance = useCallback(() => {
    dispatch({ type: 'TAKE_INSURANCE' });
  }, [dispatch]);

  const declineInsurance = useCallback(() => {
    dispatch({ type: 'DECLINE_INSURANCE' });
  }, [dispatch]);

  const hit = useCallback(() => {
    declineInsuranceIfPending();
    const card = shoe.deal();
    // Use compound action to batch updates (reduces renders from 3 to 1)
    dispatch({
      type: 'HIT_CARD',
      card,
      cardsRemaining: shoe.cardsRemaining(),
      totalCards: shoe.getTotalCards(),
    });
  }, [declineInsuranceIfPending, dispatch, shoe]);

  const stand = useCallback(() => {
    declineInsuranceIfPending();
    dispatch({ type: 'STAND' });
  }, [declineInsuranceIfPending, dispatch]);

  const doubleDown = useCallback(() => {
    declineInsuranceIfPending();
    const card = shoe.deal();
    // Use compound action to batch updates (reduces renders from 3 to 1)
    dispatch({
      type: 'DOUBLE_DOWN_CARD',
      card,
      cardsRemaining: shoe.cardsRemaining(),
      totalCards: shoe.getTotalCards(),
    });
  }, [dispatch, shoe]);

  const split = useCallback(() => {
    declineInsuranceIfPending();
    const card1 = shoe.deal();
    const card2 = shoe.deal();
    // Use compound action to batch updates (reduces renders from 4 to 1)
    dispatch({
      type: 'SPLIT_CARDS',
      newCards: [card1, card2],
      cardsRemaining: shoe.cardsRemaining(),
      totalCards: shoe.getTotalCards(),
    });
  }, [declineInsuranceIfPending, dispatch, shoe]);

  const surrender = useCallback(() => {
    declineInsuranceIfPending();
    dispatch({ type: 'SURRENDER' });
  }, [declineInsuranceIfPending, dispatch]);

  /**
   * Play a list of computer seats, one whole turn each, spaced out so the cards
   * stay readable for someone counting along.
   */
  const playComputerSeats = useCallback(
    (seatIndexes: number[], dealerUpCard: Card, onDone: (anyStanding: boolean) => void) => {
      // Each seat's whole turn lands at once, so give it a full card delay
      const seatDelay = cardDelay;
      let anyStanding = false;

      const next = (position: number): void => {
        if (position >= seatIndexes.length) {
          onDone(anyStanding);
          return;
        }

        const seatIndex = seatIndexes[position];
        const seat = state.computerPlayers[seatIndex];
        if (!seat || seat.hands.length === 0) {
          next(position + 1);
          return;
        }

        const result = playComputerTurn(
          seat.hands,
          dealerUpCard,
          state.rules,
          strategy,
          () => shoe.deal()
        );

        if (result.hands.some(hand => hand.status === 'stand' || hand.status === 'active')) {
          anyStanding = true;
        }

        dispatch({
          type: 'PLAY_COMPUTER_HANDS',
          playerIndex: seatIndex,
          hands: result.hands,
          drawnCards: result.drawnCards,
          cardsRemaining: shoe.cardsRemaining(),
          totalCards: shoe.getTotalCards(),
        });

        setTimeout(() => next(position + 1), seatDelay);
      };

      next(0);
    },
    [state.computerPlayers, state.rules, strategy, dispatch, shoe, cardDelay]
  );

  /**
   * Seats sitting before the player act first, while the player is still
   * deciding what to do - that is what makes a seat position matter.
   */
  const playSeatsBeforePlayer = useCallback(() => {
    const seatIndexes = getComputerSeatsBeforePlayer(state);
    if (seatIndexes.length === 0 || state.dealerHand.length === 0) return;
    playComputerSeats(seatIndexes, state.dealerHand[0], () => {});
  }, [playComputerSeats, state]);

  const playDealerHand = useCallback(() => {
    const dealerCards = [...state.dealerHand];
    // The dealer already peeked, so a blackjack here means the round is over
    // before the other seats get to act.
    const dealerBlackjack = HandEvaluator.isBlackjack(dealerCards);
    const shoeState = () => ({
      cardsRemaining: shoe.cardsRemaining(),
      totalCards: shoe.getTotalCards(),
    });

    // A hand needs the dealer to draw only if it is still standing: busts and
    // surrenders are already settled, and a blackjack is paid straight away
    // once the peek has ruled out a dealer blackjack.
    const needsDealer = (status: string) => status === 'stand' || status === 'active';
    let dealerMustPlay = state.hands.some(hand => needsDealer(hand.status));

    const resolve = (currentDealerHand: typeof dealerCards) => {
      setTimeout(() => {
        dispatch({
          type: 'RESOLVE_HANDS',
          dealerValue: HandEvaluator.calculateValue(currentDealerHand),
          dealerBlackjack,
        });
      }, resolveDelay);
    };

    const startDealerTurn = () => {
      // Reveal hole card
      dispatch({ type: 'DEALER_REVEAL_HOLE_CARD' });
      dispatch({ type: 'UPDATE_COUNT', card: dealerCards[1] });

      setTimeout(() => {
        const currentDealerHand = [...dealerCards];

        const playNext = () => {
          if (!dealerMustPlay || !dealerAI.shouldHit(currentDealerHand)) {
            dispatch({ type: 'DEALER_STAND' });
            resolve(currentDealerHand);
            return;
          }

          setTimeout(() => {
            const card = shoe.deal();
            currentDealerHand.push(card);
            // Compound action to batch updates (reduces renders from 3 to 1)
            dispatch({ type: 'DEALER_HIT_CARD', card, ...shoeState() });

            if (HandEvaluator.isBust(currentDealerHand)) {
              resolve(currentDealerHand);
            } else {
              playNext();
            }
          }, cardDelay);
        };

        playNext();
      }, cardDelay);
    };

    // Seats after the player act now; a dealer blackjack ends the round first
    if (dealerBlackjack) {
      startDealerTurn();
    } else {
      playComputerSeats(getComputerSeatsAfterPlayer(state), dealerCards[0], anyStanding => {
        if (anyStanding) dealerMustPlay = true;
        startDealerTurn();
      });
    }
  }, [state, playComputerSeats, dispatch, shoe, dealerAI, cardDelay, resolveDelay]);

  /**
   * Change table: walk away from the current shoe and sit down at a freshly
   * shuffled one. The count goes back to its starting value; balance and
   * statistics come along.
   */
  const changeTable = useCallback(() => {
    shoe.reset();
    dispatch({
      type: 'CHANGE_TABLE',
      cardsRemaining: shoe.cardsRemaining(),
      totalCards: shoe.getTotalCards(),
    });
  }, [dispatch, shoe]);

  const setComputerPlayerCount = useCallback((count: number) => {
    dispatch({ type: 'SET_COMPUTER_PLAYER_COUNT', count });
  }, [dispatch]);

  /** Join the table: the next round is dealt to the player as well */
  const sitIn = useCallback(() => {
    dispatch({ type: 'SIT_IN' });
  }, [dispatch]);

  /** Step back and watch: rounds keep being dealt to the other seats */
  const sitOut = useCallback(() => {
    dispatch({ type: 'SIT_OUT' });
  }, [dispatch]);

  const setPlayerSeatIndex = useCallback((index: number) => {
    dispatch({ type: 'SET_PLAYER_SEAT_INDEX', index });
  }, [dispatch]);

  /** Cover more (or fewer) consecutive betting spots */
  const setPlayerSpots = useCallback((count: number) => {
    dispatch({ type: 'SET_PLAYER_SPOTS', count });
  }, [dispatch]);

  /**
   * Clear the table for the next round. A shoe past the cut card is shuffled
   * here, between rounds, so the next bet is sized on the new shoe's count -
   * shuffling at the deal would let a bet sized on the old count go down on a
   * neutral shoe once every shoe.
   */
  const newRound = useCallback(() => {
    dispatch({ type: 'COMPLETE_ROUND' });
    if (shoe.shouldReshuffle()) {
      shoe.reset();
      dispatch({ type: 'SHUFFLE_SHOE' });
      dispatch({ type: 'RESET_COUNT' });
    }
  }, [dispatch, shoe]);

  return {
    dealCards,
    hit,
    stand,
    doubleDown,
    split,
    surrender,
    takeInsurance,
    declineInsurance,
    playDealerHand,
    playSeatsBeforePlayer,
    newRound,
    changeTable,
    setComputerPlayerCount,
    sitIn,
    sitOut,
    setPlayerSeatIndex,
    setPlayerSpots,
  };
}
