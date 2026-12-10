import { useMemo, useState } from 'react';
import {
  getBaseAnalytics,
  getCriticalStageAlerts,
  getDashboard,
  getTrends,
} from '@zerorez/shared';
import { Link } from 'react-router-dom';
import { AlertsBanner } from '../components/AlertsBanner';
import { QueryState } from '../components/QueryState';
import { SegmentStageBars, StageStack } from '../components/StageStack';
import { TrendsChart } from '../components/TrendsChart';
import { useData } from '../data/DataContext';
import { useSegment } from '../hooks/useSegment';
import {
  formatMoney0,
  formatPercent,
  pluralizeAccounts,
} from '../lib/format';

export function DashboardPage() {
  const [segment] = useSegment();
  const { state, ready, revision } = useData();
  const [openBase, setOpenBase] = useState<string | null>(null);
  void revision;

  const data = ready ? getDashboard(state, segment) : null;
  // Trend always uses All accounts — snapshots are not split by segment filter.
  const trends = ready ? getTrends(state, 'all') : null;
  const alerts = ready ? getCriticalStageAlerts(state, segment) : null;

  const openDetail = useMemo(() => {
    if (!ready || !openBase) return null;
    try {
      return getBaseAnalytics(state, openBase, 'all');
    } catch {
      return null;
    }
  }, [ready, openBase, state, revision]);

  const isEmpty =
    !!data &&
    data.kpis.overdueAccounts === 0 &&
    data.kpis.overdueAmount === 0 &&
    !data.cutoffDate;

  const ranked = data
    ? [...data.bases].sort((a, b) => b.overdueAmount - a.overdueAmount)
    : [];
  const maxBase = ranked.find((b) => b.overdueAmount > 0)?.overdueAmount || 1;

  return (
    <QueryState
      isLoading={!ready}
      isError={false}
      error={null}
      isEmpty={isEmpty}
      emptyTitle="No data loaded"
      emptyMessage="Go to Upload data and upload a collections Excel file. Once saved, every viewer of this link will see the same shared snapshot."
    >
      {data ? (
        <>
          <AlertsBanner data={alerts ?? undefined} />

          <div className="kpis">
            <div className="kpi">
              <div className="l">Total past-due</div>
              <div className="v">{formatMoney0(data.kpis.overdueAmount)}</div>
              <div className="n">
                {pluralizeAccounts(data.kpis.overdueAccounts)}
                {data.kpis.overdueAccounts > 0
                  ? ` · avg ${formatMoney0(data.kpis.averagePerAccount)}`
                  : ''}
              </div>
            </div>
            <div className="kpi alert">
              <div className="l">Critical · 61+ days</div>
              <div className="v">{formatMoney0(data.kpis.over45Amount)}</div>
              <div className="n">
                {formatPercent(data.kpis.over45Share)} of portfolio ·{' '}
                {pluralizeAccounts(data.stages.find((s) => s.id === 5)?.accounts ?? 0)}
              </div>
            </div>
            <div className="kpi mint">
              <div className="l">Highest-balance base</div>
              <div className="v">{data.kpis.highestBase?.name ?? '—'}</div>
              <div className="n">
                {data.kpis.highestBase
                  ? `${formatMoney0(data.kpis.highestBase.amount)} · ${formatPercent(data.kpis.highestBase.share)} of total`
                  : 'No past-due bases'}
              </div>
            </div>
            <div className="kpi orange">
              <div className="l">Early stage · 1–15 days</div>
              <div className="v">{formatMoney0(data.kpis.earlyStageAmount)}</div>
              <div className="n">
                {formatPercent(data.kpis.earlyStageShare)} ·{' '}
                {pluralizeAccounts(data.kpis.earlyStageAccounts)}
              </div>
            </div>
          </div>

          <TrendsChart points={trends?.points ?? []} />

          <div className="sec">
            <h2>Delinquency by Stage</h2>
            <div className="sub">Share of the past-due balance</div>
            <StageStack stages={data.stages} />
          </div>

          <div className="two">
            <div>
              <h2>Balance by Base</h2>
              <div className="sub" style={{ marginBottom: 18 }}>
                Coloured by delinquency stage
              </div>
              {ranked
                .filter((b) => b.overdueAmount > 0)
                .map((base) => {
                  const total = base.overdueAmount || 1;
                  return (
                    <Link
                      key={base.id}
                      className="bc"
                      to={`/bases/${encodeURIComponent(base.id)}`}
                    >
                      <span>{base.name}</span>
                      <div
                        className="mini"
                        style={{
                          width: `${Math.max((base.overdueAmount / maxBase) * 100, 3)}%`,
                          height: 8,
                        }}
                      >
                        {base.stages.map((st) => (
                          <div
                            key={st.id}
                            style={{
                              width: `${(st.amount / total) * 100}%`,
                              background: st.color,
                            }}
                          />
                        ))}
                      </div>
                      <b>{formatMoney0(base.overdueAmount)}</b>
                    </Link>
                  );
                })}
            </div>
            <div>
              <h2>Key Insights</h2>
              <div style={{ height: 14 }} />
              <ul className="ins">
                {data.insights.map((line, i) => (
                  <li key={i}>
                    <em>{line.emphasize}</em>
                    {line.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="sec">
            <h2>Detail by Base</h2>
            <div className="sub" style={{ marginBottom: 22 }}>
              Select a base to reveal its full breakdown
            </div>
            <div className="cols">
              <span>Base</span>
              <span>Stage mix</span>
              <span>Accounts</span>
              <span>Amount</span>
              <span />
            </div>
            {ranked.map((base) => {
              const total = base.overdueAmount;
              const isOpen = openBase === base.id;
              return (
                <div key={base.id} className={`base-row${isOpen ? ' open' : ''}`}>
                  <button
                    type="button"
                    className="hd-row"
                    aria-expanded={isOpen}
                    onClick={() => setOpenBase(isOpen ? null : base.id)}
                  >
                    <span className="nm">{base.name}</span>
                    <div className="mini lab">
                      {total > 0
                        ? base.stages.map((st) => {
                            const share = st.amount / total;
                            return (
                              <div
                                key={st.id}
                                className={st.id > 3 ? 'lt' : undefined}
                                title={`${st.label} · ${formatMoney0(st.amount)} · ${pluralizeAccounts(st.accounts)}`}
                                style={{
                                  width: `${share * 100}%`,
                                  background: st.color,
                                }}
                              >
                                {share >= 0.08
                                  ? formatPercent(share).replace('.0%', '%')
                                  : ''}
                              </div>
                            );
                          })
                        : null}
                    </div>
                    <span className="t">{base.overdueAccounts}</span>
                    <span className="t">{formatMoney0(base.overdueAmount)}</span>
                    <span className="chev">›</span>
                  </button>
                  {isOpen ? (
                    <div className="det">
                      <div className="tiles">
                        {base.stages.map((st) => (
                          <div
                            key={st.id}
                            className="tile"
                            style={{ borderColor: st.color }}
                          >
                            <small>{st.label}</small>
                            <b>{formatMoney0(st.amount)}</b>
                            <small>{pluralizeAccounts(st.accounts)}</small>
                          </div>
                        ))}
                      </div>
                      {segment === 'all' && openDetail?.base.id === base.id ? (
                        <div className="split">
                          <div>
                            <h3>
                              Commercial ·{' '}
                              {formatMoney0(openDetail.bySegment.C.overdueAmount)}
                              <small>
                                {pluralizeAccounts(openDetail.bySegment.C.overdueAccounts)}
                              </small>
                            </h3>
                            <SegmentStageBars stages={openDetail.bySegment.C.stages} />
                          </div>
                          <div>
                            <h3>
                              Residential ·{' '}
                              {formatMoney0(openDetail.bySegment.R.overdueAmount)}
                              <small>
                                {pluralizeAccounts(openDetail.bySegment.R.overdueAccounts)}
                              </small>
                            </h3>
                            <SegmentStageBars stages={openDetail.bySegment.R.stages} />
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
            <div className="note">
              Raleigh&apos;s commercial Over 60 balance may show a blank account count in the
              source dashboard sheet; counts here are derived from each base sheet via cutoff
              minus service date.
            </div>
          </div>
        </>
      ) : null}
    </QueryState>
  );
}
