import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { ComputerPlayer } from '../../types/game.types';
import { DISPLAY_CARD_WIDTH, DISPLAY_CARD_HEIGHT } from '../../constants/cardSprites';
import { Card } from './Card';
import { theme } from '../../styles';

/** Computer seats are drawn at half size - they are there to be counted, not admired */
const SCALE = 0.5;
const CARD_W = DISPLAY_CARD_WIDTH * SCALE;
const CARD_H = DISPLAY_CARD_HEIGHT * SCALE;
interface ComputerPlayerHandProps {
  player: ComputerPlayer;
  /** Position at the table, 1-based - counts the player's own spots too */
  seatNumber: number;
  /** Slot width, which shrinks as more boxes share the table */
  width: number;
}

/**
 * A computer-controlled seat.
 *
 * Cards are fanned rather than laid out end to end, so a seat that hits four or
 * five times still occupies one fixed-width slot and the table does not reflow
 * mid-round.
 */
export const ComputerPlayerHand = memo(function ComputerPlayerHand({
  player,
  seatNumber,
  width,
}: ComputerPlayerHandProps) {
  const { t } = useTranslation(['common', 'hand']);
  const innerWidth = width - 16;

  // Only finished, notable outcomes get a badge - a plain stand just shows its
  // total. The money-bearing strings (win/surrender amounts) do not apply here:
  // these seats have no chips.
  //
  // The badge is the standard short form (BJ / X / SU) because a full table
  // squeezes these boxes down to about 70px; the full word is on hover.
  const statusBadge = (status: string) => {
    if (status === 'bust') return { short: '✗', full: t('hand:bust') };
    if (status === 'blackjack') return { short: 'BJ', full: t('hand:blackjack') };
    if (status === 'surrender') return { short: 'SU', full: t('hand:surrendered') };
    return null;
  };

  const statusColor = (status: string) => {
    if (status === 'bust') return theme.colors.danger;
    if (status === 'blackjack') return theme.colors.success;
    if (status === 'surrender') return theme.colors.text.tertiary;
    return theme.colors.text.secondary;
  };

  return (
    <div
      style={{
        border: `1px solid ${theme.colors.slate[700]}`,
        borderRadius: theme.borderRadius.md,
        padding: '6px 8px',
        margin: '0 4px',
        backgroundColor: 'rgba(0, 0, 0, 0.25)',
        width: `${width}px`,
        opacity: 0.85,
      }}
    >
      <div
        style={{
          fontSize: theme.typography.fontSize.xs,
          color: theme.colors.text.tertiary,
          marginBottom: '2px',
          fontWeight: theme.typography.fontWeight.bold,
        }}
      >
        {t('common:seatLabel', { seat: seatNumber })}
      </div>

      {player.hands.length === 0 ? (
        <div
          style={{
            height: `${CARD_H}px`,
            fontSize: theme.typography.fontSize.xs,
            color: theme.colors.text.tertiary,
          }}
        >
          {t('common:waitingForDeal')}
        </div>
      ) : (
        player.hands.map((hand, handIndex) => {
          // Fan the cards, tightening the overlap as the hand grows
          const step =
            hand.cards.length > 1
              ? Math.min(CARD_W * 0.62, (innerWidth - CARD_W) / (hand.cards.length - 1))
              : 0;

          return (
            <div key={handIndex} style={{ marginBottom: '2px' }}>
              <div style={{ display: 'flex', height: `${CARD_H}px`, overflow: 'hidden' }}>
                {hand.cards.map((card, cardIndex) => (
                  <div
                    key={`${card.rank}-${card.suit}-${cardIndex}`}
                    style={{
                      width: cardIndex === hand.cards.length - 1 ? `${CARD_W}px` : `${step}px`,
                      height: `${CARD_H}px`,
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: `-${4 * SCALE}px`,
                        transform: `scale(${SCALE})`,
                        transformOrigin: 'top left',
                      }}
                    >
                      <Card card={card} />
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  fontSize: theme.typography.fontSize.xs,
                  color: statusColor(hand.status),
                  fontWeight: theme.typography.fontWeight.bold,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                }}
                title={statusBadge(hand.status)?.full}
              >
                {hand.value}
                {statusBadge(hand.status) && (
                  <span style={{ marginLeft: '4px' }}>{statusBadge(hand.status)!.short}</span>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
});
