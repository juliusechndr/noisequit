import type { CheckIn, StreakStats } from '@/types';
import { eachDate, todayStr, weekdayOf } from '@/lib/dates';

export interface StreakOptions {
  startDate: string;
  /** override for tests */
  today?: string;
  strict?: boolean;
  /**
   * 'schedule' style: weekdays (0=Sun..6=Sat) social media is allowed.
   * Those days are skipped entirely — they neither break nor pad the streak,
   * and any check-in logged on them is ignored by the streak engine.
   */
  allowedDays?: number[];
}

/** True when the date falls on a weekday the schedule allows social media. */
export function isAllowedWeekday(date: string, allowedDays?: number[]): boolean {
  return !!allowedDays && allowedDays.includes(weekdayOf(date));
}

/**
 * Pure streak engine. Walks day by day from the plan start:
 *  - success -> streak +1
 *  - slip     -> streak resets (no shame, that's the design)
 *  - freeze  -> streak pauses (doesn't break)
 *  - missing  -> ignored in forgiving mode; breaks streak in strict mode
 *    (today never counts as missed while it's still in progress)
 */
export function computeStreaks(checkins: CheckIn[], opts: StreakOptions): StreakStats {
  const today = opts.today ?? todayStr();
  const byDate = new Map<string, CheckIn['status']>();
  for (const c of checkins) {
    if (c.status) byDate.set(c.date, c.status);
  }

  let current = 0;
  let best = 0;
  let clean = 0;
  let slips = 0;
  let freezes = 0;
  let freezesThisMonth = 0;
  let bestAfter = 0;
  let sawSlip = false;
  let pendingFreeze = false;
  let frozeThenSuccess = false;
  const currentMonth = today.slice(0, 7);

  for (const day of eachDate(opts.startDate, today)) {
    // allowed days are invisible to the streak (schedule style)
    if (isAllowedWeekday(day, opts.allowedDays)) continue;
    const status = byDate.get(day) ?? null;
    const isToday = day === today;

    if (status === 'success') {
      current += 1;
      clean += 1;
      if (current > best) best = current;
      if (sawSlip && current > bestAfter) bestAfter = current;
      if (pendingFreeze) {
        frozeThenSuccess = true;
        pendingFreeze = false;
      }
    } else if (status === 'slip') {
      slips += 1;
      current = 0;
      sawSlip = true;
      pendingFreeze = false;
    } else if (status === 'freeze') {
      freezes += 1;
      if (day.slice(0, 7) === currentMonth) freezesThisMonth += 1;
      pendingFreeze = true;
    } else if (!isToday && opts.strict) {
      // strict mode: a missed day breaks the streak
      current = 0;
    }
  }

  const attempts = clean + slips;
  return {
    current,
    best,
    totalCleanDays: clean,
    slips,
    freezes,
    freezesUsedThisMonth: freezesThisMonth,
    successRate: attempts === 0 ? 0 : clean / attempts,
    bestStreakAfterSlip: bestAfter,
    usedFreezeThenSuccess: frozeThenSuccess,
  };
}

/** Detox milestones (clean-day streaks worth celebrating) */
export const MILESTONES = [1, 3, 7, 14, 30, 60, 100, 200, 365];

export function nextMilestone(best: number): number | null {
  return MILESTONES.find((m) => m > best) ?? null;
}
