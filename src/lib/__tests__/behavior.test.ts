import { describe, expect, it } from 'vitest';
import { computeWeekStats } from '../behavior';
import { taperTargetForDate, taperWeekIndex } from '../planStyle';
import type { CheckIn, Plan, ScreenLog, UrgeEvent } from '@/types';

const checkin = (date: string, status: CheckIn['status']): CheckIn => ({
  planId: 1,
  date,
  status,
  cravingsResisted: 0,
  createdAt: `${date}T10:00:00.000Z`,
});

const log = (date: string, totalMinutes: number): ScreenLog => ({ date, totalMinutes, apps: [] });

const urge = (date: string, trigger: string, outcome: UrgeEvent['outcome']): UrgeEvent => ({
  planId: 1,
  date,
  trigger,
  replacement: 'Walk',
  outcome,
  createdAt: `${date}T15:00:00.000Z`,
});

describe('computeWeekStats', () => {
  const base = {
    weekStart: '2026-01-05', // Monday
    today: '2026-01-11', // Sunday
  };

  it('computes adherence from followed vs slipped days', () => {
    const s = computeWeekStats({
      ...base,
      checkins: [
        checkin('2026-01-05', 'success'),
        checkin('2026-01-06', 'success'),
        checkin('2026-01-07', 'slip'),
        checkin('2026-01-08', 'freeze'),
      ],
      logs: [],
      urges: [],
    });
    expect(s.followed).toBe(2);
    expect(s.slipped).toBe(1);
    expect(s.plannedBreaks).toBe(1);
    expect(s.adherence).toBeCloseTo(2 / 3);
  });

  it('ignores days outside the week and allowed days', () => {
    const s = computeWeekStats({
      ...base,
      allowedDays: [6], // Saturday free
      checkins: [
        checkin('2026-01-04', 'slip'), // before week
        checkin('2026-01-05', 'success'),
        checkin('2026-01-10', 'slip'), // Saturday — allowed, excluded
      ],
      logs: [],
      urges: [],
    });
    expect(s.followed).toBe(1);
    expect(s.slipped).toBe(0);
    expect(s.adherence).toBe(1);
  });

  it('returns null adherence with no decided days', () => {
    const s = computeWeekStats({ ...base, checkins: [], logs: [], urges: [] });
    expect(s.adherence).toBeNull();
    expect(s.avgMinutes).toBeNull();
    expect(s.topTrigger).toBeNull();
  });

  it('averages logged minutes and finds the top trigger', () => {
    const s = computeWeekStats({
      ...base,
      checkins: [],
      logs: [log('2026-01-05', 100), log('2026-01-06', 50), log('2025-12-29', 999)],
      urges: [
        urge('2026-01-05', 'boredom', 'rode_out'),
        urge('2026-01-06', 'boredom', 'used_anyway'),
        urge('2026-01-07', 'stress', 'rode_out'),
      ],
    });
    expect(s.avgMinutes).toBe(75);
    expect(s.totalMinutes).toBe(150);
    expect(s.loggedDays).toBe(2);
    expect(s.urgeCount).toBe(3);
    expect(s.rodeOut).toBe(2);
    expect(s.topTrigger).toBe('boredom');
    expect(s.triggerCounts.boredom).toBe(2);
  });
});

describe('taper math', () => {
  const plan: Plan = {
    name: 'T',
    platforms: ['TikTok'],
    startDate: '2026-01-05',
    endDate: null,
    screenTimeGoalMin: null,
    freezeAllowancePerMonth: 2,
    strictMode: false,
    status: 'active',
    style: 'taper',
    baselineMin: 200,
    taperPct: 20,
    createdAt: '2026-01-05T08:00:00.000Z',
  };

  it('starts at baseline in week one', () => {
    expect(taperWeekIndex(plan, '2026-01-05')).toBe(0);
    expect(taperTargetForDate(plan, '2026-01-11')).toBe(200);
  });

  it('reduces 20% per week', () => {
    expect(taperTargetForDate(plan, '2026-01-12')).toBe(160);
    expect(taperTargetForDate(plan, '2026-01-19')).toBe(128);
    expect(taperTargetForDate(plan, '2026-01-26')).toBe(102);
  });

  it('never targets less than 5 minutes', () => {
    expect(taperTargetForDate(plan, '2027-01-04')).toBeGreaterThanOrEqual(5);
  });

  it('legacy limit plans taper from their old goal', () => {
    const legacy: Plan = { ...plan, style: 'limit', baselineMin: null, screenTimeGoalMin: 90, taperPct: undefined };
    expect(taperTargetForDate(legacy, '2026-01-05')).toBe(90);
  });

  it('non-taper styles have no taper target', () => {
    expect(taperTargetForDate({ ...plan, style: 'quit' }, '2026-01-12')).toBeNull();
    expect(taperTargetForDate({ ...plan, style: 'schedule' }, '2026-01-12')).toBeNull();
  });
});
