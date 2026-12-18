import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ALL_COUNTING_SYSTEMS, getCountingSystemById } from '../../constants/countingSystems';
import { DEFAULT_MIN_BET } from '../../constants/gameDefaults';
import {
  Comparison, defaults, MAX_BALANCE, MAX_ROUNDS, MAX_SEED, MAX_SESSIONS,
  Settings, validSettings, WorkerMessage,
} from '../../lib/simulation/comparison';
import ComparisonWorker from '../../lib/simulation/comparison.worker?worker';
import { Results } from './Results';

interface Props {
  systemId: string;
  onClose: () => void;
}

export default function Simulator({ systemId, onClose }: Props) {
  const { t, i18n } = useTranslation('simulator');
  const dialog = useRef<HTMLDialogElement>(null);
  const worker = useRef<Worker | null>(null);
  const [settings, setSettings] = useState<Settings>({ ...defaults, systemId });
  const [result, setResult] = useState<Comparison>();
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const running = progress !== null;
  const valid = validSettings(settings);
  const entry = getCountingSystemById(settings.systemId)!.betThresholds[1];

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => {
      worker.current?.terminate();
      worker.current = null;
      modal.close();
    };
  }, []);

  function cancel() {
    worker.current?.terminate();
    worker.current = null;
    setProgress(null);
  }

  function run() {
    if (!valid || worker.current) return;
    setFailed(false);
    setProgress(0);
    try {
      const current = new ComparisonWorker();
      worker.current = current;
      current.onerror = current.onmessageerror = () => {
        if (current !== worker.current) return;
        cancel();
        setFailed(true);
      };
      current.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
        if (current !== worker.current) return;
        if (data.type === 'progress') return setProgress(data.percent);
        cancel();
        if (data.type === 'complete') setResult(data.result);
        else setFailed(true);
      };
      current.postMessage(settings);
    } catch {
      cancel();
      setFailed(true);
    }
  }

  function numberField(key: 'bankroll' | 'sessions' | 'rounds' | 'seed', min: number, max: number) {
    return (
      <label>{t(key)}
        <input type="number" required min={min} max={max} step="1"
          value={Number.isNaN(settings[key]) ? '' : settings[key]}
          onChange={e => setSettings({ ...settings, [key]: e.target.valueAsNumber })} />
      </label>
    );
  }

  const total = settings.sessions * settings.rounds;
  const overLimit = total > MAX_ROUNDS;
  const changed = result && (Object.keys(settings) as (keyof Settings)[])
    .some(key => settings[key] !== result.settings[key]);

  return (
    <dialog ref={dialog} className="sim" aria-labelledby="sim-title" onCancel={onClose}>
      <header>
        <h2 id="sim-title">{t('title')}</h2>
        <button type="button" className="sim-close" onClick={onClose} aria-label={t('close')}>×</button>
      </header>
      <p>{t('intro')}</p>
      <form onSubmit={e => { e.preventDefault(); run(); }}>
        <fieldset disabled={running}>
          <label>{t('system')}
            <select value={settings.systemId} onChange={e => setSettings({ ...settings, systemId: e.target.value })}>
              {ALL_COUNTING_SYSTEMS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label>{t('mode')}
            <select value={settings.mode} onChange={e => setSettings({ ...settings, mode: e.target.value as Settings['mode'] })}>
              <option value="direct">{t('direct')}</option>
              <option value="spread">{t('spread')}</option>
            </select>
          </label>
          {numberField('bankroll', DEFAULT_MIN_BET, MAX_BALANCE)}
          {numberField('sessions', 1, MAX_SESSIONS)}
          {numberField('rounds', 1, MAX_ROUNDS)}
          {numberField('seed', 0, MAX_SEED)}
          <label className="sim-watch">
            <input type="checkbox" checked={settings.backCount}
              onChange={e => setSettings({ ...settings, backCount: e.target.checked })} />
            {t('backCount', { count: entry > 0 ? '+' + entry : entry })}
          </label>
          <span className="sim-rules">{t('rules')}</span>
        </fieldset>
        <div className="sim-actions">
          {running ? (
            <button type="button" key="cancel" onClick={cancel}>{t('cancel')}</button>
          ) : (
            <button type="submit" className="sim-run" key="run" disabled={overLimit}>{t('run')}</button>
          )}
          {running && <progress aria-label={t('run')} max={100} value={progress} />}
          <span role="status">{running ? t('progress', { percent: progress })
            : overLimit ? t('limit')
            : valid ? t('total', { total: total.toLocaleString(i18n.language) }) : ''}</span>
        </div>
      </form>
      {failed && <p role="alert">{t('error')}</p>}
      {changed && !running && <p role="status">{t('changed')}</p>}
      {result && !changed && !running && <Results result={result} />}
      <details>
        <summary>{t('method')}</summary>
        {['pairing', 'sizing', 'loss', 'uncertainty'].map(key => <p key={key}>{t(key)}</p>)}
      </details>
    </dialog>
  );
}
