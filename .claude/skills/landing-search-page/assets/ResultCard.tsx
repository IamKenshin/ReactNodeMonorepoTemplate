import type { ItemDetail } from './api.ts';

// Adapt: fields, labels, units and number formats. Layout: title top center, one big primary
// figure in the middle, two to four small stat tiles below.
const statFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const primaryFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });

function Stat({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return (
    <div className="stat">
      <span className="stat-value">
        {value === null ? '—' : `${statFormat.format(value)}${unit ? ` ${unit}` : ''}`}
      </span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export function ResultCard({ item }: { item: ItemDetail }) {
  return (
    <article className="result-card" aria-labelledby="result-title">
      <h2 id="result-title" className="result-title">
        {item.title}
      </h2>
      {item.subtitle && <p className="result-subtitle">{item.subtitle}</p>}

      {item.primary ? (
        <div className="primary">
          <span className="primary-value">{primaryFormat.format(item.primary.value)}</span>
          <span className="primary-unit">{item.primary.unit}</span>
        </div>
      ) : (
        // A short muted phrase, not a big colored dash, which reads like a rendering glitch.
        <p className="primary primary-missing">No data</p>
      )}
      <p className="primary-caption">per unit</p>

      <div className="stats">
        {item.stats.map((s) => (
          <Stat key={s.label} {...s} />
        ))}
      </div>
    </article>
  );
}
