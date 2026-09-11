import { useTranslation } from 'react-i18next';
import { useGame } from '../../context/GameContext';
import { useGameLogic } from '../../hooks/useGameLogic';
import { useAIPlayer } from '../../hooks/useAIPlayer';
import { MAX_COMPUTER_PLAYERS, MAX_PLAYER_SPOTS } from '../../constants/gameDefaults';
import { Button } from '../common/Button';
import { theme } from '../../styles';
import { canJoinTable, canLeaveTable } from '../../context/gameSelectors';

/**
 * Table-level controls: leave for a freshly shuffled shoe, and choose how many
 * computer-controlled seats share the table.
 *
 * Both only apply between rounds - you cannot change tables or add a player
 * mid-hand.
 */
export function TableControls() {
  const { t } = useTranslation(['common', 'game']);
  const { state } = useGame();
  const {
    changeTable,
    setComputerPlayerCount,
    sitIn,
    sitOut,
    setPlayerSeatIndex,
    setPlayerSpots,
  } = useGameLogic();
  const { aiState } = useAIPlayer();

  const isAIPlaying = aiState.isEnabled && aiState.isPlaying;
  // Between rounds only - a settled round counts, so you can walk away without
  // having to start the next one first
  const isBetweenRounds = state.phase === 'betting' || state.phase === 'resolution';
  const canChange = isBetweenRounds && !isAIPlaying;
  const seatCount = state.computerPlayers.length;

  const seatButtonStyle = (selected: boolean) => ({
    minWidth: '32px',
    padding: '4px 8px',
    borderRadius: theme.borderRadius.sm,
    border: selected
      ? `2px solid ${theme.colors.warning}`
      : `1px solid ${theme.colors.text.tertiary}`,
    backgroundColor: selected ? 'rgba(251, 191, 36, 0.15)' : 'transparent',
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeight.bold,
    fontSize: theme.typography.fontSize.sm,
    cursor: canChange ? 'pointer' : 'not-allowed',
    opacity: canChange ? 1 : 0.5,
  });

  // One position per computer seat, plus the one the player would occupy
  const seatPositions = Array.from({ length: seatCount + 1 }, (_, i) => i);

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: theme.spacing.md,
        flexWrap: 'wrap',
        justifyContent: 'center',
      }}
    >
      <Button
        variant={state.playerSeated ? 'secondary' : 'success'}
        size="sm"
        onClick={state.playerSeated ? sitOut : sitIn}
        // A table that bars mid-shoe entry closes a shoe in play to newcomers,
        // and offers no watching either - there would be no way back in
        disabled={
          !canChange ||
          (state.playerSeated ? !canLeaveTable(state) : !canJoinTable(state))
        }
        title={
          state.playerSeated
            ? !canLeaveTable(state) ? t('game:noWatchingHere') : undefined
            : !canJoinTable(state) ? t('game:noMidShoeEntry') : undefined
        }
      >
        {state.playerSeated ? `👀 ${t('common:sitOut')}` : `🪑 ${t('common:sitIn')}`}
      </Button>

      <Button variant="secondary" size="sm" onClick={changeTable} disabled={!canChange}>
        🔄 {t('common:changeTable')}
      </Button>

      <div style={{ display: 'inline-flex', alignItems: 'center', gap: theme.spacing.xs }}>
        <span
          style={{
            fontSize: theme.typography.fontSize.sm,
            color: theme.colors.text.secondary,
          }}
        >
          {t('common:otherPlayers')}:
        </span>
        {Array.from({ length: MAX_COMPUTER_PLAYERS + 1 }, (_, count) => (
          <button
            key={count}
            style={seatButtonStyle(seatCount === count)}
            disabled={!canChange}
            onClick={() => setComputerPlayerCount(count)}
            aria-pressed={seatCount === count}
          >
            {count}
          </button>
        ))}
      </div>

      {/* Betting spots: consecutive boxes, one hand and one bet each */}
      {state.playerSeated && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: theme.spacing.xs }}>
          <span
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.colors.text.secondary,
            }}
          >
            {t('common:playerSpots')}:
          </span>
          {Array.from({ length: MAX_PLAYER_SPOTS }, (_, i) => i + 1).map(count => (
            <button
              key={count}
              style={seatButtonStyle(state.playerSpots === count)}
              disabled={!canChange}
              onClick={() => setPlayerSpots(count)}
              aria-pressed={state.playerSpots === count}
            >
              {count}
            </button>
          ))}
        </div>
      )}

      {/* Where to sit: seats before the player act first, so their cards are
          already face up when the player has to decide */}
      {state.playerSeated && seatCount > 0 && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: theme.spacing.xs }}>
          <span
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.colors.text.secondary,
            }}
          >
            {t('common:seatPosition')}:
          </span>
          {seatPositions.map(position => (
            <button
              key={position}
              style={seatButtonStyle(state.playerSeatIndex === position)}
              disabled={!canChange}
              onClick={() => setPlayerSeatIndex(position)}
              aria-pressed={state.playerSeatIndex === position}
              title={t('common:seatPositionHint', { before: position, after: seatCount - position })}
            >
              {position + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
