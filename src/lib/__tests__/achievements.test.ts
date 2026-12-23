import { describe, expect, it } from 'vitest';
import {
  computeScreenReduction,
  countEarlyCheckIns,
  evaluateAchievements,
} from '../achievements';
import type { CheckIn, JournalEntry, ScreenLog, StreakStats } from '@/types';
import type { AchievementContext } from '../achievements';

const stats = (over: Partial<StreakStats> = {}): StreakStats => ({
  current: 0,
  best: 0,
  totalCleanDays: 0,
  slips: 0,
  freezes: 0,
  freezesUsedThisMonth: 0,
  successRate: 0,
  bestStreakAfterSlip: 0,
  usedFreezeThenSuccess: false,
  ...over,
});

const ctx = (over: Partial<AchievementContext> = {}): AchievementContext => ({
  stats: stats(),
  checkins: [],
  journals: [],
  earlyCheckIns: 0,
  sosSurvived: false,
  screenReduction: null,
  ...over,
});

describe('evaluateAchievements', () => {
  it('unlocks First Step on the first clean day', () => {
    const fresh = evaluateAchievements(ctx({ stats: stats({ totalCleanDays: 1 }) }), []);
    expect(fresh.map((a) => a.key)).toContain('first-step');
  });

  it('unlocks streak badges at the right thresholds', () => {
    const at = (best: number) =>
      evaluateAchievements(ctx({ stats: stats({ best }) }), []).map((a) => a.key);
    expect(at(3)).toContain('three-day');
    expect(at(6)).not.toContain('week-one');
    expect(at(7)).toContain('week-one');
    expect(at(30)).toContain('month-one');
  });

  it('never returns already-unlocked badges', () => {
    const fresh = evaluateAchievements(
      ctx({ stats: stats({ totalCleanDays: 1, best: 3 }) }),
      ['first-step', 'three-day']
    );
    expect(fresh).toHaveLength(0);
  });

  it('phoenix requires a 7-day streak after a slip', () => {
    const withComeback = ctx({ stats: stats({ bestStreakAfterSlip: 7 }) });
    expect(evaluateAchievements(withComeback, []).map((a) => a.key)).toContain('phoenix');
    const short = ctx({ stats: stats({ bestStreakAfterSlip: 6 }) });
    expect(evaluateAchievements(short, []).map((a) => a.key)).not.toContain('phoenix');
  });

  it('time-saver needs a 25% reduction with enough history', () => {
    const good = ctx({ screenReduction: 0.25 });
    expect(evaluateAchievements(good, []).map((a) => a.key)).toContain('time-saver');
    const weak = ctx({ screenReduction: 0.2 });
    expect(evaluateAchievements(weak, []).map((a) => a.key)).not.toContain('time-saver');
  });

  it('zen master needs 30 decided days at 90%', () => {
    const zen = ctx({
      stats: stats({ totalCleanDays: 28, slips: 2, successRate: 0.933 }),
    });
    expect(evaluateAchievements(zen, []).map((a) => a.key)).toContain('zen-master');
    const short = ctx({
      stats: stats({ totalCleanDays: 20, slips: 0, successRate: 1 }),
    });
    expect(evaluateAchievements(short, []).map((a) => a.key)).not.toContain('zen-master');
  });

  it('sos survivor requires a craving on a clean day', () => {
    const checkins: CheckIn[] = [
      {
        planId: 1,
        date: '2026-01-01',
        status: 'success',
        cravingsResisted: 2,
        createdAt: '2026-01-01T21:00:00.000Z',
      },
    ];
    expect(evaluateAchievements(ctx({ checkins, sosSurvived: true }), []).map((a) => a.key)).toContain(
      'sos-survivor'
    );
  });

  it('journal keeper at 7 entries', () => {
    const journals = Array.from({ length: 7 }, (_, i): JournalEntry => ({
      date: `2026-01-0${i + 1}`,
      mood: 3,
      energy: 3,
      note: '',
      tags: [],
      createdAt: `2026-01-0${i + 1}T20:00:00.000Z`,
    }));
    expect(evaluateAchievements(ctx({ journals }), []).map((a) => a.key)).toContain('journal-keeper');
  });
});

describe('computeScreenReduction', () => {
  const log = (date: string, minutes: number): ScreenLog => ({ date, totalMinutes: minutes, apps: [] });

  it('returns null with too little data', () => {
    expect(computeScreenReduction([log('2026-01-01', 100)])).toBeNull();
  });

  it('returns null when the window is too short', () => {
    const logs = Array.from({ length: 6 }, (_, i) => log(`2026-01-0${i + 1}`, 100));
    expect(computeScreenReduction(logs)).toBeNull();
  });

  it('computes improvement across a long enough window', () => {
    const logs: ScreenLog[] = [];
    for (let i = 1; i <= 20; i++) {
      const day = `2026-01-${String(i).padStart(2, '0')}`;
      logs.push(log(day, i <= 7 ? 100 : 50));
    }
    // first 7 days avg 100, last 7 avg 50 -> 50% reduction
    expect(computeScreenReduction(logs)).toBeCloseTo(0.5);
  });
});

describe('countEarlyCheckIns', () => {
  it('counts check-ins created before 9 AM local time', () => {
    const checkins: CheckIn[] = [
      { planId: 1, date: '2026-01-01', status: 'success', cravingsResisted: 0, createdAt: '2026-01-01T08:30:00' },
      { planId: 1, date: '2026-01-02', status: 'success', cravingsResisted: 0, createdAt: '2026-01-02T14:00:00' },
      { planId: 1, date: '2026-01-03', status: 'success', cravingsResisted: 0, createdAt: '2026-01-03T07:00:00' },
    ];
    expect(countEarlyCheckIns(checkins)).toBe(2);
  });
});
