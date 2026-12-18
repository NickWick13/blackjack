import { act, renderHook } from '@testing-library/react';
import { GameProvider, useGame } from '../context/GameContext';
import { useAIPlayer } from '../hooks/useAIPlayer';
import i18n from '../i18n/config';

it('keeps autoplay running on a language switch but pauses on a rule change', async () => {
  await i18n.changeLanguage('en');
  const { result } = renderHook(() => ({ ai: useAIPlayer(), game: useGame() }), {
    wrapper: GameProvider,
  });
  act(() => result.current.ai.startAI());
  await act(async () => { await i18n.changeLanguage('sv'); });
  expect(result.current.ai.aiState.isPlaying).toBe(true);

  const { rules } = result.current.game.state;
  act(() => result.current.game.dispatch({
    type: 'SET_RULES',
    rules: { ...rules, dealerHitsSoft17: !rules.dealerHitsSoft17 },
  }));
  expect(result.current.ai.aiState.isPlaying).toBe(false);
  expect(result.current.game.state.message).toBe('AI-spelaren pausades när reglerna ändrades');
});
