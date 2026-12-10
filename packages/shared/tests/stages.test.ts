import { describe, expect, it } from 'vitest';
import {
  CRITICAL_STAGE_ID,
  DEFAULT_STAGE_WINDOWS,
  STAGES,
  getStage,
  isCriticalStage,
  stageFromAgingLabel,
  stageFromDays,
  type StageWindow,
} from '../src/stages.js';

describe('STAGES catalog', () => {
  it('defines 5 stages with labels, actions, and brand colors', () => {
    expect(STAGES).toHaveLength(5);
    expect(STAGES.map((s) => s.label)).toEqual([
      '1–15 DPD',
      '16–30 DPD',
      '31–45 DPD',
      '46–60 DPD',
      'Over 60 DPD',
    ]);
    expect(STAGES.map((s) => s.color)).toEqual([
      '#4cc38a',
      '#3aa9f0',
      '#f5b84b',
      '#f08a3c',
      '#d64545',
    ]);
    for (const stage of STAGES) {
      expect(stage.responsibleAction.length).toBeGreaterThan(0);
    }
  });

  it('exposes default windows 1–15, 16–30, 31–45, 46–60, 61+', () => {
    expect(DEFAULT_STAGE_WINDOWS).toEqual([
      { min: 1, max: 15, stage: 1 },
      { min: 16, max: 30, stage: 2 },
      { min: 31, max: 45, stage: 3 },
      { min: 46, max: 60, stage: 4 },
      { min: 61, max: null, stage: 5 },
    ]);
  });

  it('treats stage 5 as critical', () => {
    expect(CRITICAL_STAGE_ID).toBe(5);
    expect(isCriticalStage(5)).toBe(true);
    expect(isCriticalStage(4)).toBe(false);
    expect(isCriticalStage(null)).toBe(false);
  });
});

describe('stageFromDays', () => {
  it('returns null for day 0 and negative days (not past due)', () => {
    expect(stageFromDays(0)).toBeNull();
    expect(stageFromDays(-1)).toBeNull();
    expect(stageFromDays(-30)).toBeNull();
  });

  it('maps inclusive default windows; stage 1 starts at 1 day', () => {
    expect(stageFromDays(1)).toBe(1);
    expect(stageFromDays(15)).toBe(1);
    expect(stageFromDays(16)).toBe(2);
    expect(stageFromDays(30)).toBe(2);
    expect(stageFromDays(31)).toBe(3);
    expect(stageFromDays(45)).toBe(3);
    expect(stageFromDays(46)).toBe(4);
    expect(stageFromDays(60)).toBe(4);
    expect(stageFromDays(61)).toBe(5);
    expect(stageFromDays(120)).toBe(5);
  });

  it('respects custom windows', () => {
    const custom: StageWindow[] = [
      { min: 1, max: 10, stage: 1 },
      { min: 11, max: null, stage: 2 },
    ];
    expect(stageFromDays(10, custom)).toBe(1);
    expect(stageFromDays(11, custom)).toBe(2);
    expect(stageFromDays(0, custom)).toBeNull();
  });

  it('returns null for non-finite days', () => {
    expect(stageFromDays(Number.NaN)).toBeNull();
  });
});

describe('stageFromAgingLabel', () => {
  it('maps product and legacy aging labels', () => {
    expect(stageFromAgingLabel('1 to 15')).toBe(1);
    expect(stageFromAgingLabel('16 to 30')).toBe(2);
    expect(stageFromAgingLabel('31 to 45')).toBe(3);
    expect(stageFromAgingLabel('46 to 60')).toBe(4);
    expect(stageFromAgingLabel('Over 60')).toBe(5);
    expect(stageFromAgingLabel('0 to 14')).toBe(1);
    expect(stageFromAgingLabel('Over 63')).toBe(5);
    expect(stageFromAgingLabel('')).toBeNull();
  });
});

describe('getStage', () => {
  it('returns the stage definition by id', () => {
    expect(getStage(5).label).toBe('Over 60 DPD');
  });
});
