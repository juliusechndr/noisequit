import { db } from '@/db/db';
import type { UnlockedAchievement } from '@/types';
import {
  evaluateAchievements,
  countEarlyCheckIns,
  computeScreenReduction,
  survivedCraving,
  type AchievementDef,
} from '@/lib/achievements';
import { computeStreaks } from '@/lib/streak';
import { planAllowedDays, planStyle } from '@/lib/planStyle';
import { getActivePlan } from '@/db/repo/plans';
import { listCheckins } from '@/db/repo/checkins';
import { listAllJournalEntries } from '@/db/repo/journals';
import { listAllScreenLogs } from '@/db/repo/screenLogs';

export async function listUnlocked(): Promise<UnlockedAchievement[]> {
  return db.achievements.toArray();
}

/**
 * Recomputes achievements from all data and persists any newly unlocked ones.
 * Returns the newly unlocked definitions (for celebration UI).
 */
export async function syncAchievements(): Promise<AchievementDef[]> {
  const plan = await getActivePlan();
  if (!plan?.id) return [];

  const checkins = await listCheckins(plan.id);
  const stats = computeStreaks(checkins, {
    startDate: plan.startDate,
    strict: plan.strictMode,
    allowedDays: planStyle(plan) === 'schedule' ? planAllowedDays(plan) : undefined,
  });
  const journals = await listAllJournalEntries();
  const logs = await listAllScreenLogs();

  const ctx = {
    stats,
    checkins,
    journals,
    earlyCheckIns: countEarlyCheckIns(checkins),
    sosSurvived: survivedCraving(checkins),
    screenReduction: computeScreenReduction(logs),
  };

  const unlocked = (await listUnlocked()).map((a) => a.key);
  const fresh = evaluateAchievements(ctx, unlocked);
  if (fresh.length > 0) {
    const now = new Date().toISOString();
    // bulkPut: idempotent under concurrent calls (e.g. React StrictMode double-mount)
    await db.achievements.bulkPut(fresh.map((f) => ({ key: f.key, unlockedAt: now })));
  }
  return fresh;
}
