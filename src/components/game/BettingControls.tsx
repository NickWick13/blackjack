import { useTranslation } from 'react-i18next';
import { useGame } from '../../context/GameContext';
import { useAIPlayer } from '../../hooks/useAIPlayer';
import { theme, textStyles, getChipColor, getOpacity, getCursor } from '../../styles';
import { formatMoney } from '../../lib/utils/formatMoney';

const CHIP_VALUES = [25, 50, 100, 250, 500];

interface BettingControlsProps {
  selectedChip: number;
  onChipSelect: (value: number) => void;
}

export function BettingControls({ selectedChip, onChipSelect }: BettingControlsProps) {
  const { t } = useTranslation(['betting', 'common']);
  const { state, dispatch } = useGame();
  const { aiState } = useAIPlayer();

  // Disable all betting controls when AI is playing
  const isAIPlaying = aiState.isEnabled && aiState.isPlaying;

  const addBet = (amount: number) => {
    // Every spot carries this bet, so the whole block has to be affordable
    if (state.balance >= (state.currentBet + amount) * state.playerSpots) {
      dispatch({ type: 'PLACE_BET', amount: state.currentBet + amount });
    }
  };

  const chipStyle = (value: number) => ({
    width: '60px',
    height: '60px',
    borderRadius: theme.borderRadius.full,
    border: selectedChip === value
      ? `3px solid ${theme.colors.warning}`
      : `2px solid ${theme.colors.text.secondary}`,
    backgroundColor: getChipColor(value),
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeight.bold,
    fontSize: theme.typography.fontSize.base,
    cursor: getCursor(isAIPlaying),
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: theme.shadows.md,
    transition: theme.transition.all,
    margin: theme.spacing.xs,
    opacity: getOpacity(isAIPlaying),
  });

  // Only render when in betting phase - no reserved space
  if (state.phase !== 'betting') {
    return null;
  }

  return (
    <div style={{
      textAlign: 'center',
      padding: theme.spacing.lg,
    }}>
      <div style={{ marginBottom: theme.spacing.md }}>
        <h3 style={{
          ...textStyles.heading.h3,
          color: theme.colors.text.secondary,
          marginBottom: theme.spacing.sm,
        }}>
          {t('betting:selectChipValue')}
        </h3>
        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap' }}>
          {CHIP_VALUES.map(value => (
            <div
              key={value}
              style={chipStyle(value)}
              onClick={() => {
                if (!isAIPlaying) {
                  onChipSelect(value);
                  addBet(value);
                }
              }}
            >
              ${value}
            </div>
          ))}
        </div>
      </div>

      <div style={{ margin: `${theme.spacing.md} 0` }}>
        <div style={{
          fontSize: theme.typography.fontSize.xl,
          color: theme.colors.text.secondary,
          marginBottom: theme.spacing.sm,
        }}>
          {t('common:currentBet')}: <span style={{
            color: theme.colors.warning,
            fontWeight: theme.typography.fontWeight.bold,
          }}>${formatMoney(state.currentBet)}</span>
          {state.playerSpots > 1 && (
            <span style={{ fontSize: theme.typography.fontSize.base, marginLeft: theme.spacing.sm }}>
              {t('betting:perSpotTotal', {
                spots: state.playerSpots,
                total: formatMoney(state.currentBet * state.playerSpots),
              })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
