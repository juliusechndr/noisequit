import Dexie, { type Table } from 'dexie';
import type {
  CheckIn,
  CustomPlatform,
  JournalEntry,
  Plan,
  ScreenLog,
  UnlockedAchievement,
} from '@/types';

const V1_STORES = {
  plans: '++id, status, createdAt',
  checkins: '++id, [planId+date], planId, date',
  screenLogs: '++id, &date',
  journals: '++id, &date',
  achievements: '&key',
};

export class DetoxDB extends Dexie {
  plans!: Table<Plan, number>;
  checkins!: Table<CheckIn, number>;
  screenLogs!: Table<ScreenLog, number>;
  journals!: Table<JournalEntry, number>;
  achievements!: Table<UnlockedAchievement, string>;
  customPlatforms!: Table<CustomPlatform, number>;

  constructor() {
    super('fallenaverage');
    this.version(1).stores({ ...V1_STORES });
    // v2 (v1.1): + customPlatforms. Plan style/allowedDays are optional fields,
    // so legacy rows need no migration — helpers treat them as 'quit' / [].
    this.version(2).stores({
      ...V1_STORES,
      customPlatforms: '++id, &name',
    });
  }
}

export const db = new DetoxDB();
