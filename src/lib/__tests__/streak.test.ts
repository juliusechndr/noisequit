import { describe, expect, it } from 'vitest';
import { computeStreaks, nextMilestone } from '../streak';
import type { CheckIn } from '@/types';

const mk = (date: string, status: CheckIn['status'], planId = 1): CheckIn => ({
  planId,
  date,
  status,
  cravingsResisted: 0,
  createdAt: `2026-${date.slice(5)}T10:00:00.000Z`,
});

describe('computeStreaks', () => {
  const base = { startDate: '2026-01-01', today: '2026-01-05' };

  it('counts consecutive clean days', () => {
    const s = computeStreaks(
      [mk('2026-01-01', 'success'), mk('2026-01-02', 'success'), mk('2026-01-03', 'success')],
      base
    );
    expect(s.current).toBe(3);
    expect(s.best).toBe(3);
    expect(s.totalCleanDays).toBe(3);
    expect(s.successRate).toBe(1);
  });

  it('a slip resets the current streak but keeps best', () => {
    const s = computeStreaks(
      [
        mk('2026-01-01', 'success'),
        mk('2026-01-02', 'success'),
        mk('2026-01-03', 'slip'),
        mk('2026-01-04', 'success'),
      ],
      base
    );
    expect(s.current).toBe(1);
    expect(s.best).toBe(2);
    expect(s.slips).toBe(1);
  });

  it('a freeze pauses without breaking', () => {
    const s = computeStreaks(
      [mk('2026-01-01', 'success'), mk('2026-01-02', 'freeze'), mk('2026-01-03', 'success')],
      base
    );
    expect(s.current).toBe(2);
    expect(s.freezes).toBe(1);
    expect(s.usedFreezeThenSuccess).toBe(true);
  });

  it('missing days are forgiven by default', () => {
    const s = computeStreaks([mk('2026-01-01', 'success'), mk('2026-01-04', 'success')], base);
    expect(s.current).toBe(2);
    expect(s.slips).toBe(0);
  });

  it('missing days break the streak in strict mode (except today)', () => {
    const s = computeStreaks(
      [mk('2026-01-01', 'success'), mk('2026-01-04', 'success')],
      { ...base, strict: true }
    );
    expect(s.current).toBe(1);
    expect(s.slips).toBe(0);
  });

  it('today unchecked does not break the streak (even in strict mode)', () => {
    const s = computeStreaks(
      [mk('2026-01-01', 'success'), mk('2026-01-02', 'success')],
      { startDate: '2026-01-01', today: '2026-01-03', strict: true }
    );
    expect(s.current).toBe(2);
  });

  it('draft check-ins (status null) never count', () => {
    const s = computeStreaks(
      [mk('2026-01-01', 'success'), mk('2026-01-02', null)],
      base
    );
    expect(s.current).toBe(1);
    expect(s.totalCleanDays).toBe(1);
  });

  it('tracks the best streak rebuilt after a slip (phoenix)', () => {
    const s = computeStreaks(
      [
        mk('2026-01-01', 'slip'),
        mk('2026-01-02', 'success'),
        mk('2026-01-03', 'success'),
        mk('2026-01-04', 'success'),
      ],
      { startDate: '2026-01-01', today: '2026-01-04' }
    );
    expect(s.bestStreakAfterSlip).toBe(3);
  });

  it('no comeback without an explicit slip', () => {
    const s = computeStreaks(
      [mk('2026-01-01', 'success'), mk('2026-01-02', 'success')],
      { startDate: '2026-01-01', today: '2026-01-02' }
    );
    expect(s.bestStreakAfterSlip).toBe(0);
  });

  it('counts freezes used in the current month only', () => {
    const s = computeStreaks(
      [
        mk('2025-11-15', 'freeze'),
        mk('2026-01-02', 'freeze'),
        mk('2026-01-03', 'freeze'),
      ],
      { startDate: '2025-11-15', today: '2026-01-05' }
    );
    expect(s.freezes).toBe(3);
    expect(s.freezesUsedThisMonth).toBe(2);
  });

  it('success rate excludes freezes and missing days', () => {
    const s = computeStreaks(
      [
        mk('2026-01-01', 'success'),
        mk('2026-01-02', 'freeze'),
        mk('2026-01-03', 'slip'),
        mk('2026-01-04', 'success'),
      ],
      base
    );
    // 2 clean of 3 decided (clean + slip), freeze excluded
    expect(s.successRate).toBeCloseTo(2 / 3);
  });

  it('handles a plan that starts today', () => {
    const s = computeStreaks([], { startDate: '2026-01-05', today: '2026-01-05' });
    expect(s.current).toBe(0);
    expect(s.best).toBe(0);
  });
});

describe('computeStreaks — allowed days (schedule style)', () => {
  // 2026-01-01 is a Thursday; Sat=6, Sun=0
  const weekend = [0, 6];

  it('skips allowed days: they neither break nor pad the streak', () => {
    const s = computeStreaks(
      [mk('2026-01-01', 'success'), mk('2026-01-02', 'success'), mk('2026-01-05', 'success')],
      { startDate: '2026-01-01', today: '2026-01-06', allowedDays: weekend }
    );
    // Thu + Fri + Mon — Sat/Sun invisible
    expect(s.current).toBe(3);
  });

  it('allowed days do not break the streak even in strict mode', () => {
    const s = computeStreaks(
      [
        mk('2026-01-01', 'success'),
        mk('2026-01-02', 'success'),
        mk('2026-01-05', 'success'),
      ],
      { startDate: '2026-01-01', today: '2026-01-05', strict: true, allowedDays: weekend }
    );
    expect(s.current).toBe(3);
  });

  it('a slip logged on an allowed day is ignored', () => {
    const s = computeStreaks(
      [
        mk('2026-01-01', 'success'),
        mk('2026-01-02', 'success'),
        mk('2026-01-03', 'slip'), // Saturday — allowed, ignored
        mk('2026-01-05', 'success'),
      ],
      { startDate: '2026-01-01', today: '2026-01-05', allowedDays: weekend }
    );
    expect(s.current).toBe(3);
    expect(s.slips).toBe(0);
  });

  it('a success logged on an allowed day does not pad the streak', () => {
    const s = computeStreaks(
      [mk('2026-01-01', 'success'), mk('2026-01-03', 'success'), mk('2026-01-05', 'success')],
      { startDate: '2026-01-01', today: '2026-01-05', allowedDays: weekend }
    );
    expect(s.current).toBe(2);
    expect(s.totalCleanDays).toBe(2);
  });

  it('freeze allowance still counts non-allowed freezes', () => {
    const s = computeStreaks(
      [mk('2026-01-02', 'freeze'), mk('2026-01-03', 'freeze')],
      { startDate: '2026-01-01', today: '2026-01-05', allowedDays: weekend }
    );
    expect(s.freezes).toBe(1); // only the Friday freeze counts
  });
});

describe('nextMilestone', () => {
  it('finds the next unfinished milestone', () => {
    expect(nextMilestone(0)).toBe(1);
    expect(nextMilestone(5)).toBe(7);
    expect(nextMilestone(365)).toBe(null);
  });
});
