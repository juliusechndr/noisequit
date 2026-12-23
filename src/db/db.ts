import Dexie, { type Table } from 'dexie';
import type {
  CheckIn,
  CustomPlatform,
  IfThenPlan,
  JournalEntry,
  Plan,
  ScreenLog,
  SetupCheck,
  SlipDebrief,
  UnlockedAchievement,
  UrgeEvent,
  WeeklyReview,
} from '@/types';

const V1_STORES = {
  plans: '++id, status, createdAt',
  checkins: '++id, [planId+date], planId, date',
  screenLogs: '++id, &date',
  journals: '++id, &date',
  achievements: '&key',
};

const V2_STORES = {
  ...V1_STORES,
  customPlatforms: '++id, &name',
};

export class DetoxDB extends Dexie {
  plans!: Table<Plan, number>;
  checkins!: Table<CheckIn, number>;
  screenLogs!: Table<ScreenLog, number>;
  // archived in v2.0 (read-only via backup export; no UI)
  journals!: Table<JournalEntry, number>;
  achievements!: Table<UnlockedAchievement, string>;
  customPlatforms!: Table<CustomPlatform, number>;
  // v2.0 behaviour protocol
  setupChecks!: Table<SetupCheck, string>;
  ifThenPlans!: Table<IfThenPlan, number>;
  urgeEvents!: Table<UrgeEvent, number>;
  slipDebriefs!: Table<SlipDebrief, number>;
  weeklyReviews!: Table<WeeklyReview, number>;

  constructor() {
    super('fallenaverage');
    this.version(1).stores({ ...V1_STORES });
    this.version(2).stores({ ...V2_STORES });
    // v3 (v2.0 overhaul): behaviour-protocol tables. Plan gains optional
    // taper/window/per-app fields; journals & achievements stay stored
    // (archived) so backups remain lossless.
    this.version(3).stores({
      ...V2_STORES,
      setupChecks: '&key',
      ifThenPlans: '++id, active, createdAt',
      urgeEvents: '++id, planId, date',
      slipDebriefs: '++id, planId, date',
      weeklyReviews: '++id, &weekStart',
    });
  }
}

export const db = new DetoxDB();
