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

/** Current database name (was LEGACY_DB_NAME before the Noisequit rename). */
export const DB_NAME = 'noisequit';
/** Pre-rename database name — copied over once, then deleted (see migrateLegacyDatabase). */
export const LEGACY_DB_NAME = 'fallenaverage';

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

/** Full v3 schema — also used to open the legacy DB for migration. */
export const V3_STORES = {
  ...V2_STORES,
  setupChecks: '&key',
  ifThenPlans: '++id, active, createdAt',
  urgeEvents: '++id, planId, date',
  slipDebriefs: '++id, planId, date',
  weeklyReviews: '++id, &weekStart',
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
    super(DB_NAME);
    this.version(1).stores({ ...V1_STORES });
    this.version(2).stores({ ...V2_STORES });
    // v3 (v2.0 overhaul): behaviour-protocol tables. Plan gains optional
    // taper/window/per-app fields; journals & achievements stay stored
    // (archived) so backups remain lossless.
    this.version(3).stores({ ...V3_STORES });
  }
}

export const db = new DetoxDB();

/**
 * One-time move of local data from the pre-rename database name
 * ("fallenaverage") to the current one ("noisequit"). Safe to call on every
 * boot: it no-ops when there is no legacy database, and never overwrites a
 * database that already has data. Returns true when data was moved.
 */
export async function migrateLegacyDatabase(): Promise<boolean> {
  // Check WITHOUT opening a new empty DB: Dexie.exists() reports false when
  // the store doesn't exist, and supports IndexedDB in every modern browser.
  if (!(await Dexie.exists(LEGACY_DB_NAME))) return false;

  // Never overwrite a store the user has already started using under the new name.
  const alreadyInUse =
    (await db.plans.count()) > 0 ||
    (await db.checkins.count()) > 0 ||
    (await db.customPlatforms.count()) > 0;
  if (alreadyInUse) return false;

  const legacy = new Dexie(LEGACY_DB_NAME);
  legacy.version(3).stores({ ...V3_STORES });
  await legacy.open();

  // Snapshot first: awaiting another database's promise inside our write
  // transaction would deactivate the transaction. Read all rows, then write.
  const snapshot: Record<string, unknown[]> = {};
  try {
    for (const table of db.tables) {
      snapshot[table.name] = await legacy.table(table.name).toArray();
    }
  } finally {
    legacy.close();
  }

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const rows = snapshot[table.name] ?? [];
      if (rows.length > 0) await table.bulkAdd(rows as never[]);
    }
  });
  // Copy is complete and committed — drop the old store so this runs once.
  await Dexie.delete(LEGACY_DB_NAME);
  return true;
}
