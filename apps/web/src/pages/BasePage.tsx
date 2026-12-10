import {
  getBaseAnalytics,
  getCriticalStageAlerts,
  listBaseAccounts,
  type AccountWithStage,
} from '@zerorez/shared';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AccountEditForm } from '../components/AccountEditForm';
import { AlertsBanner } from '../components/AlertsBanner';
import { InsightsCard } from '../components/InsightsCard';
import { QueryState } from '../components/QueryState';
import { SegmentStageBars, StageStack } from '../components/StageStack';
import { useData } from '../data/DataContext';
import { useSegment } from '../hooks/useSegment';
import {
  accountSegmentLabel,
  formatMoney,
  formatMoney0,
  formatPercent,
  pluralizeAccounts,
} from '../lib/format';

export function BasePage() {
  const { id = '' } = useParams();
  const [segment] = useSegment();
  const { state, ready, revision } = useData();
  const baseId = decodeURIComponent(id);
  const [editing, setEditing] = useState<AccountWithStage | null>(null);
  void revision;

  let data = null;
  let accountsList: AccountWithStage[] = [];
  let alerts = null;
  let loadError: Error | null = null;

  if (ready && baseId) {
    try {
      data = getBaseAnalytics(state, baseId, segment);
      accountsList = listBaseAccounts(state, baseId, segment).accounts;
      alerts = getCriticalStageAlerts(state, segment, baseId);
    } catch (err) {
      loadError = err instanceof Error ? err : new Error('Failed to load base');
    }
  }

  const openAccounts = accountsList.filter((a) => a.stage != null);
  const topAccounts = openAccounts.slice(0, 10);

  const isEmpty =
    !!data && data.kpis.overdueAccounts === 0 && data.kpis.overdueAmount === 0 && !data.cutoffDate;

  return (
    <QueryState
      isLoading={!ready}
      isError={!!loadError}
      error={loadError}
      isEmpty={isEmpty}
      emptyTitle="No data for this base"
      emptyMessage="Upload an Excel file with accounts for this base to see analytics."
    >
      {data ? (
        <>
          <AlertsBanner data={alerts ?? undefined} hideBase />

          <div className="kpis">
            <div className="kpi">
              <div className="l">Past-due amount</div>
              <div className="v">{formatMoney0(data.kpis.overdueAmount)}</div>
              <div className="n">
                Rank {data.kpis.rank} of {data.kpis.baseCount}
              </div>
            </div>
            <div className="kpi">
              <div className="l">Past-due accounts</div>
              <div className="v">{data.kpis.overdueAccounts}</div>
              <div className="n">&nbsp;</div>
            </div>
            <div className="kpi">
              <div className="l">Average per account</div>
              <div className="v">{formatMoney0(data.kpis.averagePerAccount)}</div>
              <div className="n">&nbsp;</div>
            </div>
            <div className="kpi">
              <div className="l">Share of company total</div>
              <div className="v">{formatPercent(data.kpis.companyShare)}</div>
              <div className="n">&nbsp;</div>
            </div>
            <div className="kpi alert">
              <div className="l">61+ days</div>
              <div className="v">{formatMoney0(data.kpis.over45Amount)}</div>
              <div className="n">{formatPercent(data.kpis.over45Share)} of this base</div>
            </div>
          </div>

          <InsightsCard title={`Insights for ${data.base.name}`} insights={data.insights} />

          <div className="sec">
            <h2>Stage Distribution</h2>
            <div className="sub">Share of this base&apos;s past-due balance</div>
            <StageStack stages={data.stages} legendAccounts />
          </div>

          {segment === 'all' ? (
            <div className="sec">
              <div className="split" style={{ marginTop: 0 }}>
                <div>
                  <h3>
                    Commercial · {formatMoney0(data.bySegment.C.overdueAmount)}
                    <small>{pluralizeAccounts(data.bySegment.C.overdueAccounts)}</small>
                  </h3>
                  <SegmentStageBars stages={data.bySegment.C.stages} />
                </div>
                <div>
                  <h3>
                    Residential · {formatMoney0(data.bySegment.R.overdueAmount)}
                    <small>{pluralizeAccounts(data.bySegment.R.overdueAccounts)}</small>
                  </h3>
                  <SegmentStageBars stages={data.bySegment.R.stages} />
                </div>
              </div>
            </div>
          ) : null}

          {topAccounts.length > 0 ? (
            <div className="sec">
              <h2>Largest Accounts</h2>
              <div className="sub">
                Top 10 by amount · days outstanding counted from service date to cutoff
              </div>
              {editing ? (
                <AccountEditForm account={editing} onClose={() => setEditing(null)} />
              ) : null}
              <div className="tw">
                <table className="at">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Type</th>
                      <th className="num">Amount</th>
                      <th className="num">Days out</th>
                      <th>Status</th>
                      <th>Next action</th>
                      <th>Last contact</th>
                      <th>Edit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topAccounts.map((a) => {
                      const days = a.daysPastDue;
                      return (
                        <tr key={a.id}>
                          <td>
                            <b>{a.client_name}</b>
                            {a.company_name ? (
                              <div className="sub" style={{ fontSize: 12 }}>
                                {a.company_name}
                              </div>
                            ) : null}
                          </td>
                          <td>{accountSegmentLabel(a.segment)}</td>
                          <td className="num" style={{ fontWeight: 700 }}>
                            {formatMoney(a.amount_due)}
                          </td>
                          <td
                            className={`num${days != null && days > 60 ? ' days-critical' : ''}`}
                          >
                            {days ?? '—'}
                          </td>
                          <td>{a.status || '—'}</td>
                          <td>
                            {a.next_action || '—'}
                            {a.next_action_date ? (
                              <div className="sub" style={{ fontSize: 12 }}>
                                {a.next_action_date}
                              </div>
                            ) : null}
                          </td>
                          <td>{a.last_contacted || 'No record'}</td>
                          <td>
                            <button
                              type="button"
                              className="btn ghost"
                              style={{ padding: '6px 12px', fontSize: 12 }}
                              onClick={() => setEditing(a)}
                              aria-label={`Edit ${a.client_name}`}
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="hint">
                Edits stay in this browser only (IndexedDB). Re-uploading preserves status / next
                action / notes when Excel cells are empty.
              </p>
            </div>
          ) : null}

          <div className="sec">
            <h2>Comparison Across Bases</h2>
            <div className="sub">Select a base to open it</div>
            {data.ranking.map((row) => {
              const max = data.ranking[0]?.overdueAmount || 1;
              const isCurrent = row.id === data.base.id;
              return (
                <Link
                  key={row.id}
                  className="bc"
                  to={`/bases/${encodeURIComponent(row.id)}`}
                  onClick={(e) => {
                    if (isCurrent) e.preventDefault();
                  }}
                  style={{ cursor: isCurrent ? 'default' : 'pointer' }}
                >
                  <span
                    style={
                      isCurrent ? { color: 'var(--ac)', fontWeight: 800 } : undefined
                    }
                  >
                    {row.name}
                  </span>
                  <div
                    className="mini"
                    style={{
                      width: `${Math.max((row.overdueAmount / max) * 100, 2)}%`,
                      height: 12,
                      background: isCurrent ? '#009be5' : 'var(--bd)',
                    }}
                  />
                  <b>{formatMoney0(row.overdueAmount)}</b>
                </Link>
              );
            })}
          </div>
        </>
      ) : null}
    </QueryState>
  );
}
