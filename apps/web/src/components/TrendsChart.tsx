import type { TrendPoint } from '@zerorez/shared';
import { formatMoney0, pluralizeAccounts, snapshotLabel } from '../lib/format';

type Props = {
  title?: string;
  subtitle?: string;
  points: TrendPoint[];
  /** When set, y-axis floor (prototype uses 450_000). */
  yMin?: number;
};

/** Area line chart of past-due amount across upload snapshots. */
export function TrendsChart({
  title = 'Portfolio Past-Due Trend',
  subtitle = 'All accounts · total past-due balance by snapshot',
  points,
  yMin = 450_000,
}: Props) {
  if (points.length === 0) {
    return (
      <div className="sec">
        <h2>{title}</h2>
        <div className="sub">{subtitle}</div>
        <p className="hint">Upload at least once to build a trend from snapshots.</p>
      </div>
    );
  }

  const width = 1000;
  const height = 250;
  const L = 64;
  const R = 24;
  const Tp = 16;
  const B = 20;
  const amounts = points.map((p) => p.overdueAmount);
  const dataMax = Math.max(...amounts, yMin + 1);
  const lo = Math.min(yMin, Math.min(...amounts));
  const hi = Math.max(dataMax, lo + 1);
  const spanX = Math.max(points.length - 1, 1);

  const xAt = (i: number) => L + ((width - L - R) * i) / spanX;
  const yAt = (v: number) => Tp + (height - Tp - B) * (1 - (v - lo) / (hi - lo));

  const coords = points.map((p, i) => ({
    x: xAt(i),
    y: yAt(p.overdueAmount),
    point: p,
    i,
  }));

  const line = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const area =
    coords.length > 0
      ? `${line} L${coords[coords.length - 1]!.x.toFixed(1)} ${(height - B).toFixed(1)} L${coords[0]!.x.toFixed(1)} ${(height - B).toFixed(1)} Z`
      : '';

  const first = points[0]!;
  const last = points[points.length - 1]!;
  const delta = last.overdueAmount - first.overdueAmount;
  const deltaPct = first.overdueAmount > 0 ? (delta / first.overdueAmount) * 100 : 0;
  const badge = `${delta < 0 ? '▼' : '▲'} ${formatMoney0(Math.abs(delta))} (${Math.abs(deltaPct).toFixed(1)}%) since ${snapshotLabel(first.cutoffDate, first.uploadedAt, 0, false)}`;

  const ticks: number[] = [];
  const step = Math.round((hi - lo) / 3 / 50_000) * 50_000 || 50_000;
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    ticks.push(v);
  }
  if (ticks.length === 0) ticks.push(lo, hi);

  const snapPoints = points.slice(-4);

  return (
    <div className="sec">
      <div className="trh">
        <div>
          <h2>{title}</h2>
          <div className="sub" style={{ margin: 0 }}>
            {subtitle}
          </div>
        </div>
        {points.length >= 2 ? (
          <div className={`badge${delta > 0 ? ' up' : ''}`}>{badge}</div>
        ) : null}
      </div>
      <svg
        className="trend-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#009be5" stopOpacity="0.28" />
            <stop offset="1" stopColor="#009be5" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line className="gl" x1={L} x2={width - R} y1={yAt(v)} y2={yAt(v)} />
            <text x={L - 10} y={yAt(v) + 4} textAnchor="end">
              {v >= 1000 ? `$${Math.round(v / 1000)}k` : formatMoney0(v)}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#trendFill)" />
        <path
          d={line}
          fill="none"
          stroke="#009be5"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {coords.map((c) => {
          const isLatest = c.i === coords.length - 1;
          return (
            <circle
              key={c.point.uploadId}
              cx={c.x}
              cy={c.y}
              r={8}
              fill={isLatest ? '#4cc38a' : '#fff'}
              stroke="#009be5"
              strokeWidth={3.5}
            >
              <title>
                {snapshotLabel(c.point.cutoffDate, c.point.uploadedAt, c.i, isLatest)} ·{' '}
                {formatMoney0(c.point.overdueAmount)} ·{' '}
                {pluralizeAccounts(c.point.overdueAccounts)}
              </title>
            </circle>
          );
        })}
      </svg>
      <div className="snaps">
        {snapPoints.map((p, i) => {
          const globalIndex = points.length - snapPoints.length + i;
          const isLatest = i === snapPoints.length - 1;
          return (
            <div key={p.uploadId} className={`snap${isLatest ? ' last' : ''}`}>
              <small>
                {snapshotLabel(p.cutoffDate, p.uploadedAt, globalIndex, isLatest)}
              </small>
              <b>{formatMoney0(p.overdueAmount)}</b>
              <span>{pluralizeAccounts(p.overdueAccounts)}</span>
            </div>
          );
        })}
      </div>
      {lo > 0 ? (
        <div className="note">
          Chart axis starts at {formatMoney0(lo)} to make changes easier to see.
        </div>
      ) : null}
    </div>
  );
}
