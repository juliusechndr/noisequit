import { db } from '@/db/db';
import type { CheckIn } from '@/types';

export type CheckInDraft = Omit<CheckIn, 'id' | 'createdAt'>;

/** One check-in per (plan, day): creates or updates, preserving createdAt. */
export async function upsertCheckIn(input: CheckInDraft): Promise<number> {
  const existing = await db.checkins
    .where('[planId+date]')
    .equals([input.planId, input.date])
    .first();
  if (existing?.id != null) {
    await db.checkins.update(existing.id, { ...input });
    return existing.id;
  }
  return db.checkins.add({ ...input, createdAt: new Date().toISOString() });
}

export async function getCheckIn(
  planId: number,
  date: string
): Promise<CheckIn | undefined> {
  return db.checkins.where('[planId+date]').equals([planId, date]).first();
}

export async function listCheckins(planId: number): Promise<CheckIn[]> {
  return db.checkins.where('planId').equals(planId).toArray();
}

/**
 * The "SOS craving" tap: bumps the craving counter for today.
 * If no check-in exists yet, creates a *draft* (status null) which never
 * affects streaks until a real check-in sets the status.
 */
export async function bumpCraving(planId: number, date: string): Promise<number> {
  const existing = await db.checkins.where('[planId+date]').equals([planId, date]).first();
  if (existing?.id != null) {
    const next = existing.cravingsResisted + 1;
    await db.checkins.update(existing.id, { cravingsResisted: next });
    return next;
  }
  await db.checkins.add({
    planId,
    date,
    status: null,
    cravingsResisted: 1,
    createdAt: new Date().toISOString(),
  });
  return 1;
}

export async function deleteCheckIn(id: number): Promise<void> {
  await db.checkins.delete(id);
}
