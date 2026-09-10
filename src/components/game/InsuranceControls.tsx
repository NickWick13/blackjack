import React from 'react';
import { useTranslation } from 'react-i18next';
import { useGame } from '../../context/GameContext';
import { Button } from '../common/Button';
import { isInsuranceDecisionPending, getTotalBet } from '../../context/gameSelectors';
import { formatMoney } from '../../lib/utils/formatMoney';

export function InsuranceControls() {
  const { t } = useTranslation('game');
  const { state, dispatch } = useGame();

  // Offered on a dealer Ace, before anyone has acted, once per round - and it
  // covers every spot the player is holding, not just the first one.
  if (!isInsuranceDecisionPending(state)) return null;

  // Insurance costs exactly half of everything on the table
  const insuranceCost = getTotalBet(state) / 2;
  const canAffordInsurance = state.balance >= insuranceCost;

  const handleTakeInsurance = () => {
    dispatch({ type: 'TAKE_INSURANCE' });
  };

  const handleDeclineInsurance = () => {
    dispatch({ type: 'DECLINE_INSURANCE' });
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: '#1e293b',
          border: '2px solid #fbbf24',
          borderRadius: '12px',
          padding: '24px',
          maxWidth: '400px',
          width: '90%',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
        }}
      >
        <h3
          style={{
            fontSize: '20px',
            fontWeight: 'bold',
            color: '#fbbf24',
            marginBottom: '12px',
            textAlign: 'center',
          }}
        >
          {t('insuranceOffered')}
        </h3>

        <div
          style={{
            fontSize: '14px',
            color: '#d1d5db',
            marginBottom: '16px',
            lineHeight: '1.5',
            textAlign: 'center',
          }}
        >
          <p style={{ marginBottom: '8px' }}>
            {t('insuranceCost')}: <strong style={{ color: '#fbbf24' }}>${formatMoney(insuranceCost)}</strong>
          </p>
          <p style={{ marginBottom: '8px' }}>
            {t('insurancePayout')}
          </p>
          <p style={{ fontSize: '12px', color: '#94a3b8' }}>
            {t('currentBalance')}: ${formatMoney(state.balance)}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <Button
            variant="danger"
            size="md"
            onClick={handleDeclineInsurance}
          >
            ✕ {t('decline')}
          </Button>
          <Button
            variant="warning"
            size="md"
            onClick={handleTakeInsurance}
            disabled={!canAffordInsurance}
          >
            ✓ {t('takeInsurance')} (${formatMoney(insuranceCost)})
          </Button>
        </div>

        {!canAffordInsurance && (
          <div
            style={{
              marginTop: '12px',
              padding: '8px',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#ef4444',
              textAlign: 'center',
            }}
          >
            {t('insufficientBalance')}
          </div>
        )}
      </div>
    </div>
  );
}
