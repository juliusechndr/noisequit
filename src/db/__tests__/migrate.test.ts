import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { db, DB_NAME, LEGACY_DB_NAME, V3_STORES, migrateLegacyDatabase } from '@/db/db';
import { parseBackup } from '@/lib/backup';
import type { Plan } from '@/types';

async function clearCurrent() {
  await db.open();
  await Promise.all(db.tables.map((t) => t.clear()));
}

async function deleteLegacy() {
  if (await Dexie.exists(LEGACY_DB_NAME)) await Dexie.delete(LEGACY_DB_NAME);
}

async function seedLegacy() {
  const legacy = new Dexie(LEGACY_DB_NAME);
  legacy.version(3).stores({ ...V3_STORES });
  await legacy.open();
  const plan: Plan = {
    name: 'Legacy plan',
    platforms: ['TikTok'],
    startDate: '2026-01-05',
    endDate: null,
    screenTimeGoalMin: 60,
    freezeAllowancePerMonth: 2,
    strictMode: false,
    status: 'active',
    style: 'taper',
    baselineMin: 120,
    taperPct: 20,
    createdAt: '2026-01-05T08:00:00.000Z',
  };
  await legacy.table('plans').add(plan);
  await legacy.table('checkins').add({
    planId: 1,
    date: '2026-01-05',
    status: 'success',
    cravingsResisted: 0,
    createdAt: '2026-01-05T20:00:00.000Z',
  });
  await legacy.table('setupChecks').put({ key: 'grayscale', done: true, updatedAt: '2026-01-05T09:00:00.000Z' });
  await legacy.table('ifThenPlans').add({
    trigger: 'after dinner',
    response: 'make tea',
    active: true,
    createdAt: '2026-01-05T09:00:00.000Z',
  });
  await legacy.table('urgeEvents').add({
    planId: 1,
    date: '2026-01-06',
    trigger: 'boredom',
    replacement: 'walk',
    outcome: 'rode_out',
    createdAt: '2026-01-06T15:00:00.000Z',
  });
  await legacy.table('slipDebriefs').add({
    planId: 1,
    date: '2026-01-07',
    trigger: 'stress',
    missing: 'nothing',
    fix: 'charge phone in kitchen',
    createdAt: '2026-01-07T15:00:00.000Z',
  });
  await legacy.table('weeklyReviews').add({
    weekStart: '2026-01-05',
    adjustment: 'set OS limit',
    topTrigger: 'Boredom',
    adherencePct: 80,
    createdAt: '2026-01-11T18:00:00.000Z',
  });
  // archived-but-preserved tables
  await legacy.table('journals').add({
    date: '2026-01-05',
    mood: 4,
    energy: 3,
    note: 'legacy journal',
    tags: [],
    createdAt: '2026-01-05T21:00:00.000Z',
  });
  await legacy.table('achievements').add({ key: 'first-step', unlockedAt: '2026-01-05T20:00:00.000Z' });
  legacy.close();
}

describe('database rename', () => {
  beforeEach(async () => {
    await clearCurrent();
    await deleteLegacy();
  });

  afterEach(async () => {
    await deleteLegacy();
  });

  it('uses the new database name', () => {
    expect(DB_NAME).toBe('noisequit');
    expect(db.name).toBe('noisequit');
  });

  it('is a no-op when there is no legacy database', async () => {
    expect(await migrateLegacyDatabase()).toBe(false);
  });

  it('moves every table from the legacy database and deletes it', async () => {
    await seedLegacy();

    expect(await migrateLegacyDatabase()).toBe(true);

    expect(await db.plans.count()).toBe(1);
    expect(await db.checkins.count()).toBe(1);
    expect(await db.setupChecks.count()).toBe(1);
    expect(await db.ifThenPlans.count()).toBe(1);
    expect(await db.urgeEvents.count()).toBe(1);
    expect(await db.slipDebriefs.count()).toBe(1);
    expect(await db.weeklyReviews.count()).toBe(1);
    expect(await db.journals.count()).toBe(1);
    expect(await db.achievements.count()).toBe(1);

    const plan = await db.plans.get(1);
    expect(plan?.name).toBe('Legacy plan');
    expect(plan?.baselineMin).toBe(120);
    expect((await db.setupChecks.get('grayscale'))?.done).toBe(true);
    expect((await db.ifThenPlans.toArray())[0].trigger).toBe('after dinner');

    // old database is gone; a second call does nothing
    expect(await Dexie.exists(LEGACY_DB_NAME)).toBe(false);
    expect(await migrateLegacyDatabase()).toBe(false);
    expect(await db.plans.count()).toBe(1);
  });

  it('never overwrites a database that already has data', async () => {
    await seedLegacy();
    await db.plans.add({
      name: 'New plan',
      platforms: ['Instagram'],
      startDate: '2026-02-01',
      endDate: null,
      screenTimeGoalMin: null,
      freezeAllowancePerMonth: 2,
      strictMode: false,
      status: 'active',
      createdAt: '2026-02-01T08:00:00.000Z',
    });

    expect(await migrateLegacyDatabase()).toBe(false);
    const plans = await db.plans.toArray();
    expect(plans).toHaveLength(1);
    expect(plans[0].name).toBe('New plan');
    // legacy left untouched for manual recovery
    expect(await Dexie.exists(LEGACY_DB_NAME)).toBe(true);
  });
});

describe('backup rename compatibility', () => {
  const base = {
    exportedAt: '2026-12-23T10:00:00.000Z',
    plans: [],
    checkins: [],
    screenLogs: [],
    journals: [],
    achievements: [],
  };

  const fileOf = (obj: unknown) =>
    new File([JSON.stringify(obj)], 'backup.json', { type: 'application/json' });

  it('writes and parses the new app id', async () => {
    const parsed = await parseBackup(fileOf({ ...base, app: 'noisequit', version: 3 }));
    expect(parsed.app).toBe('noisequit');
    expect(parsed.version).toBe(3);
  });

  it('still imports pre-rename FallenAverage backups', async () => {
    const parsed = await parseBackup(fileOf({ ...base, app: 'fallenaverage', version: 2 }));
    expect(parsed.app).toBe('noisequit');
    expect(parsed.version).toBe(3);
    expect(parsed.customPlatforms).toEqual([]);
    expect(parsed.urgeEvents).toEqual([]);
  });

  it('rejects unrelated json', async () => {
    await expect(parseBackup(fileOf({ hello: 'world' }))).rejects.toThrow(
      'That does not look like a Noisequit backup file.'
    );
  });
});
