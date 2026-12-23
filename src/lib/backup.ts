import { db } from '@/db/db';
import { todayStr } from '@/lib/dates';
import { useSettings } from '@/store/settings';

export const BACKUP_APP_ID = 'noisequit';
/** Pre-rename backup files (v1–v3) carry this app id and stay importable. */
const LEGACY_APP_IDS = ['fallenaverage'];

interface Backup {
  app: typeof BACKUP_APP_ID;
  version: 3;
  exportedAt: string;
  plans: unknown[];
  checkins: unknown[];
  screenLogs: unknown[];
  journals: unknown[];
  achievements: unknown[];
  customPlatforms: unknown[];
  setupChecks: unknown[];
  ifThenPlans: unknown[];
  urgeEvents: unknown[];
  slipDebriefs: unknown[];
  weeklyReviews: unknown[];
}

const OPTIONAL_TABLES = [
  'customPlatforms',
  'setupChecks',
  'ifThenPlans',
  'urgeEvents',
  'slipDebriefs',
  'weeklyReviews',
] as const;

export async function exportBackup(): Promise<void> {
  const backup: Backup = {
    app: BACKUP_APP_ID,
    version: 3,
    exportedAt: new Date().toISOString(),
    plans: await db.plans.toArray(),
    checkins: await db.checkins.toArray(),
    screenLogs: await db.screenLogs.toArray(),
    journals: await db.journals.toArray(),
    achievements: await db.achievements.toArray(),
    customPlatforms: await db.customPlatforms.toArray(),
    setupChecks: await db.setupChecks.toArray(),
    ifThenPlans: await db.ifThenPlans.toArray(),
    urgeEvents: await db.urgeEvents.toArray(),
    slipDebriefs: await db.slipDebriefs.toArray(),
    weeklyReviews: await db.weeklyReviews.toArray(),
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `noisequit-backup-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface ImportResult {
  plans: number;
  checkins: number;
  screenLogs: number;
  journals: number;
  achievements: number;
  customPlatforms: number;
  behaviorRecords: number;
}

/** Parses and validates a backup file (v1/v2/v3). Throws friendly errors. */
export async function parseBackup(file: File): Promise<Backup> {
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const b = data as Omit<Partial<Backup>, 'version' | 'app'> & {
    version?: number;
    app?: string;
  };
  if (
    (!b.app || (b.app !== BACKUP_APP_ID && !LEGACY_APP_IDS.includes(b.app))) ||
    (b.version !== 1 && b.version !== 2 && b.version !== 3) ||
    !Array.isArray(b.plans) ||
    !Array.isArray(b.checkins) ||
    !Array.isArray(b.screenLogs) ||
    !Array.isArray(b.journals) ||
    !Array.isArray(b.achievements)
  ) {
    throw new Error('That does not look like a Noisequit backup file.');
  }
  // Older files predate later tables (and the rename) — normalize to the v3 shape.
  const normalized: Backup = {
    ...(b as Backup),
    app: BACKUP_APP_ID,
    version: 3,
    customPlatforms: [],
    setupChecks: [],
    ifThenPlans: [],
    urgeEvents: [],
    slipDebriefs: [],
    weeklyReviews: [],
  };
  for (const key of OPTIONAL_TABLES) {
    if (Array.isArray(b[key])) normalized[key] = b[key] as unknown[];
  }
  return normalized;
}

/** Restores a backup: clears current data, then inserts the backup rows. */
export async function importBackup(backup: Backup): Promise<ImportResult> {
  await db.transaction(
    'rw',
    [
      db.plans,
      db.checkins,
      db.screenLogs,
      db.journals,
      db.achievements,
      db.customPlatforms,
      db.setupChecks,
      db.ifThenPlans,
      db.urgeEvents,
      db.slipDebriefs,
      db.weeklyReviews,
    ],
    async () => {
      await Promise.all(db.tables.map((t) => t.clear()));
      await db.plans.bulkAdd(backup.plans as never[]);
      await db.checkins.bulkAdd(backup.checkins as never[]);
      await db.screenLogs.bulkAdd(backup.screenLogs as never[]);
      await db.journals.bulkAdd(backup.journals as never[]);
      await db.achievements.bulkAdd(backup.achievements as never[]);
      const addIfAny = async (table: (typeof db.tables)[number], rows: unknown[]) => {
        if (rows.length > 0) await table.bulkAdd(rows as never[]);
      };
      await addIfAny(db.customPlatforms, backup.customPlatforms);
      await addIfAny(db.setupChecks, backup.setupChecks);
      await addIfAny(db.ifThenPlans, backup.ifThenPlans);
      await addIfAny(db.urgeEvents, backup.urgeEvents);
      await addIfAny(db.slipDebriefs, backup.slipDebriefs);
      await addIfAny(db.weeklyReviews, backup.weeklyReviews);
    }
  );
  return {
    plans: backup.plans.length,
    checkins: backup.checkins.length,
    screenLogs: backup.screenLogs.length,
    journals: backup.journals.length,
    achievements: backup.achievements.length,
    customPlatforms: backup.customPlatforms.length,
    behaviorRecords:
      backup.ifThenPlans.length +
      backup.urgeEvents.length +
      backup.slipDebriefs.length +
      backup.weeklyReviews.length +
      backup.setupChecks.length,
  };
}

/** Wipes everything: database + local settings. */
export async function resetEverything(): Promise<void> {
  await Promise.all(db.tables.map((t) => t.clear()));
  useSettings.getState().resetAll();
}
