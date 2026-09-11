/**
 * Front-end parity
 *
 * Does the AI in the browser play the same game as the headless simulation?
 *
 * Both sides get the same seeded shuffle. The front end is the real
 * GameProvider + GameBoard + AIControlPanel driven by fake timers, exactly as a
 * user would run it; the twin (helpers/frontendTwin.ts) is a headless loop that
 * follows the hook's own decision path. If they agree round for round, the
 * bankroll curve on screen is the one the measurements describe. Where they
 * part, the round number says why.
 */

import { useEffect } from 'react';
import { render, act, screen, fireEvent } from '@testing-library/react';
import { GameProvider, useGame } from '../context/GameContext';
import { GameBoard } from '../components/game/GameBoard';
import { getEffectiveCount } from '../context/gameSelectors';
import { ALL_COUNTING_SYSTEMS } from '../constants/countingSystems';
import { GameState } from '../types/game.types';
import { playHeadless, seedShuffles, RoundTrace } from './helpers/frontendTwin';

jest.mock('react-i18next', () => {
  const translation = {
    t: (key: string) => key,
    i18n: { language: 'en', changeLanguage: () => {} },
  };
  return { useTranslation: () => translation };
});

// Card.tsx reads import.meta.env, which CommonJS Jest cannot parse
jest.mock('../components/game/Card', () => ({
  Card: () => null,
}));

const SYSTEM_ID = 'felt';
const COMPUTER_SEATS = 1;
const ROUNDS = 1000;

// ---------------------------------------------------------------------------
// The real front end, driven by fake timers
// ---------------------------------------------------------------------------

let latest: GameState | null = null;
let latestDispatch: ((action: any) => void) | null = null;

function Probe() {
  const { state, dispatch } = useGame();
  useEffect(() => {
    latest = state;
    latestDispatch = dispatch;
  });
  return null;
}

async function playFrontend(seed: number, rounds: number): Promise<RoundTrace[]> {
  seedShuffles(seed);
  jest.useFakeTimers();
  latest = null;

  const ui = render(
    <GameProvider>
      <Probe />
      <GameBoard />
    </GameProvider>
  );

  // Table setup through the same reducer the UI dispatches to
  const system = ALL_COUNTING_SYSTEMS.find(s => s.id === SYSTEM_ID)!;
  act(() => latestDispatch!({ type: 'SET_COUNTING_SYSTEM', system }));
  act(() => latestDispatch!({ type: 'SET_COMPUTER_PLAYER_COUNT', count: COMPUTER_SEATS }));
  expect(latest!.countingSystem.id).toBe(SYSTEM_ID);
  expect(latest!.computerPlayers).toHaveLength(COMPUTER_SEATS);

  // Press the AI panel's play button, as the user does
  act(() => {
    fireEvent.click(screen.getByText('▶ play'));
  });

  const trace: RoundTrace[] = [];
  let round = 0;
  let lastPhase = latest!.phase;
  let countAtBet = getEffectiveCount(latest!);
  let betPlaced = 0;
  const speed = latest!.gameSpeed;

  // Tick until the requested number of rounds has been resolved
  let ticks = 0;
  while (round < rounds) {
    if (ticks++ > rounds * 400) {
      const buttons = Array.from(document.querySelectorAll('button')).map(b => b.textContent);
      throw new Error(
        `front end stalled at round ${round}, phase ${latest!.phase}, message ${latest!.message}\n` +
          `buttons: ${buttons.filter(t => /play|pause|stop/.test(t || '')).join(' | ')}\n` +
          `timers: ${jest.getTimerCount()}`
      );
    }
    act(() => {
      jest.advanceTimersByTime(speed);
    });
    const s = latest!;

    if (s.phase === 'betting') {
      // the last count seen before the deal is the one the bet was sized on
      countAtBet = getEffectiveCount(s);
      betPlaced = s.playerSeated ? s.currentBet : 0;
    }
    if (lastPhase !== 'resolution' && s.phase === 'resolution') {
      trace.push({
        round,
        seated: s.hands.length > 0,
        spots: s.hands.length > 0 ? s.playerSpots : 0,
        bet: s.hands.length > 0 ? betPlaced : 0,
        countAtBet,
        balanceAfter: s.balance,
        runningCountAfter: s.runningCount,
        handsPlayed: s.statistics.handsPlayed,
        totalWagered: s.statistics.totalWagered,
        totalWon: s.statistics.totalWon,
      });
      round++;
    }
    lastPhase = s.phase;
  }

  ui.unmount();
  jest.useRealTimers();
  return trace;
}

// ---------------------------------------------------------------------------

describe('Front-end parity with the headless simulation', () => {
  it('plays the same rounds, bets and outcomes from the same shuffle', async () => {
    const seed = 20260911;
    const headless = playHeadless(seed, ROUNDS);
    const frontend = await playFrontend(seed, ROUNDS);

    expect(frontend).toHaveLength(ROUNDS);

    const seated = frontend.filter(r => r.seated);
    const wagered = seated.reduce((sum, r) => sum + r.bet * r.spots, 0);
    // eslint-disable-next-line no-console
    console.log(
      `seed ${seed}: ${ROUNDS} rounds, ${seated.length} bet, ` +
        `$${wagered} staked, final balance $${frontend[ROUNDS - 1].balanceAfter} ` +
        `(headless $${headless[ROUNDS - 1].balanceAfter}), ` +
        `${frontend.filter(r => r.spots > 1).length} multi-spot rounds`
    );
    expect(seated.length).toBeGreaterThan(10);

    for (let i = 0; i < ROUNDS; i++) {
      const h = headless[i];
      const f = frontend[i];
      const where = `round ${i}\n headless: ${JSON.stringify(h)}\n frontend: ${JSON.stringify(f)}`;
      expect({ ...f, countAtBet: undefined }).toEqual({ ...h, countAtBet: undefined });
      if (f.seated) {
        expect(Math.abs(f.countAtBet - h.countAtBet)).toBeLessThan(1e-9);
      }
      if (f.balanceAfter !== h.balanceAfter) throw new Error(where);
    }
  }, 300_000);
});
