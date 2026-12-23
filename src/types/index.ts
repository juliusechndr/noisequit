export type CheckInStatus = 'success' | 'slip' | 'freeze';

/**
 * How a detox works for this plan.
 * 'taper' is the v2.0 default; 'limit' only exists on legacy plans and is
 * normalized to 'taper' by planStyle(). Undefined on old rows = 'quit'.
 */
export type DetoxStyle = 'quit' | 'taper' | 'schedule' | 'limit';

/** What to do about a platform, decided during setup. */
export type AppAction = 'delete' | 'browser' | 'timebox' | 'keep';

export interface Plan {
  id?: number;
  name: string;
  platforms: string[];
  /** Local date string, YYYY-MM-DD */
  startDate: string;
  /** Local date string, YYYY-MM-DD, or null for open-ended */
  endDate: string | null;
  screenTimeGoalMin: number | null;
  freezeAllowancePerMonth: number;
  /** Strict mode: a missed day breaks the streak */
  strictMode: boolean;
  status: 'active' | 'archived' | 'completed';
  /** Detox style; undefined on legacy plans = 'quit' */
  style?: DetoxStyle;
  /** Weekdays (0=Sun..6=Sat) social media is allowed; only for 'schedule' style */
  allowedDays?: number[];
  /** Measured/estimated baseline usage in minutes/day (taper starting point) */
  baselineMin?: number | null;
  /** Weekly taper percentage, e.g. 20 = reduce 20% per week */
  taperPct?: number;
  /** Optional daily allowed window for 'schedule' style, 'HH:MM' local */
  windowStart?: string | null;
  windowEnd?: string | null;
  /** Per-platform setup decision, keyed by platform name */
  perAppActions?: Record<string, AppAction>;
  /** ISO datetime */
  createdAt: string;
}

export interface CustomPlatform {
  id?: number;
  /** Canonical display name, e.g. "Bluesky" or a user-typed name */
  name: string;
  /** Brand slug when detected (e.g. "tiktok"), else null */
  slug: string | null;
  /** Brand/fallback color (#rrggbb) when known, else null */
  color: string | null;
  /** What the user actually typed/pasted */
  sourceInput?: string;
  createdAt: string;
}

export interface CheckIn {
  id?: number;
  planId: number;
  /** Local date string, YYYY-MM-DD */
  date: string;
  /** null = draft (craving taps only, streaks unaffected) */
  status: CheckInStatus | null;
  cravingsResisted: number;
  note?: string;
  /** ISO datetime — used for "early bird" style achievements */
  createdAt: string;
}

export interface AppUsage {
  name: string;
  minutes: number;
}

export interface ScreenLog {
  id?: number;
  /** Local date string, YYYY-MM-DD */
  date: string;
  totalMinutes: number;
  apps: AppUsage[];
}

export interface JournalEntry {
  id?: number;
  /** Local date string, YYYY-MM-DD */
  date: string;
  /** 1..5 */
  mood: number;
  /** 1..5 */
  energy: number;
  note: string;
  tags: string[];
  createdAt: string;
}

export interface UnlockedAchievement {
  key: string;
  unlockedAt: string;
}

export interface StreakStats {
  current: number;
  best: number;
  totalCleanDays: number;
  slips: number;
  freezes: number;
  freezesUsedThisMonth: number;
  /** 0..1, clean days / (clean days + slips) — now surfaced as adherence */
  successRate: number;
  /** best streak rebuilt after an explicit slip */
  bestStreakAfterSlip: number;
  usedFreezeThenSuccess: boolean;
}

// ---- v2.0 behaviour-protocol entities -------------------------------------

export type TriggerKind =
  | 'boredom'
  | 'stress'
  | 'habit'
  | 'notification'
  | 'social'
  | 'tired'
  | 'other';

export interface SetupCheck {
  key: string;
  done: boolean;
  updatedAt: string;
}

export interface IfThenPlan {
  id?: number;
  /** The cue, e.g. "After dinner I reach for my phone" */
  trigger: string;
  /** The pre-committed response */
  response: string;
  active: boolean;
  createdAt: string;
}

export interface UrgeEvent {
  id?: number;
  planId: number | null;
  date: string;
  createdAt: string;
  trigger: TriggerKind | string;
  replacement: string;
  outcome: 'rode_out' | 'used_anyway';
}

export interface SlipDebrief {
  id?: number;
  planId: number | null;
  date: string;
  /** What triggered the slip */
  trigger: string;
  /** What was missing (friction/replacement/plan gap) */
  missing: string;
  /** The one fix to add to setup */
  fix: string;
  createdAt: string;
}

export interface WeeklyReview {
  id?: number;
  /** Monday of the reviewed week, YYYY-MM-DD */
  weekStart: string;
  /** The single adjustment chosen for next week */
  adjustment: string;
  topTrigger: string | null;
  adherencePct: number | null;
  createdAt: string;
}
