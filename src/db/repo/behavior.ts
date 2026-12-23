import { db } from '@/db/db';
import type { IfThenPlan, SlipDebrief, UrgeEvent, WeeklyReview } from '@/types';

// ---- setup checklist -------------------------------------------------------

export async function getSetupChecks(): Promise<Record<string, boolean>> {
  const rows = await db.setupChecks.toArray();
  return Object.fromEntries(rows.map((r) => [r.key, r.done]));
}

export async function setSetupCheck(key: string, done: boolean): Promise<void> {
  await db.setupChecks.put({ key, done, updatedAt: new Date().toISOString() });
}

// ---- if-then plans ---------------------------------------------------------

export async function listIfThenPlans(): Promise<IfThenPlan[]> {
  return db.ifThenPlans.orderBy('createdAt').toArray();
}

export async function addIfThenPlan(trigger: string, response: string): Promise<void> {
  await db.ifThenPlans.add({
    trigger: trigger.trim(),
    response: response.trim(),
    active: true,
    createdAt: new Date().toISOString(),
  });
}

export async function setIfThenActive(id: number, active: boolean): Promise<void> {
  await db.ifThenPlans.update(id, { active });
}

export async function deleteIfThenPlan(id: number): Promise<void> {
  await db.ifThenPlans.delete(id);
}

// ---- urge events -----------------------------------------------------------

export async function listUrgeEvents(): Promise<UrgeEvent[]> {
  // createdAt is not indexed on this table — sort in memory (orderBy would throw)
  const rows = await db.urgeEvents.toArray();
  return rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function addUrgeEvent(
  input: Omit<UrgeEvent, 'id' | 'createdAt' | 'date'>
): Promise<void> {
  const now = new Date();
  await db.urgeEvents.add({ ...input, date: now.toISOString().slice(0, 10), createdAt: now.toISOString() });
}

// ---- slip debriefs ---------------------------------------------------------

export async function listSlipDebriefs(): Promise<SlipDebrief[]> {
  // createdAt is not indexed on this table — sort in memory (orderBy would throw)
  const rows = await db.slipDebriefs.toArray();
  return rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function addSlipDebrief(input: Omit<SlipDebrief, 'id' | 'createdAt'>): Promise<void> {
  await db.slipDebriefs.add({ ...input, createdAt: new Date().toISOString() });
}

export async function getSlipDebrief(planId: number, date: string): Promise<SlipDebrief | undefined> {
  const rows = await db.slipDebriefs.where('date').equals(date).toArray();
  return rows.find((r) => r.planId === planId);
}

export async function updateSlipDebrief(
  id: number,
  input: Omit<SlipDebrief, 'id' | 'createdAt'>
): Promise<void> {
  await db.slipDebriefs.update(id, input);
}

// ---- weekly reviews --------------------------------------------------------

export async function listWeeklyReviews(): Promise<WeeklyReview[]> {
  return db.weeklyReviews.orderBy('weekStart').reverse().toArray();
}

export async function upsertWeeklyReview(
  input: Omit<WeeklyReview, 'id' | 'createdAt'>
): Promise<void> {
  const existing = await db.weeklyReviews.where('weekStart').equals(input.weekStart).first();
  if (existing?.id != null) {
    await db.weeklyReviews.update(existing.id, input);
    return;
  }
  await db.weeklyReviews.add({ ...input, createdAt: new Date().toISOString() });
}
