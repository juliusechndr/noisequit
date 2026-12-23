import { db } from '@/db/db';
import type { Plan } from '@/types';

export async function getPlan(id: number): Promise<Plan | undefined> {
  return db.plans.get(id);
}

export async function listPlans(): Promise<Plan[]> {
  return db.plans.orderBy('createdAt').reverse().toArray();
}

/** The most recently created plan that is still active. */
export async function getActivePlan(): Promise<Plan | undefined> {
  return db.plans.where('status').equals('active').last();
}

export async function upsertPlan(plan: Plan): Promise<number> {
  if (plan.id) {
    const { id, ...changes } = plan;
    await db.plans.update(id, changes);
    return id;
  }
  const id = await db.plans.add(plan);
  return id;
}

/** Creating a new active plan archives any previous active plan (single active detox). */
export async function createActivePlan(plan: Omit<Plan, 'id'>): Promise<number> {
  await db.plans.where('status').equals('active').modify({ status: 'archived' });
  return db.plans.add(plan);
}

export async function setPlanStatus(id: number, status: Plan['status']): Promise<void> {
  await db.plans.update(id, { status });
}
