import { BASES } from './bases.js';
import { CRITICAL_STAGE_ID } from './stages.js';
import type { InsightAccount } from './types.js';

export type InsightLine = {
  /** Bold blue lead-in shown before the rest of the sentence. */
  emphasize: string;
  /** Remainder of the insight (no leading space required). */
  text: string;
};

export type BuildPortfolioInsightsOptions = {
  /** Include commercial vs residential share (All filter only). */
  includeSegmentSplit?: boolean;
  /** Label used in “X of the {segmentLabel} balance…”. */
  segmentLabel?: string;
};

export type BuildBaseInsightsOptions = {
  includeSegmentSplit?: boolean;
};

/** @deprecated Prefer buildPortfolioInsights / buildBaseInsights. */
export type BuildInsightsOptions = {
  includeBaseConcentration?: boolean;
};

function sumDue(accounts: readonly InsightAccount[]): number {
  return accounts.reduce((total, a) => total + a.amount_due, 0);
}

function money(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

function pct(part: number, total: number, digits = 1): string {
  if (total <= 0) return digits === 0 ? '0%' : '0.0%';
  return `${((part / total) * 100).toFixed(digits)}%`;
}

function isPastDue(account: InsightAccount): boolean {
  return account.stage != null && account.stage >= 1;
}

function displayBaseName(id: string): string {
  return BASES.find((b) => b.id === id)?.name ?? id;
}

function lineStrings(lines: InsightLine[]): string[] {
  return lines.map((l) => `${l.emphasize} ${l.text}`.trim());
}

/**
 * Portfolio Key Insights (Overview redesign §4).
 */
export function buildPortfolioInsights(
  accounts: readonly InsightAccount[],
  options: BuildPortfolioInsightsOptions = {},
): InsightLine[] {
  const pastDue = accounts.filter(isPastDue);
  if (pastDue.length === 0) return [];

  const total = sumDue(pastDue) || 1;
  const lab = (options.segmentLabel ?? 'All accounts').toLowerCase();
  const lines: InsightLine[] = [];

  const over60 = pastDue.filter((a) => a.stage === CRITICAL_STAGE_ID);
  const over60Sum = sumDue(over60);
  const byBaseOver60 = new Map<string, number>();
  for (const a of over60) {
    byBaseOver60.set(a.base, (byBaseOver60.get(a.base) || 0) + a.amount_due);
  }
  const topOver60 = [...byBaseOver60.entries()].sort((a, b) => b[1] - a[1])[0];
  lines.push({
    emphasize: pct(over60Sum, total),
    text: `of the ${lab} balance is over 60 days (${money(over60Sum)})${
      topOver60
        ? `; ${displayBaseName(topOver60[0])} holds ${money(topOver60[1])} of it.`
        : '.'
    }`,
  });

  const stage4 = pastDue.filter((a) => a.stage === 4);
  const stage4Sum = sumDue(stage4);
  lines.push({
    emphasize: money(stage4Sum),
    text: 'is at 46–60 days and turns critical within 15 days if it isn\'t resolved.',
  });

  if (options.includeSegmentSplit) {
    const commercial = sumDue(pastDue.filter((a) => a.segment === 'C'));
    lines.push({
      emphasize: pct(commercial, total),
      text: `of the balance is Commercial; Residential is ${pct(total - commercial, total)}.`,
    });
  }

  const byBase = new Map<string, number>();
  for (const account of pastDue) {
    byBase.set(account.base, (byBase.get(account.base) || 0) + account.amount_due);
  }
  const ranked = [...byBase.entries()].sort((a, b) => b[1] - a[1]);
  if (ranked.length > 0) {
    const top3 = ranked.slice(0, 3);
    const top3Sum = top3.reduce((s, [, v]) => s + v, 0);
    const names = top3.map(([id]) => displayBaseName(id)).join(', ');
    lines.push({
      emphasize: pct(top3Sum, total),
      text: `is concentrated in ${names}.`,
    });
  }

  const early = pastDue.filter((a) => a.stage === 1);
  const earlySum = sumDue(early);
  lines.push({
    emphasize: money(earlySum),
    text: 'is still in the 1–15 day stage, where the customer is being contacted by Alejandro.',
  });

  return lines;
}

/**
 * Base-page insights (redesign §5).
 */
export function buildBaseInsights(
  accounts: readonly InsightAccount[],
  options: BuildBaseInsightsOptions = {},
): InsightLine[] {
  const pastDue = accounts.filter(isPastDue);
  if (pastDue.length === 0) return [];

  const total = sumDue(pastDue) || 1;
  const lines: InsightLine[] = [];

  const top5 = [...pastDue].sort((a, b) => b.amount_due - a.amount_due).slice(0, 5);
  const top5Sum = sumDue(top5);
  const largest = top5[0]!;
  lines.push({
    emphasize: money(top5Sum),
    text: `sits in the 5 largest accounts (${pct(top5Sum, total)} of this base); the largest is ${largest.client_name} at ${money(largest.amount_due)}.`,
  });

  const critical = pastDue.filter((a) => a.stage === CRITICAL_STAGE_ID);
  const criticalSum = sumDue(critical);
  lines.push({
    emphasize: money(criticalSum),
    text: `is over 60 days past due (${pct(criticalSum, total)}).`,
  });

  if (options.includeSegmentSplit) {
    const commercial = sumDue(pastDue.filter((a) => a.segment === 'C'));
    lines.push({
      emphasize: pct(commercial, total),
      text: `of the balance is Commercial; Residential is ${pct(total - commercial, total)}.`,
    });
  }

  return lines;
}

/**
 * Legacy string-array insights for callers that still expect plain strings.
 * Portfolio-shaped when `includeBaseConcentration` is true; else base-shaped.
 */
export function buildInsights(
  accounts: readonly InsightAccount[],
  options: BuildInsightsOptions = {},
): string[] {
  if (options.includeBaseConcentration) {
    return lineStrings(
      buildPortfolioInsights(accounts, { includeSegmentSplit: true, segmentLabel: 'All accounts' }),
    );
  }
  return lineStrings(buildBaseInsights(accounts, { includeSegmentSplit: true }));
}
