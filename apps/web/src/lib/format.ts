/** Money with cents (en-US style). */
export function formatMoney(n: number): string {
  return (
    '$' +
    n.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

/** Rounded money without cents. */
export function formatMoney0(n: number): string {
  return '$' + Math.round(n).toLocaleString('en-US');
}

/** Compact sidebar amount like `$12.5k` / `$148k`. */
export function formatCompactK(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '$0k';
  if (n >= 10_000) return `$${Math.round(n / 1000)}k`;
  return `$${(n / 1000).toFixed(1)}k`;
}

export function formatPercent(share: number, digits = 1): string {
  return `${(share * 100).toFixed(digits)}%`;
}

export function segmentLabel(seg: 'all' | 'C' | 'R'): string {
  if (seg === 'C') return 'Commercial';
  if (seg === 'R') return 'Residential';
  return 'All';
}

export function accountSegmentLabel(seg: 'C' | 'R'): string {
  return seg === 'C' ? 'Commercial' : 'Residential';
}

/** Never show "1 accounts". */
export function pluralizeAccounts(n: number): string {
  return `${n} account${n === 1 ? '' : 's'}`;
}

/** Format an ISO date (YYYY-MM-DD) for display, e.g. 7 December 2026. */
export function formatCutoffLong(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Prefer cutoff date; fall back to uploaded_at calendar day. */
export function snapshotLabel(
  cutoffDate: string | null | undefined,
  uploadedAt: string | null | undefined,
  index: number,
  isLatest: boolean,
): string {
  const date = cutoffDate || (uploadedAt ? uploadedAt.slice(0, 10) : null);
  const base = date || `Snapshot ${index + 1}`;
  return isLatest ? `${base} · Latest` : base;
}
