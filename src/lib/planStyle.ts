import type { DetoxStyle, Plan } from '@/types';
import { WEEKDAYS, daysBetween, weekdayOf } from '@/lib/dates';

export interface DetoxStyleDef {
  value: DetoxStyle;
  title: string;
  blurb: string;
}

export const DETOX_STYLES: DetoxStyleDef[] = [
  {
    value: 'taper',
    title: 'Taper down',
    blurb: 'Recommended for most people. Cut your daily minutes by a fixed % each week until you reach your target.',
  },
  {
    value: 'quit',
    title: 'Full quit',
    blurb: 'No social media at all from your start date. A followed day means zero.',
  },
  {
    value: 'schedule',
    title: 'Scheduled windows',
    blurb: 'Social media only on chosen days (and optionally inside a daily time window). Everything else is a no-scroll day.',
  },
];

/** Monday-first weekday order for pickers/labels: Mon Tue Wed Thu Fri Sat Sun */
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function weekdayShort(day: number): string {
  return WEEKDAYS[day].slice(0, 3);
}

/**
 * Normalized style for a plan. Legacy plans: undefined means 'quit',
 * and the old 'limit' style is a one-step taper (goal = first target).
 */
export function planStyle(plan: Pick<Plan, 'style'>): DetoxStyle {
  const raw = plan.style ?? 'quit';
  return raw === 'limit' ? 'taper' : raw;
}

export function planAllowedDays(plan: Pick<Plan, 'allowedDays'>): number[] {
  return plan.allowedDays ?? [];
}

/** Is this date an allowed (free) day under the plan's schedule? */
export function isAllowedDayForPlan(plan: Pick<Plan, 'style' | 'allowedDays'>, date: string): boolean {
  return planStyle(plan) === 'schedule' && planAllowedDays(plan).includes(weekdayOf(date));
}

/** Taper starting point in minutes/day (measured baseline, else legacy goal). */
export function taperBaselineMin(plan: Plan): number {
  return plan.baselineMin ?? plan.screenTimeGoalMin ?? 60;
}

/** Weekly taper percentage (default 20%). */
export function taperPct(plan: Plan): number {
  const p = plan.taperPct ?? 20;
  return Math.min(50, Math.max(5, p));
}

/** Whole weeks elapsed since the plan start (taper clock). */
export function taperWeekIndex(plan: Pick<Plan, 'startDate'>, date: string): number {
  return Math.max(0, Math.floor(daysBetween(plan.startDate, date) / 7));
}

/** This week's daily target under a taper plan (null for other styles). */
export function taperTargetForDate(plan: Plan, date: string): number | null {
  if (planStyle(plan) !== 'taper') return null;
  const weeks = taperWeekIndex(plan, date);
  const value = taperBaselineMin(plan) * Math.pow(1 - taperPct(plan) / 100, weeks);
  return Math.max(5, Math.round(value));
}

/** Human-readable one-liner for a plan's protocol. */
export function styleSummary(plan: Plan): string {
  const style = planStyle(plan);
  if (style === 'taper') {
    return `Taper · −${taperPct(plan)}%/week from ${taperBaselineMin(plan)} min/day`;
  }
  if (style === 'schedule') {
    const days = allowedDaysLabel(planAllowedDays(plan));
    const window =
      plan.windowStart && plan.windowEnd ? ` · ${plan.windowStart}–${plan.windowEnd}` : '';
    return `Scheduled · ${days || 'no days'}${window}`;
  }
  return 'Full quit';
}

export function allowedDaysLabel(days: number[]): string {
  return WEEKDAY_ORDER.filter((d) => days.includes(d))
    .map(weekdayShort)
    .join(', ');
}

/** Protocol form validity (`primaryMin` = baseline for taper, unused otherwise). */
export function isStyleValid(
  style: DetoxStyle,
  primaryMin: number | null,
  allowedDays: number[]
): boolean {
  if (style === 'taper') return primaryMin != null && primaryMin > 0;
  if (style === 'schedule') return allowedDays.length >= 1 && allowedDays.length <= 6;
  return true;
}
