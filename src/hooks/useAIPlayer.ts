import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useGame } from '../context/GameContext';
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
import { DEFAULT_MIN_BET, DEFAULT_MAX_BET } from '../constants/gameDefaults';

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
  speed: number;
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
  const { state, dispatch, strategy } = useGame();
  const gameLogic = useGameLogic();

  // State ref for synchronous access in recovery functions
  const aiStateRef = useRef<AIState | null>(null);

  const [aiState, setAIStateInternal] = useState<AIState>({
    isEnabled: false,
    isPlaying: false,
    speed: 500,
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
        if (import.meta.env.DEV) {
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
      errorMessage: `AI stuck in ${aiState.aiPhase}`,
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
        stopAIImmediate('Unrecoverable stuck state');
    }
  }, [aiState.aiPhase, aiState.phaseEnterTime, gameLogic, setAIState, state.phase, transitionToPhase]);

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
      errorMessage: `Infinite loop in ${aiState.aiPhase} (${aiState.iterationCount} iterations)`,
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
        stopAIImmediate('Infinite loop - unrecoverable');
    }
  }, [aiState.aiPhase, aiState.iterationCount, gameLogic, setAIState, state.hands, state.phase, transitionToPhase]);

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

  const handlePlacingBetPhase = useCallback(() => {
    // The bet rides on every spot, so the affordable size is per spot
    const decision = aiPlayer.calculateBet(
      state.balance / state.playerSpots,
      effectiveCount,
      DEFAULT_MIN_BET,
      DEFAULT_MAX_BET,
      state.countingSystem.betThresholds
    );

    setAIState(prev => ({ ...prev, currentDecision: decision }));
    dispatch({ type: 'PLACE_BET', amount: decision.betAmount! });
    updateStatistics('bet', decision.betAmount!);

    logAIState('Placed bet', { amount: decision.betAmount });
    transitionToPhase('dealing_cards');
  }, [aiPlayer, dispatch, effectiveCount, logAIState, setAIState, state.balance, state.playerSpots, state.countingSystem.betThresholds, transitionToPhase, updateStatistics]);

  const handleDealingCardsPhase = useCallback(() => {
    if (state.currentBet === 0) {
      // Not ready - go back
      transitionToPhase('waiting_bet');
      return;
    }

    gameLogic.dealCards();
    updateStatistics('round');

    logAIState('Dealt cards');
    transitionToPhase('waiting_deal_complete');
  }, [gameLogic, logAIState, state.currentBet, transitionToPhase, updateStatistics]);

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
    decideInsurance();

    // Continue to next phase (player turn will start)
    transitionToPhase('deciding_action');
  }, [decideInsurance, transitionToPhase]);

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

    // Seats sitting before the player act first - their cards are part of the
    // count the AI is about to make a decision on
    if (hasPendingSeats(state.computerPlayers, getComputerSeatsBeforePlayer(state))) {
      logAIState('Waiting for the seats before us to play');
      return;
    }

    const dealerUpCard = state.dealerHand[0];
    if (!dealerUpCard) {
      console.error('[AI] dealerUpCard is undefined');
      return;
    }

    // Insurance is offered before any other action on the hand
    if (isInsurancePending()) {
      decideInsurance();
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
  }, [aiPlayer, decideInsurance, effectiveCount, gameLogic, isInsurancePending, logAIState, setAIState, state, updateStatistics]);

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
    // Use AI speed for resolution wait time (minimum 10ms for very fast play)
    const waitTime = Math.max(aiState.speed, 10);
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
  }, [aiState.currentDecision, aiState.phaseEnterTime, aiState.speed, logAIState, setAIState, t, transitionToPhase]);

  const handleStartingNextRoundPhase = useCallback(() => {
    setAIState(prev => ({
      ...prev,
      currentDecision: { action: 'deal', reasoning: t('ai:status.startingNextRound') }
    }));

    gameLogic.newRound();
    logAIState('Started new round');

    // Will transition to 'waiting_bet' when phase changes to 'betting'
  }, [gameLogic, logAIState, setAIState, t]);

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
    // Every computer seat plays between the player's last action and the
    // dealer's turn, so the budget grows with the number of seats at the table.
    const stuckTimeoutMs = 10000 + state.computerPlayers.length * 2000;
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
      stopAIImmediate('Insufficient balance');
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
    stopAIImmediate
  ]);

  // Use interval instead of setTimeout
  useInterval(
    executeNextAction,
    Math.max(aiState.speed, 50), // Enforce minimum speed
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
    // Clear dealer speed from localStorage when AI stops
    try {
      localStorage.removeItem('ai_dealer_speed');
    } catch (error) {
      console.error('[AIPlayer] Failed to remove dealer speed:', error);
    }
  }, [logAIState, setAIState]);

  const setSpeed = useCallback((speed: number) => {
    setAIState(prev => ({ ...prev, speed }));
    // Save speed to localStorage so dealer can use it
    try {
      localStorage.setItem('ai_dealer_speed', String(speed));
    } catch (error) {
      console.error('[AIPlayer] Failed to save dealer speed:', error);
    }
  }, [setAIState]);

  const resetStatistics = useCallback(() => {
    setAIState(prev => ({
      ...prev,
      statistics: { roundsPlayed: 0, decisionsCount: 0, avgBetSize: 0 },
    }));
  }, [setAIState]);

  // Stop AI if rules change mid-game
  useEffect(() => {
    if (aiState.isPlaying) {
      pauseAI();
      dispatch({ type: 'SET_MESSAGE', message: t('ai:status.aiPausedRuleChange') });
    }
  }, [state.rules.deckCount, state.rules.dealerHitsSoft17, state.rules.blackjackPayout, t]);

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
    resetStatistics,
  };
}
