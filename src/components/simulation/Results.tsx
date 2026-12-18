import { useTranslation } from 'react-i18next';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { asCsv, Comparison, strategies, Strategy } from '../../lib/simulation/comparison';

const lines = {
  flat: { color: '#cbd5e1', dash: '4 4', label: '' },
  quarter: { color: '#60d8c4', dash: '10 4', label: '¼ Kelly' },
  half: { color: '#68b8ff', dash: '', label: '½ Kelly' },
  threeQuarter: { color: '#dfabff', dash: '10 3 2 3', label: '¾ Kelly' },
  full: { color: '#ffb35c', dash: '3 3', label: '1× Kelly' },
};

function download(result: Comparison) {
  const blob = new Blob([asCsv(result)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'blackjack-' + result.settings.systemId + '-' + result.settings.seed + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Results({ result }: { result: Comparison }) {
  const { t, i18n } = useTranslation('simulator');
  const { settings, summaries, curve } = result;
  const { bankroll, sessions, rounds, seed } = settings;
  const label = (id: Strategy) => id === 'flat' ? t('flat') : lines[id].label;
  const dollars = new Intl.NumberFormat(i18n.language, {
    style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 0,
  });
  const pct = new Intl.NumberFormat(i18n.language, {
    style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1,
  });
  const n = (value: number) => value.toLocaleString(i18n.language, { maximumFractionDigits: 1 });

  if (summaries.every(row => !row.meanBets && !row.stops)) return <p role="status">{t('none')}</p>;

  return (
    <section>
      <div className="sim-actions">
        <h3 role="status">{t('summary', { sessions: n(sessions), rounds: n(rounds), seed })}</h3>
        <button type="button" onClick={() => download(result)}>{t('export')}</button>
      </div>
      <div className="sim-scroll" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {['strategy', 'end', 'growth', 'drawdown', 'played', 'profit', 'risk'].map(key =>
                <th scope="col" key={key}>{t(key)}{key === 'risk' && <small>{t('interval')}</small>}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {summaries.map(row => {
              const { strategy, stops, interval } = row;
              const { color, dash } = lines[strategy];
              return (
                <tr key={strategy}>
                  <th scope="row">
                    <svg aria-hidden="true" width="26" height="10">
                      <path d="M0 5H26" stroke={color} strokeWidth="3" strokeDasharray={dash} />
                    </svg>
                    {label(strategy)}
                  </th>
                  <td>{dollars.format(row.medianEnd)}</td>
                  <td>{pct.format(row.medianEnd / bankroll - 1)}</td>
                  <td>{pct.format(row.medianDrawdown)}</td>
                  <td>{n(row.meanBets)}</td>
                  <td>{pct.format(row.profitable / sessions)}</td>
                  <td>
                    {pct.format(stops / sessions)} ({stops}/{sessions})
                    <small>{pct.format(interval[0])} – {pct.format(interval[1])}</small>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h3>{t('curve')}</h3>
      <div className="sim-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={curve} margin={{ top: 6, right: 24, bottom: 0, left: 4 }}>
            <CartesianGrid stroke="#334155" vertical={false} />
            <XAxis dataKey="round" type="number" domain={[0, rounds]} allowDecimals={false}
              tickFormatter={n} minTickGap={32} stroke="#b3c2d6" />
            <YAxis domain={['auto', 'auto']} width={76} tickFormatter={n} stroke="#b3c2d6" />
            <ReferenceLine y={bankroll} stroke="#8091a6" strokeDasharray="2 4" />
            <Tooltip
              contentStyle={{ background: '#0f172a', borderColor: '#475569', borderRadius: 8 }}
              labelFormatter={value => t('round', { round: n(Number(value)) })}
              formatter={value => dollars.format(Number(value))}
            />
            {strategies.map(key => (
              <Line key={key} dataKey={key} type="linear" name={label(key)} dot={false}
                isAnimationActive={false} stroke={lines[key].color}
                strokeDasharray={lines[key].dash} strokeWidth={2} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
