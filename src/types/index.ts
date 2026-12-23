export type CheckInStatus = 'success' | 'slip' | 'freeze';

/** How a detox works for this plan. Legacy plans (undefined) mean 'quit'. */
export type DetoxStyle = 'quit' | 'limit' | 'schedule';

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
  /** 0..1, clean days / (clean days + slips) */
  successRate: number;
  /** best streak rebuilt after an explicit slip */
  bestStreakAfterSlip: number;
  usedFreezeThenSuccess: boolean;
}
