import Dexie, { type Table } from 'dexie';
import type { CheckIn, JournalEntry, Plan, ScreenLog, UnlockedAchievement } from '@/types';

export class DetoxDB extends Dexie {
  plans!: Table<Plan, number>;
  checkins!: Table<CheckIn, number>;
  screenLogs!: Table<ScreenLog, number>;
  journals!: Table<JournalEntry, number>;
  achievements!: Table<UnlockedAchievement, string>;

  constructor() {
    super('fallenaverage');
    this.version(1).stores({
      // ++id auto-increment; [planId+date] compound unique = one check-in per day per plan
      plans: '++id, status, createdAt',
      checkins: '++id, [planId+date], planId, date',
      screenLogs: '++id, &date',
      journals: '++id, &date',
      achievements: '&key',
    });
  }
}

export const db = new DetoxDB();
