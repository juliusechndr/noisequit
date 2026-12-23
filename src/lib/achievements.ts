import type { CheckIn, JournalEntry, ScreenLog, StreakStats } from '@/types';
import { daysBetween } from '@/lib/dates';

export interface AchievementContext {
  stats: StreakStats;
  checkins: CheckIn[];
  journals: JournalEntry[];
  /** number of check-ins made before 9 AM */
  earlyCheckIns: number;
  /** resisted a craving on a clean day */
  sosSurvived: boolean;
  /** fraction (0..1) screen-time reduction, last 7 days vs first 7 days; null if not enough data */
  screenReduction: number | null;
}

export interface AchievementDef {
  key: string;
  /** Drawn-icon key understood by AchievementIcon */
  icon: string;
  title: string;
  description: string;
  test: (ctx: AchievementContext) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    key: 'first-step',
    icon: 'sprout',
    title: 'First Step',
    description: 'Marked your first clean day.',
    test: (c) => c.stats.totalCleanDays >= 1,
  },
  {
    key: 'three-day',
    icon: 'flame',
    title: '3-Day Warrior',
    description: 'A 3-day clean streak.',
    test: (c) => c.stats.best >= 3,
  },
  {
    key: 'week-one',
    icon: 'mountain',
    title: 'Week One',
    description: 'A 7-day clean streak.',
    test: (c) => c.stats.best >= 7,
  },
  {
    key: 'month-one',
    icon: 'moon',
    title: 'Month One',
    description: 'A 30-day clean streak.',
    test: (c) => c.stats.best >= 30,
  },
  {
    key: 'double-month',
    icon: 'medal',
    title: 'Double Month',
    description: 'A 60-day clean streak.',
    test: (c) => c.stats.best >= 60,
  },
  {
    key: 'hundred-club',
    icon: 'flag',
    title: 'Hundred Club',
    description: 'A 100-day clean streak.',
    test: (c) => c.stats.best >= 100,
  },
  {
    key: 'year-one',
    icon: 'globe',
    title: 'Year One',
    description: 'A full year clean. Legend.',
    test: (c) => c.stats.best >= 365,
  },
  {
    key: 'early-bird',
    icon: 'sunrise',
    title: 'Early Bird',
    description: 'Checked in before 9 AM, five times.',
    test: (c) => c.earlyCheckIns >= 5,
  },
  {
    key: 'sos-survivor',
    icon: 'wave',
    title: 'SOS Survivor',
    description: 'Rode out a craving and kept the day clean.',
    test: (c) => c.sosSurvived,
  },
  {
    key: 'phoenix',
    icon: 'feather',
    title: 'Phoenix',
    description: 'Rebuilt a 7-day streak after a slip.',
    test: (c) => c.stats.bestStreakAfterSlip >= 7,
  },
  {
    key: 'wise-freeze',
    icon: 'snowflake',
    title: 'Wise Freeze',
    description: 'Paused with a freeze and came back clean.',
    test: (c) => c.stats.usedFreezeThenSuccess,
  },
  {
    key: 'journal-keeper',
    icon: 'journal',
    title: 'Journal Keeper',
    description: 'Wrote 7 journal entries.',
    test: (c) => c.journals.length >= 7,
  },
  {
    key: 'time-saver',
    icon: 'scissors',
    title: 'Time Saver',
    description: 'Cut screen time by 25% versus your first week.',
    test: (c) => c.screenReduction !== null && c.screenReduction >= 0.25,
  },
  {
    key: 'zen-master',
    icon: 'lotus',
    title: 'Zen Master',
    description: '90% success rate across 30+ decided days.',
    test: (c) =>
      c.stats.totalCleanDays + c.stats.slips >= 30 && c.stats.successRate >= 0.9,
  },
];

/** Returns the definitions the user newly qualifies for (not yet unlocked). */
export function evaluateAchievements(
  ctx: AchievementContext,
  unlocked: string[]
): AchievementDef[] {
  return ACHIEVEMENTS.filter((a) => !unlocked.includes(a.key) && a.test(ctx));
}

/**
 * Screen-time reduction: average of the last 7 logged days vs the first 7 logged days.
 * Requires >= 6 logs spanning at least 14 days so a "reduction" means something.
 * Positive = improvement (less screen time now).
 */
export function computeScreenReduction(logs: ScreenLog[]): number | null {
  if (logs.length < 6) return null;
  const sorted = [...logs].sort((a, b) => (a.date < b.date ? -1 : 1));
  const first = sorted.slice(0, 7);
  const last = sorted.slice(-7);
  if (daysBetween(sorted[0].date, sorted[sorted.length - 1].date) < 14) return null;
  const avg = (xs: ScreenLog[]) => xs.reduce((s, l) => s + l.totalMinutes, 0) / xs.length;
  const avgFirst = avg(first);
  const avgLast = avg(last);
  if (avgFirst <= 0) return null;
  return (avgFirst - avgLast) / avgFirst;
}

/** How many check-ins were created before 9 AM */
export function countEarlyCheckIns(checkins: CheckIn[]): number {
  return checkins.filter((c) => new Date(c.createdAt).getHours() < 9).length;
}

export function survivedCraving(checkins: CheckIn[]): boolean {
  return checkins.some((c) => c.status === 'success' && c.cravingsResisted > 0);
}
