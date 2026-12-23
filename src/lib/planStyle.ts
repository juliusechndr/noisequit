import type { DetoxStyle, Plan } from '@/types';
import { WEEKDAYS, weekdayOf } from '@/lib/dates';

export interface DetoxStyleDef {
  value: DetoxStyle;
  title: string;
  blurb: string;
}

export const DETOX_STYLES: DetoxStyleDef[] = [
  {
    value: 'quit',
    title: 'Full quit',
    blurb: 'No social media at all. A clean day means zero.',
  },
  {
    value: 'limit',
    title: 'Daily limit',
    blurb: 'Stay under your daily minutes. A clean day means under the limit.',
  },
  {
    value: 'schedule',
    title: 'Allowed days',
    blurb: 'Social media only on days you choose. Those days never touch your streak.',
  },
];

/** Monday-first weekday order for pickers/labels: Mon Tue Wed Thu Fri Sat Sun */
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function weekdayShort(day: number): string {
  return WEEKDAYS[day].slice(0, 3);
}

/** Legacy plans have no style field — they were all full-quit detoxes. */
export function planStyle(plan: Pick<Plan, 'style'>): DetoxStyle {
  return plan.style ?? 'quit';
}

export function planAllowedDays(plan: Pick<Plan, 'allowedDays'>): number[] {
  return plan.allowedDays ?? [];
}

/** Is this date an allowed (free) day under the plan's schedule? */
export function isAllowedDayForPlan(plan: Pick<Plan, 'style' | 'allowedDays'>, date: string): boolean {
  return planStyle(plan) === 'schedule' && planAllowedDays(plan).includes(weekdayOf(date));
}

/** Human-readable one-liner for a plan's style, e.g. "Daily limit · 30 min/day". */
export function styleSummary(plan: Plan): string {
  const style = planStyle(plan);
  if (style === 'limit') {
    return plan.screenTimeGoalMin != null ? `Daily limit · ${plan.screenTimeGoalMin} min/day` : 'Daily limit';
  }
  if (style === 'schedule') {
    const days = allowedDaysLabel(planAllowedDays(plan));
    return days ? `Allowed days · ${days}` : 'Allowed days';
  }
  return 'Full quit';
}

export function allowedDaysLabel(days: number[]): string {
  return WEEKDAY_ORDER.filter((d) => days.includes(d))
    .map(weekdayShort)
    .join(', ');
}

/** Style-specific form validity (platform selection is checked separately). */
export function isStyleValid(
  style: DetoxStyle,
  goalMin: number | null,
  allowedDays: number[]
): boolean {
  if (style === 'limit') return goalMin != null && goalMin > 0;
  if (style === 'schedule') return allowedDays.length >= 1 && allowedDays.length <= 6;
  return true;
}
