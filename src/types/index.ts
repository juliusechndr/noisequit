export type CheckInStatus = 'success' | 'slip' | 'freeze';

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
  /** ISO datetime */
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
