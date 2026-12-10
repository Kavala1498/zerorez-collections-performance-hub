import type { StageBucket } from '@zerorez/shared';
import { formatMoney0, formatPercent, pluralizeAccounts } from '../lib/format';

type Props = {
  stages: StageBucket[];
  /** Hide percent labels under this share (default 0.04 for main bar). */
  hideLabelUnder?: number;
  /** When true, legend uses "{n} accounts · {action}" instead of "{pct} · {action}". */
  legendAccounts?: boolean;
};

export function StageStack({
  stages,
  hideLabelUnder = 0.04,
  legendAccounts = false,
}: Props) {
  const total = stages.reduce((s, x) => s + x.amount, 0) || 1;

  return (
    <>
      <div className="stage-bar" role="img" aria-label="Delinquency by stage">
        {stages.map((x) => {
          const share = x.amount / total;
          const lightText = x.id > 3;
          return (
            <div
              key={x.id}
              className={lightText ? 'lt' : undefined}
              title={`${x.label} · ${formatMoney0(x.amount)} · ${pluralizeAccounts(x.accounts)}`}
              style={{
                width: `${share * 100}%`,
                background: x.color,
              }}
            >
              {share >= hideLabelUnder ? formatPercent(share) : ''}
            </div>
          );
        })}
      </div>
      <div className="leg">
        {stages.map((x) => {
          const share = x.amount / total;
          return (
            <div key={x.id} style={{ borderColor: x.color }}>
              <span>
                <i className="dot" style={{ background: x.color }} />
                {x.label}
              </span>
              <b>{formatMoney0(x.amount)}</b>
              <small>
                {legendAccounts
                  ? `${pluralizeAccounts(x.accounts)} · ${x.responsibleAction}`
                  : `${formatPercent(share)} · ${x.responsibleAction}`}
              </small>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Compact horizontal bars for Commercial / Residential splits. */
export function SegmentStageBars({ stages }: { stages: StageBucket[] }) {
  const mx = Math.max(...stages.map((x) => x.amount), 1);
  return (
    <>
      {stages.map((x) => (
        <div className="hb" key={x.id}>
          <span>{x.label.replace(' DPD', '')}</span>
          <i
            style={{
              width: `${Math.max((x.amount / mx) * 100, 1.5)}%`,
              background: x.color,
            }}
          />
          <b>
            {formatMoney0(x.amount)} · {x.accounts}
          </b>
        </div>
      ))}
    </>
  );
}
