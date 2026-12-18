// Only the front-end parity test replaces the browser's shuffle source.
// The production game uses crypto, the simulator injects its own seeded stream.
import { mulberry32 } from '../../lib/simulation/headless';

export { mulberry32, playHeadless } from '../../lib/simulation/headless';
export type { RoundTrace, TwinOptions } from '../../lib/simulation/headless';

export function seedShuffles(seed: number) {
  const next = mulberry32(seed);
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      getRandomValues: (buffer: Uint32Array) => {
        for (let i = 0; i < buffer.length; i++) buffer[i] = next();
        return buffer;
      },
    },
  });
}
