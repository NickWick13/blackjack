import { act, fireEvent, render, screen } from '@testing-library/react';
import i18n from '../i18n/config';
import Simulator from '../components/simulation/Simulator';
import { defaults, WorkerMessage } from '../lib/simulation/comparison';

const mockWorkers: {
  terminate: jest.Mock;
  postMessage: jest.Mock;
  onmessage: (event: { data: WorkerMessage }) => void;
}[] = [];

jest.mock('../lib/simulation/comparison.worker?worker', () => class {
  terminate = jest.fn();
  postMessage = jest.fn();
  onmessage!: (event: { data: WorkerMessage }) => void;
  constructor() { mockWorkers.push(this); }
}, { virtual: true });

beforeAll(async () => {
  await i18n.changeLanguage('en');
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});

it('limits the run, passes settings to the worker and ignores messages after cancellation', () => {
  const view = render(<Simulator systemId="hi-lo" onClose={jest.fn()} />);
  const rounds = screen.getByLabelText('Rounds per session');
  const run = () => screen.getByRole('button', { name: 'Run simulation' });
  fireEvent.change(rounds, { target: { value: '10001' } });
  expect(run()).toBeDisabled();
  fireEvent.change(rounds, { target: { value: '10000' } });
  fireEvent.click(run());
  const first = mockWorkers[0];
  expect(first.postMessage).toHaveBeenCalledWith({ ...defaults, rounds: 10000 });
  act(() => first.onmessage({ data: { type: 'progress', percent: 35 } }));
  expect(screen.getByText('Simulating 35%')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(first.terminate).toHaveBeenCalled();
  fireEvent.click(run());
  act(() => first.onmessage({ data: { type: 'error' } }));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(rounds).toBeDisabled();
  view.unmount();
  expect(mockWorkers[1].terminate).toHaveBeenCalled();
});

it('localizes simulator text and placeholders, including the Swedish language pack', () => {
  const en = i18n.getResourceBundle('en', 'simulator');
  const params = (s: string) => (s.match(/{{[^}]+}}/g) ?? []).sort();
  for (const locale of ['zh-TW', 'ko', 'fil', 'sv']) {
    const bundle = i18n.getResourceBundle(locale, 'simulator');
    for (const key of Object.keys(en)) {
      expect(bundle[key].trim()).not.toBe('');
      expect(params(bundle[key])).toEqual(params(en[key]));
    }
  }
});
