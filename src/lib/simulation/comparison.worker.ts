import { compare, Settings, WorkerMessage } from './comparison';
import { referenceRounds } from './headless';

const send = (message: WorkerMessage) => self.postMessage(message);

self.onmessage = (event: MessageEvent<Settings>) => {
  try {
    const result = compare(event.data, referenceRounds, percent => send({ type: 'progress', percent }));
    send({ type: 'complete', result });
  } catch {
    send({ type: 'error' });
  }
};
