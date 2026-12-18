import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useGame } from '../context/GameContext';
import { GameState } from '../types/game.types';
import { useGameLogic } from './useGameLogic';
import { AIPlayer, AIDecision } from '../lib/ai/AIPlayer';
import { StrategyResolver } from '../lib/strategy/StrategyResolver';
import { useInterval } from './useInterval';
import {
  getEffectiveCount,
  getActiveStrategySet,
  getComputerSeatsBeforePlayer,
  hasPendingSeats,
  isInsuranceDecisionPending,
  getTotalBet,
} from '../context/gameSelectors';
import { isPair } from '../lib/deck/Card';
import { DEFAULT_MIN_BET, DEFAULT_MAX_BET, MAX_PLAYER_SPOTS } from '../constants/gameDefaults';
import { getMaxAchievableTrueCount } from '../lib/ai/ShoeAnalysis';
import { getSpreadBet, DEFAULT_KELLY_FRACTION } from '../lib/ai/BankrollManager';
import { HouseEdgeCalculator } from '../lib/strategy/HouseEdgeCalculator';
import { VEGAS_STRIP_RULES } from '../constants/gameDefaults';
import { canJoinTable } from '../context/gameSelectors';

// AI phase state machine types
type AIPhase =
  | 'idle'
  | 'waiting_bet'
  | 'placing_bet'
  | 'dealing_cards'
  | 'waiting_deal_complete'
  | 'insurance_decision'
  | 'deciding_action'
  | 'waiting_dealer'
  | 'waiting_resolution'
  | 'starting_next_round';

interface AIState {
  isEnabled: boolean;
  isPlaying: boolean;
  /** Watch from behind the table and only sit in when the count is worth it */
  backCounting: boolean;
  /** Cover extra betting spots when the count is high */
  spreadSpots: boolean;
  /**
   * Fraction of full Kelly to stake. Bets are sized off the live bankroll, so
   * they shrink after a losing run instead of marching on at a flat unit.
   */
  kellyFraction: number;
  currentDecision: AIDecision | null;
  statistics: AIStatistics;

  // Phase tracking
  aiPhase: AIPhase;
  phaseEnterTime: number;
  iterationCount: number;
  lastGamePhase: string;

  // Recovery
  stuckDetected: boolean;
  errorMessage: string | null;
}

interface AIStatistics {
  roundsPlayed: number;
  decisionsCount: number;
  avgBetSize: number;
}

const DEBUG_AI = process.env.NODE_ENV === 'development';

export function useAIPlayer() {
  const { t } = useTranslation('ai');
  const { state, dispatch, strategy, shoe } = useGame();
  const gameLogic = useGameLogic();

  // State ref for synchronous access in recovery functions
  const aiStateRef = useRef<AIState | null>(null);

  /**
   * The game state the last dispatching tick was looking at.
   *
   * The polling loop runs off a timer, and React commits a dispatch in a
   * separate task. When a render takes longer than the interval - a slow
   * machine on the fastest setting, a background tab - the next tick can fire
   * with the previous render's closure and the previous render's state, and
   * would dispatch the same action again: a second hit on a hand that has
   * already taken one, insurance bought twice, a round dealt twice. Acting on
   * the same snapshot twice is never right, so such a tick is skipped. The
   * time bound keeps a no-op dispatch (reducer returned the same object, so
   * no re-render) from freezing the loop.
   */
  const actedOnRef = useRef<{ state: GameState; at: number } | null>(null);

  const [aiState, setAIStateInternal] = useState<AIState>({
    isEnabled: false,
    isPlaying: false,
    backCounting: true,
    spreadSpots: true,
    kellyFraction: DEFAULT_KELLY_FRACTION,
    currentDecision: null,
    statistics: { roundsPlayed: 0, decisionsCount: 0, avgBetSize: 0 },
    aiPhase: 'idle',
    phaseEnterTime: 0,
    iterationCount: 0,
    lastGamePhase: state.phase,
    stuckDetected: false,
    errorMessage: null,
  });

  // Wrapper to keep ref in sync
  const setAIState = useCallback((update: AIState | ((prev: AIState) => AIState)) => {
    setAIStateInternal(prev => {
      const newState = typeof update === 'function' ? update(prev) : update;
      aiStateRef.current = newState;
      return newState;
    });
  }, []);

  // Sync ref on mount
  useEffect(() => {
    aiStateRef.current = aiState;
  }, [aiState]);

  // Get active strategy set for current counting system
  const strategySet = useMemo(
    () => getActiveStrategySet(state),
    [state.countingSystem.id]
  );

  // Create StrategyResolver with the paired strategy set
  const strategyResolver = useMemo(
    () => new StrategyResolver(strategySet),
    [strategySet]
  );

  // Create AIPlayer instance with strategy resolver
  const aiPlayer = useMemo(
    () => new AIPlayer(strategy, strategyResolver, t),
    [strategy, strategyResolver, t]
  );

  // Get effective count (TC for balanced systems, RC for unbalanced)
  const effectiveCount = useMemo(
    () => getEffectiveCount(state),
    [state.runningCount, state.cardsRemaining, state.countingSystem.isBalanced]
  );

  // Debug logging helper
  const logAIState = useCallback((action: string, details: any = {}) => {
    if (!DEBUG_AI) return;

    console.log(`[AI ${Date.now()}] ${action}`, {
      aiPhase: aiState.aiPhase,
      gamePhase: state.phase,
      iterationCount: aiState.iterationCount,
      phaseTime: Date.now() - aiState.phaseEnterTime,
      ...details,
    });
  }, [aiState.aiPhase, aiState.iterationCount, aiState.phaseEnterTime, state.phase]);

  // Helper to transition AI phases
  const transitionToPhase = useCallback((newPhase: AIPhase) => {
    logAIState(`Transition to ${newPhase}`);

    setAIState(prev => ({
      ...prev,
      aiPhase: newPhase,
      phaseEnterTime: Date.now(),
      iterationCount: 0,
      lastGamePhase: state.phase,
      stuckDetected: false,
      errorMessage: null,
    }));
  }, [logAIState, setAIState, state.phase]);

  const isStaleTick = useCallback((): boolean => {
    const acted = actedOnRef.current;
    if (!acted || acted.state !== state) return false;
    if (Date.now() - acted.at > 2000) return false;
    if (DEBUG_AI) console.warn('[AI] tick fired before the last dispatch committed - skipped');
    return true;
  }, [state]);

  const markActed = useCallback(() => {
    actedOnRef.current = { state, at: Date.now() };
  }, [state]);

  // Update statistics
  const updateStatistics = useCallback((type: 'bet' | 'round' | 'decision', value?: number) => {
    setAIState(prev => {
      const newStats = { ...prev.statistics };

      if (type === 'bet' && value !== undefined) {
        // Update round count and average bet size together
        const totalBets = newStats.avgBetSize * newStats.roundsPlayed;
        newStats.roundsPlayed += 1;
        newStats.avgBetSize = (totalBets + value) / newStats.roundsPlayed;

        // Debug log
        if (DEBUG_AI) {
          console.log('[AI Stats] Updated bet stats:', {
            type,
            value,
            oldRounds: newStats.roundsPlayed - 1,
            newRounds: newStats.roundsPlayed,
            oldAvg: prev.statistics.avgBetSize,
            newAvg: newStats.avgBetSize,
          });
        }
      } else if (type === 'decision') {
        newStats.decisionsCount += 1;
      }

      return { ...prev, statistics: newStats };
    });
  }, [setAIState]);

  // Recovery: Handle stuck state
  const handleStuckState = useCallback(() => {
    console.error('[AI Recovery] Stuck detected', {
      aiPhase: aiState.aiPhase,
      gamePhase: state.phase,
      elapsed: Date.now() - aiState.phaseEnterTime,
    });

    setAIState(prev => ({
      ...prev,
      stuckDetected: true,
      errorMessage: t('stuck', { phase: aiState.aiPhase }),
    }));

    // Try to sync AI phase to game phase before giving up
    switch (state.phase) {
      case 'betting':
        transitionToPhase('waiting_bet');
        break;
      case 'dealing':
        transitionToPhase('waiting_deal_complete');
        break;
      case 'player_turn':
        transitionToPhase('deciding_action');
        break;
      case 'dealer_turn':
        transitionToPhase('waiting_dealer');
        break;
      case 'resolution':
        gameLogic.newRound();
        transitionToPhase('waiting_bet');
        break;
      default:
        // Truly unrecoverable - stop AI
        stopAIImmediate(t('failedRecovery'));
    }
  }, [aiState.aiPhase, aiState.phaseEnterTime, gameLogic, setAIState, state.phase, t, transitionToPhase]);

  // Recovery: Handle infinite loop
  const handleInfiniteLoop = useCallback(() => {
    console.error('[AI Recovery] Infinite loop detected', {
      aiPhase: aiState.aiPhase,
      gamePhase: state.phase,
      iterations: aiState.iterationCount,
    });

    setAIState(prev => ({
      ...prev,
      stuckDetected: true,
      errorMessage: t('loop', { phase: aiState.aiPhase, iterations: aiState.iterationCount }),
    }));

    // Try the same recovery strategy as handleStuckState
    switch (state.phase) {
      case 'betting':
        transitionToPhase('waiting_bet');
        break;
      case 'dealing':
        transitionToPhase('waiting_deal_complete');
        break;
      case 'player_turn':
        // Check if all hands are done
        const allHandsDone = state.hands.every(hand => hand.status !== 'active');
        if (allHandsDone) {
          // Trigger dealer turn
          gameLogic.playDealerHand();
          transitionToPhase('waiting_dealer');
        } else {
          transitionToPhase('deciding_action');
        }
        break;
      case 'dealer_turn':
        // Already in dealer turn, maybe dealer is stuck?
        // Force trigger dealer play again
        gameLogic.playDealerHand();
        transitionToPhase('waiting_dealer');
        break;
      case 'resolution':
        gameLogic.newRound();
        transitionToPhase('waiting_bet');
        break;
      default:
        // Truly unrecoverable - stop AI
        stopAIImmediate(t('failedLoop'));
    }
  }, [aiState.aiPhase, aiState.iterationCount, gameLogic, setAIState, state.hands, state.phase, t, transitionToPhase]);

  // Immediate stop (synchronous)
  const stopAIImmediate = useCallback((reason: string) => {
    if (!aiStateRef.current) return;

    const newState = {
      ...aiStateRef.current,
      isEnabled: false,
      isPlaying: false,
      errorMessage: reason,
      aiPhase: 'idle' as AIPhase,
    };

    aiStateRef.current = newState;
    setAIStateInternal(newState);
    dispatch({ type: 'SET_MESSAGE', message: t('ai:status.aiStopped', { reason }) });
  }, [dispatch, t]);

  // Phase handlers
  const handleWaitingBetPhase = useCallback(() => {
    if (state.phase !== 'betting') {
      logAIState('Waiting for betting phase', { currentPhase: state.phase });

      // Phase mismatch recovery logic
      // If game has progressed beyond betting, sync AI phase to match game state
      if (state.phase === 'player_turn') {
        // Game already dealt cards and entered player turn
        logAIState('Phase mismatch detected: syncing to deciding_action');
        transitionToPhase('deciding_action');
        return;
      }

      if (state.phase === 'dealer_turn') {
        // Game already in dealer turn
        logAIState('Phase mismatch detected: syncing to waiting_dealer');
        transitionToPhase('waiting_dealer');
        return;
      }

      if (state.phase === 'resolution') {
        // Game already in resolution
        logAIState('Phase mismatch detected: syncing to waiting_resolution');
        transitionToPhase('waiting_resolution');
        return;
      }

      // Still waiting for betting phase (normal case)
      return;
    }

    // ALWAYS go through placing_bet phase to ensure statistics are updated
    // (even if bet is already placed from COMPLETE_ROUND restoring lastBet)
    transitionToPhase('placing_bet');
  }, [logAIState, state.phase, transitionToPhase]);

  /**
   * The count at which the AI wants money on the table.
   *
   * Measured, not guessed: sweeping the entry count over 10,000 simulated
   * sessions of 20,000 rounds each puts the best median bankroll at Hi-Lo true
   * count +2, at every Kelly fraction tried. Entering at +1 plays nearly twice
   * as many rounds for slightly less growth and a worse downside; waiting for
   * +3 or higher gives up growth for safety that half Kelly already provides.
   *
   * `betThresholds[1]` is that same point on each system's own scale - +2 for
   * Hi-Lo, +4 for a level-2 count, running count -2 for KO.
   */
  const entryCount = state.countingSystem.betThresholds[1];

  /**
   * The edge models were measured on the default rules. A worse game gives back
   * less at every count, so shift the whole line by the difference in house edge
   * rather than betting a 6:5 single-deck table as if it were Vegas Strip.
   */
  const ruleEdgeShift = useMemo(
    () =>
      (HouseEdgeCalculator.calculateHouseEdge(state.rules) -
        HouseEdgeCalculator.calculateHouseEdge(VEGAS_STRIP_RULES)) /
      100,
    [state.rules]
  );

  /**
   * The bet the AI wants on the table at this count: a 1-12 spread laid out
   * spots first and capped by Kelly (see getSpreadBet). The spot count and the
   * chips per spot come from the same plan, so the boxes opened in
   * handleTableDecisions are the ones handlePlacingBetPhase pays for.
   */
  const plannedBet = useMemo(
    () =>
      getSpreadBet({
        bankroll: state.balance,
        effectiveCount,
        edgeModel: state.countingSystem.edgeModel,
        betThresholds: state.countingSystem.betThresholds,
        entryCount,
        maxSpots: aiState.spreadSpots ? MAX_PLAYER_SPOTS : 1,
        minBet: DEFAULT_MIN_BET,
        maxBet: DEFAULT_MAX_BET,
        kellyFraction: aiState.kellyFraction,
        ruleEdgeShift,
      }),
    [
      aiState.kellyFraction,
      aiState.spreadSpots,
      effectiveCount,
      entryCount,
      ruleEdgeShift,
      state.balance,
      state.countingSystem.betThresholds,
      state.countingSystem.edgeModel,
    ]
  );

  /**
   * Table decisions taken before betting: leave a dead shoe, step out of an
   * unfavourable one, sit back down when it turns. Returns true when it acted,
   * in which case the bet waits for the next tick.
   */
  const handleTableDecisions = useCallback((): boolean => {
    // Back-counting needs someone else at the table to keep dealing cards
    const canBackCount =
      aiState.backCounting && state.computerPlayers.length > 0;
    const favorable = effectiveCount >= entryCount;
    const shoeUntouched = state.cardsRemaining >= state.totalCards;

    // Can this shoe still reach a count worth betting into? Between rounds
    // every dealt card has been seen, so the shoe's own record is what a
    // counter watching the table would know.
    const ceiling = getMaxAchievableTrueCount(
      shoe.getDealtCards(),
      state.rules.deckCount,
      state.rules.penetration,
      state.countingSystem
    );
    const shoeIsDead = ceiling < entryCount;

    if (!state.playerSeated) {
      // Where mid-shoe entry is barred there is nothing to back-count for: the
      // only chance at this shoe is from the top, so take it or find a fresh one
      if (!state.rules.midShoeEntry) {
        if (canJoinTable(state)) {
          dispatch({ type: 'SIT_IN' });
        } else {
          logAIState('Locked out of this shoe - changing table');
          gameLogic.changeTable();
        }
        return true;
      }

      // A shoe that can never come good is not worth watching out
      if (shoeIsDead) {
        logAIState('Shoe can never turn - changing table', { ceiling, entryCount });
        gameLogic.changeTable();
        return true;
      }

      if (favorable) {
        logAIState('Count is good - sitting in', { effectiveCount });
        dispatch({ type: 'SIT_IN' });
        return true;
      }

      // Keep watching: the round is dealt to the other seats
      return false;
    }

    if (shoeIsDead && !favorable) {
      logAIState('Shoe is played out - changing table', { ceiling, entryCount });
      gameLogic.changeTable();
      return true;
    }

    // Step out of an unfavourable shoe when we are allowed back in later
    if (canBackCount && !favorable && state.rules.midShoeEntry && !shoeUntouched) {
      logAIState('Count is poor - stepping out', { effectiveCount });
      dispatch({ type: 'SIT_OUT' });
      return true;
    }

    // Open the boxes the spread wants before the chips go down
    if (plannedBet.spots !== state.playerSpots) {
      logAIState('Adjusting spots', { spots: plannedBet.spots, units: plannedBet.units, effectiveCount });
      dispatch({ type: 'SET_PLAYER_SPOTS', count: plannedBet.spots });
      return true;
    }

    return false;
  }, [
    aiState.backCounting,
    dispatch,
    effectiveCount,
    entryCount,
    gameLogic,
    logAIState,
    plannedBet,
    shoe,
    state,
  ]);

  const handlePlacingBetPhase = useCallback(() => {
    if (isStaleTick()) return;
    if (handleTableDecisions()) {
      markActed();
      return;
    }

    // Watching this round: no bet, the other seats play it out. Nothing is
    // dispatched to the game here, so the snapshot is not marked as acted on -
    // the deal on the next tick still sees the same state, legitimately.
    if (!state.playerSeated) {
      setAIState(prev => ({
        ...prev,
        currentDecision: {
          action: 'wait',
          reasoning: t('ai:status.backCounting', { trueCount: effectiveCount.toFixed(1) }),
        },
      }));
      transitionToPhase('dealing_cards');
      return;
    }

    // The spread's chips per box, sized off the live bankroll so a losing run
    // shrinks the bets instead of walking the bankroll into the ground.
    // Never put more on the table than there is money for.
    const affordable = Math.min(
      plannedBet.betPerSpot,
      Math.floor(state.balance / state.playerSpots / DEFAULT_MIN_BET) * DEFAULT_MIN_BET
    );
    const betAmount = Math.max(DEFAULT_MIN_BET, affordable);

    const decision = aiPlayer.describeBet(
      effectiveCount,
      betAmount,
      state.playerSpots,
      plannedBet.bankrollFraction
    );

    setAIState(prev => ({ ...prev, currentDecision: decision }));
    markActed();
    dispatch({ type: 'PLACE_BET', amount: betAmount });
    updateStatistics('bet', betAmount * state.playerSpots);

    logAIState('Placed bet', {
      betAmount,
      spots: state.playerSpots,
      units: plannedBet.units,
      unitsStaked: plannedBet.unitsStaked,
      cappedByKelly: plannedBet.cappedByKelly,
      edge: plannedBet.edge,
    });
    transitionToPhase('dealing_cards');
  }, [
    aiPlayer,
    dispatch,
    effectiveCount,
    handleTableDecisions,
    isStaleTick,
    logAIState,
    markActed,
    plannedBet,
    setAIState,
    state.balance,
    state.playerSeated,
    state.playerSpots,
    t,
    transitionToPhase,
    updateStatistics,
  ]);

  const handleDealingCardsPhase = useCallback(() => {
    // Watching costs nothing, so only a seated player needs a bet down
    if (state.playerSeated && state.currentBet === 0) {
      // Not ready - go back
      transitionToPhase('waiting_bet');
      return;
    }

    if (isStaleTick()) return;
    markActed();
    gameLogic.dealCards();
    updateStatistics('round');

    logAIState('Dealt cards');
    transitionToPhase('waiting_deal_complete');
  }, [gameLogic, isStaleTick, logAIState, markActed, state.currentBet, state.playerSeated, transitionToPhase, updateStatistics]);

  const handleWaitingDealCompletePhase = useCallback(() => {
    // Check if dealer has Ace and insurance is offered
    const dealerUpCard = state.dealerHand[0];
    if (dealerUpCard?.rank === 'A' && state.rules.insuranceAllowed && state.insuranceBet === 0) {
      // Dealer has Ace, need to decide on insurance
      logAIState('Dealer has Ace, checking insurance decision');
      transitionToPhase('insurance_decision');
      return;
    }

    if (state.phase === 'player_turn') {
      transitionToPhase('deciding_action');
    } else if (state.phase === 'dealer_turn') {
      // Immediate blackjack - skip to dealer
      logAIState('Immediate blackjack detected');
      transitionToPhase('waiting_dealer');
    } else if (state.phase === 'resolution') {
      // Both blackjack - skip to resolution
      logAIState('Both blackjack detected');
      transitionToPhase('waiting_resolution');
    }
    // Otherwise keep waiting
  }, [logAIState, state.dealerHand, state.insuranceBet, state.phase, state.rules.insuranceAllowed, transitionToPhase]);

  /**
   * True when the dealer is showing an Ace and the insurance decision is still
   * open. The decision covers every spot the player is holding, so it cannot be
   * keyed on there being exactly one hand.
   */
  const isInsurancePending = useCallback(
    () => isInsuranceDecisionPending(state),
    [state]
  );

  /**
   * Take or decline insurance using the system-specific insurance index.
   *
   * This used to live only in the `waiting_deal_complete` phase, which the AI
   * never actually entered (the game phase changes to player_turn first, and the
   * phase-transition detector jumps straight to deciding_action), so the AI never
   * took insurance at all - the single most valuable index play in the set.
   */
  const decideInsurance = useCallback(() => {
    // Insurance is half of everything on the table, all spots included
    const maxInsurance = getTotalBet(state) / 2;

    const decision = aiPlayer.decideInsurance(
      effectiveCount,
      state.countingSystem.insuranceIndex,
      maxInsurance,
      state.balance
    );

    setAIState(prev => ({ ...prev, currentDecision: decision }));
    logAIState('Insurance decision', {
      action: decision.action,
      effectiveCount,
      insuranceIndex: state.countingSystem.insuranceIndex,
      maxInsurance,
      balance: state.balance,
    });

    if (decision.action === 'take_insurance') {
      dispatch({ type: 'TAKE_INSURANCE' });
    } else {
      dispatch({ type: 'DECLINE_INSURANCE' });
    }
  }, [aiPlayer, dispatch, effectiveCount, logAIState, setAIState, state]);

  const handleInsuranceDecisionPhase = useCallback(() => {
    if (isStaleTick()) return;
    markActed();
    decideInsurance();

    // Continue to next phase (player turn will start)
    transitionToPhase('deciding_action');
  }, [decideInsurance, isStaleTick, markActed, transitionToPhase]);

  const handleDecidingActionPhase = useCallback(() => {
    // DEFENSIVE VALIDATION
    if (state.phase !== 'player_turn') {
      logAIState('Phase changed unexpectedly', { expectedPhase: 'player_turn', actualPhase: state.phase });
      return;
    }

    if (state.activeHandIndex >= state.hands.length) {
      console.error('[AI] Invalid activeHandIndex', {
        index: state.activeHandIndex,
        length: state.hands.length,
      });
      return;
    }

    const currentHand = state.hands[state.activeHandIndex];
    if (!currentHand) {
      console.error('[AI] currentHand is undefined');
      return;
    }

    if (currentHand.status !== 'active') {
      // Hand already resolved, wait for next hand or phase change
      logAIState('Hand not active', { status: currentHand.status });
      return;
    }

    const dealerUpCard = state.dealerHand[0];
    if (!dealerUpCard) {
      console.error('[AI] dealerUpCard is undefined');
      return;
    }

    if (isStaleTick()) return;

    // Insurance comes first, before anything else at the table. It has to: the
    // seats sitting before the player wait for the insurance decision, so
    // waiting for them here instead would deadlock the round.
    if (isInsurancePending()) {
      markActed();
      decideInsurance();
      return;
    }

    // Seats sitting before the player act next - their cards are part of the
    // count the AI is about to make a decision on
    if (hasPendingSeats(state.computerPlayers, getComputerSeatsBeforePlayer(state))) {
      logAIState('Waiting for the seats before us to play');
      return;
    }

    // Check available actions - these must match the table rules, otherwise the
    // AI plays a game that is not the one the rules panel describes
    const doubleAllowedForTotal =
      state.rules.doubleOn === 'any' ||
      (state.rules.doubleOn === '9-11' && currentHand.value >= 9 && currentHand.value <= 11) ||
      (state.rules.doubleOn === '10-11' && currentHand.value >= 10 && currentHand.value <= 11);

    const canDouble =
      currentHand.cards.length === 2 &&
      state.balance >= currentHand.bet &&
      (!currentHand.split || state.rules.doubleAfterSplit) &&
      doubleAllowedForTotal;

    const canSplit =
      currentHand.cards.length === 2 &&
      isPair(currentHand.cards) &&  // any two ten-value cards count as a pair
      currentHand.splitCount < state.rules.maxSplits &&
      !(currentHand.cards[0].rank === 'A' &&
        !state.rules.canResplitAces &&
        currentHand.splitCount > 0) &&
      state.balance >= currentHand.bet;

    // Surrender is a first-decision-only play and is not offered after a split
    const canSurrender =
      state.rules.lateSurrender &&
      currentHand.cards.length === 2 &&
      !currentHand.split;

    // Use effective count for strategy deviations
    const decision = aiPlayer.decideAction(
      currentHand,
      dealerUpCard,
      canDouble,
      canSplit,
      canSurrender,
      effectiveCount  // Pass effective count for strategy deviations
    );

    setAIState(prev => ({ ...prev, currentDecision: decision }));

    // Execute action
    logAIState(`Executing ${decision.action}`);
    markActed();
    switch (decision.action) {
      case 'hit':
        gameLogic.hit();
        break;
      case 'stand':
        gameLogic.stand();
        break;
      case 'doubleDown':
        gameLogic.doubleDown();
        break;
      case 'split':
        gameLogic.split();
        break;
      case 'surrender':
        gameLogic.surrender();
        break;
    }

    updateStatistics('decision');
    // Stay in same phase - will check again next iteration
  }, [aiPlayer, decideInsurance, effectiveCount, gameLogic, isInsurancePending, isStaleTick, logAIState, markActed, setAIState, state, updateStatistics]);

  const handleWaitingDealerPhase = useCallback(() => {
    if (state.phase === 'resolution') {
      logAIState('Dealer complete, moving to resolution');
      transitionToPhase('waiting_resolution');
      return;
    }

    // Check if we're stuck in player_turn when all hands are done
    if (state.phase === 'player_turn') {
      const allHandsDone = state.hands.every(hand => hand.status !== 'active');
      if (allHandsDone) {
        logAIState('All hands done but still in player_turn, triggering dealer turn');
        // Manually trigger dealer play
        gameLogic.playDealerHand();
        return;
      }
    }

    // If phase is still player_turn but not all hands done, sync back to deciding_action
    if (state.phase === 'player_turn') {
      logAIState('Phase mismatch: still in player_turn with active hands, syncing to deciding_action');
      transitionToPhase('deciding_action');
      return;
    }

    // Update decision display if not set
    if (!aiState.currentDecision || aiState.currentDecision.action !== 'wait') {
      setAIState(prev => ({
        ...prev,
        currentDecision: { action: 'wait', reasoning: t('ai:status.dealerPlaying') }
      }));
    }
  }, [aiState.currentDecision, gameLogic, logAIState, setAIState, state.hands, state.phase, t, transitionToPhase]);

  const handleWaitingResolutionPhase = useCallback(() => {
    // Use game speed for resolution wait time (minimum 10ms for very fast play)
    const waitTime = Math.max(state.gameSpeed, 10);
    const elapsed = Date.now() - aiState.phaseEnterTime;

    if (elapsed < waitTime) {
      // Still waiting
      if (!aiState.currentDecision || aiState.currentDecision.action !== 'wait') {
        setAIState(prev => ({
          ...prev,
          currentDecision: {
            action: 'wait',
            reasoning: t('ai:status.waitingNextRound', {
              seconds: Math.ceil((waitTime - elapsed) / 1000)
            })
          }
        }));
      }
      return;
    }

    // Wait complete - start next round
    logAIState('Resolution wait complete');
    transitionToPhase('starting_next_round');
  }, [aiState.currentDecision, aiState.phaseEnterTime, state.gameSpeed, logAIState, setAIState, t, transitionToPhase]);

  const handleStartingNextRoundPhase = useCallback(() => {
    setAIState(prev => ({
      ...prev,
      currentDecision: { action: 'deal', reasoning: t('ai:status.startingNextRound') }
    }));

    if (isStaleTick()) return;
    markActed();
    gameLogic.newRound();
    logAIState('Started new round');

    // Will transition to 'waiting_bet' when phase changes to 'betting'
  }, [gameLogic, isStaleTick, logAIState, markActed, setAIState, t]);

  // Handle game phase transitions
  const handlePhaseTransition = useCallback((newGamePhase: string) => {
    logAIState('Game phase transition', {
      from: aiState.lastGamePhase,
      to: newGamePhase,
    });

    setAIState(prev => ({
      ...prev,
      lastGamePhase: newGamePhase,
      iterationCount: 0,
    }));

    // Map game phase to AI phase
    switch (newGamePhase) {
      case 'betting':
        transitionToPhase('waiting_bet');
        break;
      case 'dealing':
        transitionToPhase('waiting_deal_complete');
        break;
      case 'player_turn':
        transitionToPhase('deciding_action');
        break;
      case 'dealer_turn':
        transitionToPhase('waiting_dealer');
        break;
      case 'resolution':
        transitionToPhase('waiting_resolution');
        break;
    }
  }, [aiState.lastGamePhase, logAIState, setAIState, transitionToPhase]);

  // Main AI game loop
  const executeNextAction = useCallback(() => {
    // PHASE TRANSITION DETECTION
    if (state.phase !== aiState.lastGamePhase) {
      handlePhaseTransition(state.phase);
      return;
    }

    // STUCK DETECTION
    // The dealer and every computer seat are paced by the game speed, so the
    // budget has to grow with it: one card delay per seat, and up to six for
    // the dealer (reveal plus a long draw), on top of a fixed grace period.
    const pacedSteps = 6 + state.computerPlayers.length;
    const stuckTimeoutMs = 10000 + pacedSteps * Math.max(50, state.gameSpeed);
    const elapsedInPhase = Date.now() - aiState.phaseEnterTime;
    if (elapsedInPhase > stuckTimeoutMs) {
      handleStuckState();
      return;
    }

    // MAX ITERATION PROTECTION
    if (aiState.iterationCount > 50) {
      handleInfiniteLoop();
      return;
    }

    // BALANCE CHECK (with immediate stop)
    if (state.balance < DEFAULT_MIN_BET) {
      stopAIImmediate(t('noBalance'));
      return;
    }

    // STATE MACHINE LOGIC
    switch (aiState.aiPhase) {
      case 'waiting_bet':
        handleWaitingBetPhase();
        break;
      case 'placing_bet':
        handlePlacingBetPhase();
        break;
      case 'dealing_cards':
        handleDealingCardsPhase();
        break;
      case 'waiting_deal_complete':
        handleWaitingDealCompletePhase();
        break;
      case 'insurance_decision':
        handleInsuranceDecisionPhase();
        break;
      case 'deciding_action':
        handleDecidingActionPhase();
        break;
      case 'waiting_dealer':
        handleWaitingDealerPhase();
        break;
      case 'waiting_resolution':
        handleWaitingResolutionPhase();
        break;
      case 'starting_next_round':
        handleStartingNextRoundPhase();
        break;
      case 'idle':
        // Do nothing
        break;
    }

    // Increment iteration counter
    setAIState(prev => ({
      ...prev,
      iterationCount: prev.iterationCount + 1,
    }));
  }, [
    aiState.aiPhase,
    aiState.iterationCount,
    aiState.lastGamePhase,
    aiState.phaseEnterTime,
    handleDealingCardsPhase,
    handleDecidingActionPhase,
    handleInfiniteLoop,
    handleInsuranceDecisionPhase,
    handlePhaseTransition,
    handlePlacingBetPhase,
    handleStartingNextRoundPhase,
    handleStuckState,
    handleWaitingBetPhase,
    handleWaitingDealCompletePhase,
    handleWaitingDealerPhase,
    handleWaitingResolutionPhase,
    setAIState,
    state.balance,
    state.computerPlayers.length,
    state.phase,
    stopAIImmediate,
    t
  ]);

  // Use interval instead of setTimeout
  useInterval(
    executeNextAction,
    Math.max(state.gameSpeed, 50), // Enforce minimum speed
    aiState.isEnabled && aiState.isPlaying
  );

  // Control functions
  const startAI = useCallback(() => {
    if (state.balance < DEFAULT_MIN_BET) {
      dispatch({ type: 'SET_MESSAGE', message: t('ai:status.insufficientBalance') });
      return;
    }

    // The AI plays the player's hand, so it needs the player at the table
    if (!state.playerSeated) {
      dispatch({ type: 'SIT_IN' });
    }
    logAIState('Starting AI');
    setAIState(prev => ({
      ...prev,
      isEnabled: true,
      isPlaying: true,
      aiPhase: 'waiting_bet',
      phaseEnterTime: Date.now(),
      iterationCount: 0,
      lastGamePhase: state.phase,
      stuckDetected: false,
      errorMessage: null,
    }));
  }, [dispatch, logAIState, setAIState, state.balance, state.phase, state.playerSeated, t]);

  const pauseAI = useCallback(() => {
    logAIState('Pausing AI');
    setAIState(prev => ({ ...prev, isPlaying: false }));
  }, [logAIState, setAIState]);

  const resumeAI = useCallback(() => {
    logAIState('Resuming AI');
    setAIState(prev => ({ ...prev, isPlaying: true }));
  }, [logAIState, setAIState]);

  const stopAI = useCallback(() => {
    logAIState('Stopping AI');
    setAIState(prev => ({
      ...prev,
      isEnabled: false,
      isPlaying: false,
      currentDecision: null,
      aiPhase: 'idle',
      stuckDetected: false,
      errorMessage: null,
    }));
  }, [logAIState, setAIState]);

  // The pace is table state, so the dealer and the other seats follow it too
  const setSpeed = useCallback((speed: number) => {
    dispatch({ type: 'SET_GAME_SPEED', speed });
  }, [dispatch]);

  const setBackCounting = useCallback((backCounting: boolean) => {
    setAIState(prev => ({ ...prev, backCounting }));
  }, [setAIState]);

  const setSpreadSpots = useCallback((spreadSpots: boolean) => {
    setAIState(prev => ({ ...prev, spreadSpots }));
  }, [setAIState]);

  const setKellyFraction = useCallback((kellyFraction: number) => {
    setAIState(prev => ({ ...prev, kellyFraction }));
  }, [setAIState]);

  const resetStatistics = useCallback(() => {
    setAIState(prev => ({
      ...prev,
      statistics: { roundsPlayed: 0, decisionsCount: 0, avgBetSize: 0 },
    }));
  }, [setAIState]);

  // Switching languages changes t, but only a rule change should pause play.
  const previousRules = useRef(state.rules);
  useEffect(() => {
    const prev = previousRules.current;
    previousRules.current = state.rules;
    const changed = prev.deckCount !== state.rules.deckCount ||
      prev.dealerHitsSoft17 !== state.rules.dealerHitsSoft17 ||
      prev.blackjackPayout !== state.rules.blackjackPayout;
    if (changed && aiState.isPlaying) {
      pauseAI();
      dispatch({ type: 'SET_MESSAGE', message: t('ai:status.aiPausedRuleChange') });
    }
  }, [state.rules, aiState.isPlaying, pauseAI, dispatch, t]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (aiState.isPlaying) {
        pauseAI();
      }
    };
  }, []);

  return {
    aiState,
    startAI,
    pauseAI,
    resumeAI,
    stopAI,
    setSpeed,
    setBackCounting,
    setSpreadSpots,
    setKellyFraction,
    resetStatistics,
  };
}
