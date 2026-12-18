import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGame } from '../../context/GameContext';
import { useGameLogic } from '../../hooks/useGameLogic';
import { DealerHand } from './DealerHand';
import { PlayerHand } from './PlayerHand';
import { ComputerPlayerHand } from './ComputerPlayerHand';
import { TableControls } from './TableControls';
import { ActionButtons } from './ActionButtons';
import { BettingControls } from './BettingControls';
import { StrategyHint } from '../strategy/StrategyHint';
import { CompactCountDisplay } from '../counting/CompactCountDisplay';
import { CompactStatsDisplay } from '../statistics/CompactStatsDisplay';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { GameLayout } from '../layout/GameLayout';
import { StrategyPanel } from '../strategy/StrategyPanel';
import { RulesPanel } from '../settings/RulesPanel';
import { HeaderCard } from '../layout/HeaderCard';
import { AIControlPanel } from '../ai/AIControlPanel';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { Button } from '../common/Button';
import { BalanceChartModal } from '../charts/BalanceChartModal';
import { theme } from '../../styles';
import {
  getSeatOrder,
  getComputerSeatsBeforePlayer,
  hasPendingSeats,
  isInsuranceDecisionPending,
} from '../../context/gameSelectors';
import { formatMoney } from '../../lib/utils/formatMoney';

const Simulator = lazy(() => import('../simulation/Simulator'));

export function GameBoard() {
  const { t } = useTranslation(['common', 'game']);
  const { state, dispatch } = useGame();
  const { playDealerHand, playSeatsBeforePlayer, newRound, dealCards } = useGameLogic();
  const dealerPlayingRef = useRef(false);
  const seatsBeforePlayerRef = useRef(false);
  const [selectedChip, setSelectedChip] = useState(25);

  // The table row has a fixed budget: boxes shrink as seats and spots are added
  const seatCount = getSeatOrder(state).length;
  const seatWidth = Math.max(74, Math.min(108, Math.floor(640 / Math.max(seatCount, 1)) - 8));

  /** Table position (1-based) of one of the player's betting spots */
  const spotSeatNumber = (spotIndex: number) =>
    getSeatOrder(state).findIndex(seat => seat.kind === 'player' && seat.spot === spotIndex) + 1;
  const [showSimulator, setShowSimulator] = useState(false);
  const [showBalanceChart, setShowBalanceChart] = useState(false);

  // Auto-play dealer turn (防止雙重執行)
  useEffect(() => {
    if (state.phase === 'dealer_turn' &&
        state.dealerHand.length > 0 &&
        !dealerPlayingRef.current) {
      dealerPlayingRef.current = true;
      playDealerHand();
    }
  }, [state.phase, state.dealerHand.length, playDealerHand]);

  // Seats sitting before the player act first - after the insurance decision,
  // before the player has to choose
  useEffect(() => {
    if (state.phase !== 'player_turn') {
      seatsBeforePlayerRef.current = false;
      return;
    }
    if (seatsBeforePlayerRef.current) return;
    if (isInsuranceDecisionPending(state)) return;

    const seatsBefore = getComputerSeatsBeforePlayer(state);
    if (!hasPendingSeats(state.computerPlayers, seatsBefore)) return;

    seatsBeforePlayerRef.current = true;
    playSeatsBeforePlayer();
  }, [state, playSeatsBeforePlayer]);

  // 新回合開始時重設 ref
  useEffect(() => {
    if (state.phase === 'betting') {
      dealerPlayingRef.current = false;
    }
  }, [state.phase]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: `linear-gradient(135deg, ${theme.colors.slate[800]} 0%, ${theme.colors.slate[900]} 100%)`,
        color: theme.colors.text.primary,
        padding: theme.spacing.lg,
        fontFamily: theme.typography.fontFamily.base,
      }}
    >
      {/* Header - Unified Card Layout */}
      <HeaderCard
        countingContent={<CompactCountDisplay />}
        titleContent={
          <>
            <h1 style={{ margin: 0, fontSize: theme.typography.fontSize['3xl'], color: theme.colors.warning, fontWeight: theme.typography.fontWeight.bold, lineHeight: 1 }}>
              {t('common:title')}
            </h1>
            <div style={{ display: 'flex', justifyContent: 'center', gap: theme.spacing.md, fontSize: theme.typography.fontSize.base }}>
              <div>
                {t('common:balance')}: <span style={{ color: theme.colors.success, fontWeight: theme.typography.fontWeight.bold }}>${formatMoney(state.balance)}</span>
              </div>
              {state.currentBet > 0 && (
                <div>
                  {t('common:bet')}: <span style={{ color: theme.colors.warning, fontWeight: theme.typography.fontWeight.bold }}>${formatMoney(state.currentBet)}</span>
                </div>
              )}
            </div>
          </>
        }
        controlsContent={
          <>
            <CompactStatsDisplay />
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowBalanceChart(true)}
            >
              📊 {t('common:viewChart')}
            </Button>
            <Button variant="info" size="sm" onClick={() => setShowSimulator(true)}>
              {t('simulator:open')}
            </Button>
            <LanguageSwitcher />
          </>
        }
      />

      {showSimulator && (
        <Suspense fallback={null}>
          <Simulator systemId={state.countingSystem.id} onClose={() => setShowSimulator(false)} />
        </Suspense>
      )}

      {/* Game Layout with Panels */}
      <GameLayout
        leftPanel={<StrategyPanel />}
        rightPanel={<RulesPanel />}
      >
        <ErrorBoundary>
          {/* Main Game Area - Fixed height container */}
          <div style={{
            // The row of computer seats needs its own space on top of the
            // dealer / hint / player layout
            height:
              state.computerPlayers.length > 0 || state.playerSpots > 1 ? '700px' : '600px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Dealer Area */}
            {state.dealerHand.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <DealerHand cards={state.dealerHand} hideHoleCard={state.dealerHoleCardHidden} />
              </div>
            )}

            {/* The table, in seat order - the player's own slot is marked so the
                position (and therefore who acts before them) is visible */}
            {(state.computerPlayers.length > 0 || state.playerSpots > 1) && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'flex-start',
                  marginTop: theme.spacing.sm,
                }}
              >
                {getSeatOrder(state).map((seat, position) =>
                  seat.kind === 'player' ? (
                    <div
                      key={`player-spot-${seat.spot}`}
                      style={{
                        width: `${seatWidth}px`,
                        margin: '0 4px',
                        padding: '6px 8px',
                        border: `1px dashed ${theme.colors.warning}`,
                        borderRadius: theme.borderRadius.md,
                        color: theme.colors.warning,
                        fontSize: theme.typography.fontSize.xs,
                        fontWeight: theme.typography.fontWeight.bold,
                        textAlign: 'center',
                        alignSelf: 'stretch',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        lineHeight: 1.6,
                      }}
                    >
                      {t('common:seatLabel', { seat: position + 1 })}
                      <br />
                      {t('common:yourSeat')}
                    </div>
                  ) : (
                    <ComputerPlayerHand
                      key={state.computerPlayers[seat.index].id}
                      player={state.computerPlayers[seat.index]}
                      seatNumber={position + 1}
                      width={seatWidth}
                    />
                  )
                )}
              </div>
            )}

            {/* Strategy Hint */}
            <StrategyHint />

            {/* Player Hands - several spots plus splits can add up, so this row
                scrolls rather than wrapping out of the fixed-height table */}
            {state.hands.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: state.hands.length > 3 ? 'flex-start' : 'center',
                  overflowX: 'auto',
                  paddingBottom: '4px',
                }}
              >
                {state.hands.map((hand, index) => (
                  <PlayerHand
                    key={hand.id}
                    hand={hand}
                    isActive={index === state.activeHandIndex && state.phase === 'player_turn'}
                    seatLabel={
                      state.playerSpots > 1
                        ? t('common:seatLabel', { seat: spotSeatNumber(hand.spotIndex) })
                        : undefined
                    }
                    compact={state.hands.length > 2}
                  />
                ))}
              </div>
            )}

            {/* Betting Controls - Chip selection - Fills remaining space */}
            {state.phase === 'betting' && state.playerSeated && (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BettingControls selectedChip={selectedChip} onChipSelect={setSelectedChip} />
              </div>
            )}
          </div>

        {/* Message Display - Fixed height */}
        <div
          style={{
            textAlign: 'center',
            fontSize: theme.typography.fontSize.xl,
            fontWeight: theme.typography.fontWeight.bold,
            color: theme.colors.warning,
            marginBottom: theme.spacing.lg,
            minHeight: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {state.message ? (
            state.message === 'dealerStands'
              ? t('game:dealerStandsWith', { value: state.dealerValue })
              : t(`game:${state.message}`)
          ) : ''}
        </div>

          {/* Unified Action & Control Buttons - All buttons in one row */}
        <div style={{ textAlign: 'center', marginTop: theme.spacing.lg, minHeight: '60px' }}>
          <div style={{ display: 'flex', gap: theme.spacing.sm, justifyContent: 'center', flexWrap: 'wrap' }}>
            {/* Action Buttons */}
            <ActionButtons />

            {/* Control Buttons - Conditionally rendered based on phase */}
            {state.phase === 'betting' && state.playerSeated && state.currentBet > 0 && (
              <>
                <Button
                  variant="success"
                  size="md"
                  onClick={dealCards}
                >
                  {t('common:dealCards')}
                </Button>
                <Button
                  variant="danger"
                  size="md"
                  onClick={() => dispatch({ type: 'CLEAR_BET' })}
                >
                  {t('common:clearBet')}
                </Button>
              </>
            )}
            {/* Watching: deal a round to the other seats and keep counting */}
            {state.phase === 'betting' && !state.playerSeated && (
              <Button
                variant="secondary"
                size="md"
                onClick={dealCards}
                disabled={state.computerPlayers.length === 0}
              >
                👀 {t('common:dealObserveRound')}
              </Button>
            )}
            {state.phase === 'resolution' && (
              <Button
                variant="success"
                size="md"
                onClick={newRound}
              >
                {t('common:newRound')}
              </Button>
            )}
          </div>
        </div>

        {/* AI Control Panel */}
        <AIControlPanel />

        {/* Game Controls */}
        <div style={{ textAlign: 'center', marginTop: theme.spacing['2xl'] }}>
          <div style={{ display: 'inline-flex', gap: theme.spacing.sm, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button
              variant={state.showStrategyHint ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => dispatch({ type: 'TOGGLE_STRATEGY_HINT' })}
            >
              {state.showStrategyHint ? t('common:hide') : t('common:show')} {t('game:strategyHints')}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => dispatch({ type: 'RESET_GAME' })}
            >
              {t('common:resetGame')}
            </Button>
          </div>

          <div style={{ marginTop: theme.spacing.md }}>
            <TableControls />
          </div>
        </div>

        {/* Game Info */}
        <div style={{ textAlign: 'center', marginTop: theme.spacing['2xl'], color: theme.colors.text.tertiary, fontSize: theme.typography.fontSize.sm }}>
          <div>{t('game:rules')}: {state.rules.dealerHitsSoft17 ? 'H17' : 'S17'} | {t('game:blackjackPays')} {state.rules.blackjackPayout === 1.5 ? '3:2' : '6:5'}</div>
          <div>{t('game:decks')}: {state.rules.deckCount} | {t('game:penetration')}: {(state.rules.penetration * 100).toFixed(0)}%</div>
        </div>
      </ErrorBoundary>
      </GameLayout>

      {/* Balance Chart Modal */}
      <BalanceChartModal
        isOpen={showBalanceChart}
        onClose={() => setShowBalanceChart(false)}
        balanceHistory={state.balanceHistory}
        currentBalance={state.balance}
      />
    </div>
  );
}
