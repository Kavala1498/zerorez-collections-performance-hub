import { describe, expect, it } from 'vitest';
import { buildBaseInsights, buildInsights, buildPortfolioInsights } from '../src/insights.js';
import type { InsightAccount } from '../src/types.js';

function acct(
  partial: Partial<InsightAccount> & Pick<InsightAccount, 'client_name' | 'amount_due'>,
): InsightAccount {
  return {
    base: partial.base ?? 'Dallas',
    segment: partial.segment ?? 'C',
    client_name: partial.client_name,
    amount_due: partial.amount_due,
    paid_amount: partial.paid_amount ?? 0,
    status: partial.status ?? null,
    last_contacted: partial.last_contacted ?? null,
    stage: partial.stage === undefined ? 2 : partial.stage,
  };
}

describe('buildPortfolioInsights', () => {
  it('returns empty when there are no past-due accounts', () => {
    expect(buildPortfolioInsights([])).toEqual([]);
    expect(
      buildPortfolioInsights([acct({ client_name: 'Future', amount_due: 100, stage: null })]),
    ).toEqual([]);
  });

  it('reports over-60 share, stage-4 watchlist, top-3, and early stage', () => {
    const accounts: InsightAccount[] = [
      acct({ client_name: 'A', amount_due: 5000, base: 'Pittsburgh', stage: 5 }),
      acct({ client_name: 'B', amount_due: 2000, base: 'Minnesota', stage: 4 }),
      acct({ client_name: 'C', amount_due: 1000, base: 'Phoenix', stage: 1 }),
      acct({ client_name: 'D', amount_due: 500, base: 'Dallas', segment: 'R', stage: 2 }),
    ];
    const lines = buildPortfolioInsights(accounts, {
      includeSegmentSplit: true,
      segmentLabel: 'All accounts',
    });
    expect(lines[0]?.emphasize).toContain('%');
    expect(lines[0]?.text).toContain('over 60 days');
    expect(lines[0]?.text).toContain('Pittsburgh');
    expect(lines[1]?.emphasize).toBe('$2,000');
    expect(lines[1]?.text).toContain('46–60 days');
    expect(lines.some((l) => l.text.includes('Commercial'))).toBe(true);
    expect(lines.some((l) => l.text.includes('concentrated'))).toBe(true);
    expect(lines.some((l) => l.text.includes('1–15 day stage'))).toBe(true);
  });

  it('omits commercial/residential split unless opted in', () => {
    const accounts = [
      acct({ client_name: 'A', amount_due: 1000, stage: 5 }),
      acct({ client_name: 'B', amount_due: 500, stage: 1 }),
    ];
    const lines = buildPortfolioInsights(accounts, { includeSegmentSplit: false });
    expect(lines.every((l) => !l.text.includes('Commercial'))).toBe(true);
  });
});

describe('buildBaseInsights', () => {
  it('reports top-5 and 61+ share', () => {
    const accounts = [
      acct({ client_name: 'Alpha', amount_due: 4000, stage: 5 }),
      acct({ client_name: 'Beta', amount_due: 1000, stage: 2 }),
    ];
    const lines = buildBaseInsights(accounts, { includeSegmentSplit: true });
    expect(lines[0]?.text).toContain('5 largest accounts');
    expect(lines[0]?.text).toContain('Alpha');
    expect(lines[1]?.text).toContain('over 60 days');
    expect(lines.some((l) => l.text.includes('Commercial'))).toBe(true);
  });
});

describe('buildInsights (legacy strings)', () => {
  it('returns portfolio-shaped strings when includeBaseConcentration is set', () => {
    const accounts = [
      acct({ client_name: 'A', amount_due: 5000, base: 'Pittsburgh', stage: 5 }),
      acct({ client_name: 'B', amount_due: 3000, base: 'Minnesota', stage: 4 }),
      acct({ client_name: 'C', amount_due: 2000, base: 'Phoenix', stage: 1 }),
    ];
    const result = buildInsights(accounts, { includeBaseConcentration: true });
    expect(result[0]).toContain('over 60 days');
    expect(result.some((l) => l.includes('concentrated'))).toBe(true);
  });

  it('returns base-shaped strings by default', () => {
    const accounts = [
      acct({ client_name: 'Alpha', amount_due: 4000, stage: 5 }),
      acct({ client_name: 'Beta', amount_due: 1000, stage: 2 }),
    ];
    const result = buildInsights(accounts);
    expect(result[0]).toContain('5 largest accounts');
    expect(result[1]).toContain('over 60 days');
  });
});
