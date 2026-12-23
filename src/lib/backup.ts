import { db } from '@/db/db';
import { todayStr } from '@/lib/dates';
import { useSettings } from '@/store/settings';

interface Backup {
  app: 'fallenaverage';
  version: 2;
  exportedAt: string;
  plans: unknown[];
  checkins: unknown[];
  screenLogs: unknown[];
  journals: unknown[];
  achievements: unknown[];
  customPlatforms: unknown[];
}

export async function exportBackup(): Promise<void> {
  const backup: Backup = {
    app: 'fallenaverage',
    version: 2,
    exportedAt: new Date().toISOString(),
    plans: await db.plans.toArray(),
    checkins: await db.checkins.toArray(),
    screenLogs: await db.screenLogs.toArray(),
    journals: await db.journals.toArray(),
    achievements: await db.achievements.toArray(),
    customPlatforms: await db.customPlatforms.toArray(),
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fallenaverage-backup-${todayStr()}.json`;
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
}

/** Parses and validates a backup file. Throws with a friendly message on bad input. */
export async function parseBackup(file: File): Promise<Backup> {
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const b = data as Omit<Partial<Backup>, 'version'> & { version?: number };
  if (
    b.app !== 'fallenaverage' ||
    (b.version !== 1 && b.version !== 2) ||
    !Array.isArray(b.plans) ||
    !Array.isArray(b.checkins) ||
    !Array.isArray(b.screenLogs) ||
    !Array.isArray(b.journals) ||
    !Array.isArray(b.achievements)
  ) {
    throw new Error('That does not look like a FallenAverage backup file.');
  }
  // v1 files predate custom platforms — normalize to the v2 shape.
  return {
    ...(b as Backup),
    version: 2,
    customPlatforms: Array.isArray(b.customPlatforms) ? b.customPlatforms : [],
  };
}

/** Restores a backup: clears current data, then inserts the backup rows. */
export async function importBackup(backup: Backup): Promise<ImportResult> {
  await db.transaction(
    'rw',
    [db.plans, db.checkins, db.screenLogs, db.journals, db.achievements, db.customPlatforms],
    async () => {
      await Promise.all(db.tables.map((t) => t.clear()));
      await db.plans.bulkAdd(backup.plans as never[]);
      await db.checkins.bulkAdd(backup.checkins as never[]);
      await db.screenLogs.bulkAdd(backup.screenLogs as never[]);
      await db.journals.bulkAdd(backup.journals as never[]);
      await db.achievements.bulkAdd(backup.achievements as never[]);
      if (backup.customPlatforms.length > 0) {
        await db.customPlatforms.bulkAdd(backup.customPlatforms as never[]);
      }
    }
  );
  return {
    plans: backup.plans.length,
    checkins: backup.checkins.length,
    screenLogs: backup.screenLogs.length,
    journals: backup.journals.length,
    achievements: backup.achievements.length,
    customPlatforms: backup.customPlatforms.length,
  };
}

/** Wipes everything: database + local settings. */
export async function resetEverything(): Promise<void> {
  await Promise.all(db.tables.map((t) => t.clear()));
  useSettings.getState().resetAll();
}
