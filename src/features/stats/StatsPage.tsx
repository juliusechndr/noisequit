import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card, CardTitle } from '@/components/ui/Card';
import { db } from '@/db/db';
import { computeStreaks, MILESTONES } from '@/lib/streak';
import { planAllowedDays, planStyle, styleSummary } from '@/lib/planStyle';
import { addDays, fmtMinutes, fmtTick, fmtHuman } from '@/lib/dates';
import { listRecentScreenLogs } from '@/db/repo/screenLogs';
import { listJournalEntries } from '@/db/repo/journals';
import { useSettings } from '@/store/settings';
import { syncAchievements } from '@/db/sync';
import { StreakCalendar } from '@/components/charts/StreakCalendar';
import { LineTrend } from '@/components/charts/TrendCharts';
import { IconTrophy } from '@/components/ui/icons';

export function StatsPage() {
  const activePlanId = useSettings((s) => s.activePlanId);
  const plan = useLiveQuery(() => (activePlanId ? db.plans.get(activePlanId) : undefined), [
    activePlanId,
  ]);
  const checkins = useLiveQuery(
    () => (activePlanId ? db.checkins.where('planId').equals(activePlanId).toArray() : []),
    [activePlanId]
  );
  const logs = useLiveQuery(() => listRecentScreenLogs(30), []);
  const journals = useLiveQuery(() => listJournalEntries(30), []);

  useEffect(() => {
    // achievements may unlock from data changes made elsewhere
    syncAchievements();
  }, []);

  const stats = useMemo(
    () =>
      plan && checkins
        ? computeStreaks(checkins, {
            startDate: plan.startDate,
            strict: plan.strictMode,
            allowedDays: planStyle(plan) === 'schedule' ? planAllowedDays(plan) : undefined,
          })
        : null,
    [checkins, plan]
  );

  const screenData = useMemo(() => {
    if (!logs) return [];
    const today = logs.length > 0 ? logs[logs.length - 1].date : undefined;
    const byDate = new Map(logs.map((l) => [l.date, l]));
    const days: string[] = [];
    const anchor = today ?? addDays(new Date().toISOString().slice(0, 10), 0);
    for (let i = 29; i >= 0; i--) days.push(addDays(anchor, -i));
    return days.map((d) => ({ label: fmtTick(d), value: byDate.get(d)?.totalMinutes ?? 0 }));
  }, [logs]);

  const moodData = useMemo(() => {
    if (!journals) return [];
    const byDate = new Map(journals.map((j) => [j.date, j.mood]));
    const days: string[] = [];
    const anchor = journals.length > 0 ? journals[0].date : undefined;
    if (!anchor) return [];
    for (let i = 29; i >= 0; i--) days.push(addDays(anchor, -i));
    return days
      .filter((d) => byDate.has(d))
      .map((d) => ({ label: fmtTick(d), value: byDate.get(d)! }));
  }, [journals]);

  if (!plan || !stats) {
    return (
      <div className="pt-16 text-center text-muted">
        <p>Create a detox plan to see your stats.</p>
        <Link to="/" className="text-accent underline underline-offset-2 text-sm mt-2 inline-block">
          Go home →
        </Link>
      </div>
    );
  }

  const nextMilestones = MILESTONES.filter((m) => m > stats.best).slice(0, 3);
  const avgScreen =
    screenData.length > 0
      ? Math.round(
          screenData.filter((d) => d.value > 0).reduce((s, d) => s + d.value, 0) /
            Math.max(1, screenData.filter((d) => d.value > 0).length)
        )
      : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Stats</h1>
        <Link
          to="/achievements"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline underline-offset-2"
        >
          <IconTrophy className="w-4 h-4" /> Achievements
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Current streak" value={`${stats.current}`} sub="days" />
        <Stat label="Best streak" value={`${stats.best}`} sub="days" />
        <Stat label="Clean days" value={`${stats.totalCleanDays}`} sub="total" />
        <Stat
          label="Success rate"
          value={`${Math.round(stats.successRate * 100)}%`}
          sub={`${stats.totalCleanDays + stats.slips} decided days`}
        />
      </div>

      <Card className="p-4">
        <CardTitle>Detox calendar</CardTitle>
        <div className="mt-3">
          <StreakCalendar
            checkins={checkins ?? []}
            weeks={16}
            allowedDays={planStyle(plan) === 'schedule' ? planAllowedDays(plan) : undefined}
          />
        </div>
        {plan.strictMode && (
          <p className="text-xs text-muted mt-2">Strict mode: missed days break the streak.</p>
        )}
      </Card>

      <Card className="p-4">
        <CardTitle>Next milestones</CardTitle>
        <div className="mt-3 flex flex-col gap-3">
          {nextMilestones.length === 0 ? (
            <p className="text-sm text-muted">Every milestone conquered. Absolute legend.</p>
          ) : (
            nextMilestones.map((m) => (
              <div key={m}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">
                    {m === 365 ? 'Year One' : `${m}-day streak`}
                  </span>
                  <span className="text-muted tabular-nums">
                    {stats.best} / {m}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-border overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${Math.min(100, (stats.best / m) * 100)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="p-4">
        <CardTitle>
          Screen time — 30 days{avgScreen > 0 && <span className="ml-2 normal-case">avg {fmtMinutes(avgScreen)}/day</span>}
        </CardTitle>
        {screenData.some((d) => d.value > 0) ? (
          <div className="mt-3">
            <LineTrend data={screenData} suffix="m" height={190} />
          </div>
        ) : (
          <p className="text-sm text-muted mt-2">
            No screen-time data yet —{' '}
            <Link to="/log" className="text-accent underline underline-offset-2">
              log your usage
            </Link>
            .
          </p>
        )}
      </Card>

      <Card className="p-4">
        <CardTitle>Mood — recent entries</CardTitle>
        {moodData.length >= 2 ? (
          <div className="mt-3">
            <LineTrend data={moodData} height={160} color="var(--terra)" />
          </div>
        ) : (
          <p className="text-sm text-muted mt-2">
            Write at least two journal entries to see your mood trend.
          </p>
        )}
      </Card>

      <Card className="p-4">
        <CardTitle>Plan</CardTitle>
        <div className="mt-2 text-sm text-muted flex flex-col gap-1">
          <div className="text-fg font-medium">{plan.name}</div>
          <div>
            Started {fmtHuman(plan.startDate)} · {styleSummary(plan)} · {plan.platforms.length} platform
            {plan.platforms.length === 1 ? '' : 's'}
            {planStyle(plan) === 'quit' && plan.screenTimeGoalMin != null && ` · goal ${fmtMinutes(plan.screenTimeGoalMin)}/day`}
          </div>
          <div>
            Freezes: {stats.freezesUsedThisMonth}/{plan.freezeAllowancePerMonth} this month ·{' '}
            {stats.freezes} used overall · {stats.slips} slip{stats.slips === 1 ? '' : 's'}
          </div>
        </div>
      </Card>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card className="p-3.5">
      <div className="text-2xl font-bold tabular-nums leading-tight">{value}</div>
      <div className="text-[11px] text-muted">
        {label} <span className="opacity-70">· {sub}</span>
      </div>
    </Card>
  );
}
