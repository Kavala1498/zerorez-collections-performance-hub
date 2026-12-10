export type StageId = 1 | 2 | 3 | 4 | 5;

export type StageDefinition = {
  id: StageId;
  label: string;
  responsibleAction: string;
  color: string;
};

export type StageWindow = {
  /** Inclusive lower bound of days past due. */
  min: number;
  /** Inclusive upper bound; null means unbounded (61+). */
  max: number | null;
  stage: StageId;
};

/** Five delinquency stages with labels, actions, and brand colors. */
export const STAGES: readonly StageDefinition[] = [
  {
    id: 1,
    label: '1–15 DPD',
    responsibleAction: 'Alejandro contacts the customer',
    color: '#4cc38a',
  },
  {
    id: 2,
    label: '16–30 DPD',
    responsibleAction: 'Alejandro contacts the BM',
    color: '#3aa9f0',
  },
  {
    id: 3,
    label: '31–45 DPD',
    responsibleAction: 'BM contacts the customer',
    color: '#f5b84b',
  },
  {
    id: 4,
    label: '46–60 DPD',
    responsibleAction: 'ROM notified',
    color: '#f08a3c',
  },
  {
    id: 5,
    label: 'Over 60 DPD',
    responsibleAction: 'Collection review with Kathryn',
    color: '#d64545',
  },
] as const;

/** Default stage windows: 1–15, 16–30, 31–45, 46–60, 61+. */
export const DEFAULT_STAGE_WINDOWS: readonly StageWindow[] = [
  { min: 1, max: 15, stage: 1 },
  { min: 16, max: 30, stage: 2 },
  { min: 31, max: 45, stage: 3 },
  { min: 46, max: 60, stage: 4 },
  { min: 61, max: null, stage: 5 },
] as const;

/**
 * Map days past due to a stage id.
 * Day 0 and negative days → not overdue (null). Stage 1 starts at 1 day.
 * Windows are inclusive on both ends.
 */
export function stageFromDays(
  days: number,
  windows: readonly StageWindow[] = DEFAULT_STAGE_WINDOWS,
): StageId | null {
  if (!Number.isFinite(days) || days < 1) {
    return null;
  }
  for (const window of windows) {
    const withinMax = window.max === null || days <= window.max;
    if (days >= window.min && withinMax) {
      return window.stage;
    }
  }
  return null;
}

/**
 * Map an Excel "Aging bucket" label to a stage id.
 * Supports the product windows (1–15 … 61+) and common legacy phrasing.
 */
export function stageFromAgingLabel(raw: string | null | undefined): StageId | null {
  const s = String(raw ?? '').toLowerCase();
  if (!s.trim()) return null;

  if (
    s.includes('over 63') ||
    s.includes('64+') ||
    s.includes('over 60') ||
    s.includes('61+') ||
    s.includes('over 61')
  ) {
    return 5;
  }
  if (
    s.includes('49 to 63') ||
    s.includes('49-63') ||
    s.includes('49 – 63') ||
    s.includes('46 to 60') ||
    s.includes('46-60')
  ) {
    return 4;
  }
  if (
    s.includes('30 to 48') ||
    s.includes('30-48') ||
    s.includes('31 to 45') ||
    s.includes('31-45')
  ) {
    return 3;
  }
  if (
    s.includes('15 to 29') ||
    s.includes('15-29') ||
    s.includes('16 to 30') ||
    s.includes('16-30')
  ) {
    return 2;
  }
  if (
    s.includes('0 to 14') ||
    s.includes('0-14') ||
    s.includes('to 14') ||
    s.includes('1 to 15') ||
    s.includes('to 15')
  ) {
    return 1;
  }
  return null;
}

export function getStage(stageId: StageId): StageDefinition {
  const stage = STAGES.find((s) => s.id === stageId);
  if (!stage) {
    throw new Error(`Unknown stage id: ${stageId}`);
  }
  return stage;
}

/** Critical delinquency = Stage 5 (61+ / Over 60 DPD). */
export const CRITICAL_STAGE_ID: StageId = 5;

export function isCriticalStage(stage: StageId | null | undefined): boolean {
  return stage === CRITICAL_STAGE_ID;
}
