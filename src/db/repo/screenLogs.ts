import { db } from '@/db/db';
import type { ScreenLog } from '@/types';

export async function getScreenLog(date: string): Promise<ScreenLog | undefined> {
  return db.screenLogs.where('date').equals(date).first();
}

export async function upsertScreenLog(log: Omit<ScreenLog, 'id'>): Promise<void> {
  const existing = await db.screenLogs.where('date').equals(log.date).first();
  if (existing?.id != null) {
    await db.screenLogs.update(existing.id, log);
    return;
  }
  await db.screenLogs.add(log);
}

/** Oldest-first list of the last n days of logs. */
export async function listRecentScreenLogs(n: number): Promise<ScreenLog[]> {
  const rows = await db.screenLogs.orderBy('date').reverse().limit(n).toArray();
  return rows.reverse();
}

export async function listAllScreenLogs(): Promise<ScreenLog[]> {
  return db.screenLogs.toArray();
}
