import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { db } from '@/db/db';
import { computeStreaks, nextMilestone } from '@/lib/streak';
import type { AchievementDef } from '@/lib/achievements';
import { fmtHuman, fmtMinutes, greeting, todayStr, weekdayOf, WEEKDAYS } from '@/lib/dates';
import { useSettings } from '@/store/settings';
import { bumpCraving } from '@/db/repo/checkins';
import { CheckInModal } from '@/features/checkin/CheckInModal';
import { CelebrationModal } from '@/features/achievements/CelebrationModal';
import { PlanModal } from '@/features/plan/PlanModal';
import { isAllowedDayForPlan, planAllowedDays, planStyle } from '@/lib/planStyle';
import type { CheckInStatus } from '@/types';
import {
  IconCalendar,
  IconFlame,
  IconLeaf,
  IconLeafFall,
  IconSnowflake,
  IconTrophy,
  IconWave,
  MoodFaceIcon,
} from '@/components/ui/icons';
import { cx } from '@/lib/cx';

export function HomePage() {
  const displayName = useSettings((s) => s.displayName);
  const activePlanId = useSettings((s) => s.activePlanId);

  const plan = useLiveQuery(() => (activePlanId ? db.plans.get(activePlanId) : undefined), [
    activePlanId,
  ]);
  const checkins = useLiveQuery(
    () => (activePlanId ? db.checkins.where('planId').equals(activePlanId).toArray() : []),
    [activePlanId]
  );
  const todayLog = useLiveQuery(() => db.screenLogs.where('date').equals(todayStr()).first());
  const lastJournal = useLiveQuery(() => db.journals.orderBy('date').reverse().limit(1).first());
  const unlockedCount = useLiveQuery(() => db.achievements.count());

  const today = todayStr();
  const stats = useMemo(
    () =>
      plan
        ? computeStreaks(checkins ?? [], {
            startDate: plan.startDate,
            strict: plan.strictMode,
            allowedDays: planStyle(plan) === 'schedule' ? planAllowedDays(plan) : undefined,
          })
        : null,
    [checkins, plan]
  );
  const todayCheckin = checkins?.find((c) => c.date === today);
  const totalCravings = (checkins ?? []).reduce((s, c) => s + c.cravingsResisted, 0);

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [preset, setPreset] = useState<CheckInStatus | undefined>(undefined);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [badges, setBadges] = useState<AchievementDef[]>([]);
  const [sosPulse, setSosPulse] = useState(false);

  const openCheckIn = (status?: CheckInStatus) => {
    setPreset(status);
    setCheckInOpen(true);
  };

  const handleSOS = async () => {
    if (!plan?.id) return;
    await bumpCraving(plan.id, today);
    setSosPulse(true);
    window.setTimeout(() => setSosPulse(false), 2200);
  };

  const freezeLeft =
    plan && stats ? Math.max(0, plan.freezeAllowancePerMonth - stats.freezesUsedThisMonth) : 0;

  const milestone = stats ? nextMilestone(stats.best) : null;

  if (!plan) {
    return (
      <div className="flex flex-col items-center gap-5 pt-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-sage-50 dark:bg-sage-900/40 text-accent">
          <IconLeaf className="w-8 h-8" />
        </span>
        <div>
          <h1 className="text-2xl font-bold">No active detox</h1>
          <p className="text-muted mt-1">Create a plan and start your first streak.</p>
        </div>
        <Button size="lg" onClick={() => setPlanModalOpen(true)}>
          Create a detox plan
        </Button>
        <PlanModal open={planModalOpen} onClose={() => setPlanModalOpen(false)} />
      </div>
    );
  }

  const style = planStyle(plan);
  const allowedToday = isAllowedDayForPlan(plan, today);
  const limitGoal = plan.screenTimeGoalMin;
  const limitSuggestion =
    style === 'limit' && limitGoal != null && todayLog
      ? todayLog.totalMinutes <= limitGoal
        ? 'success'
        : 'slip'
      : null;

  const successWording =
    style === 'limit'
      ? `Today counts as clean — under your ${limitGoal != null ? fmtMinutes(limitGoal) : ''} limit`
      : 'Today is a clean day';

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">
          {greeting()}, {displayName || 'friend'}
        </h1>
        <p className="text-muted text-sm">{fmtHuman(today)}</p>
      </div>

      {/* streak ring */}
      {stats && (
        <Card className="p-6 flex flex-col items-center gap-3">
          <ProgressRing value={milestone ? stats.current : 1} max={milestone ?? 1} size={190}>
            <IconFlame className="w-6 h-6 text-accent" />
            <span className="text-4xl font-bold tabular-nums leading-none mt-1">{stats.current}</span>
            <span className="text-muted text-xs mt-1">day streak</span>
          </ProgressRing>
          <p className="text-muted text-sm text-center">
            {milestone
              ? `${milestone - stats.current} more ${milestone - stats.current === 1 ? 'day' : 'days'} to your next milestone (${milestone}-day)`
              : 'Every milestone conquered. Legendary.'}
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {plan.platforms.map((p) => (
              <span
                key={p}
                className="flex items-center gap-1.5 text-xs bg-sage-50 dark:bg-sage-900/40 text-muted rounded-full px-2.5 py-1"
              >
                <PlatformIcon name={p} size={13} />
                {p}
              </span>
            ))}
          </div>
        </Card>
      )}

      {/* today's check-in */}
      <Card className="p-4">
        {allowedToday ? (
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-50 dark:bg-sage-900/40 text-accent">
              <IconCalendar className="w-6 h-6" />
            </span>
            <div>
              <div className="font-medium">Free day today</div>
              <p className="text-sm text-muted mt-0.5">
                {WEEKDAYS[weekdayOf(today)]} is an allowed day in your schedule. Use social media
                guilt-free — your streak is untouched and no check-in is needed.
              </p>
            </div>
          </div>
        ) : todayCheckin?.status ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {todayCheckin.status === 'success' && <IconLeaf className="w-7 h-7 text-accent shrink-0" />}
              {todayCheckin.status === 'slip' && <IconLeafFall className="w-7 h-7 text-terra shrink-0" />}
              {todayCheckin.status === 'freeze' && <IconSnowflake className="w-7 h-7 text-muted shrink-0" />}
              <div className="leading-tight">
                <div className="font-medium">
                  {todayCheckin.status === 'success'
                    ? successWording
                    : todayCheckin.status === 'slip'
                      ? 'Today was a slip — tomorrow is fresh'
                      : 'Today is frozen — streak is safe'}
                </div>
                {todayCheckin.cravingsResisted > 0 && (
                  <div className="text-sm text-muted">
                    {todayCheckin.cravingsResisted} craving
                    {todayCheckin.cravingsResisted === 1 ? '' : 's'} resisted
                  </div>
                )}
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => openCheckIn()}>
              Edit
            </Button>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-1">
              <CardTitle>How did today go?</CardTitle>
              {todayCheckin && todayCheckin.cravingsResisted > 0 && (
                <span className="text-xs text-muted">
                  {todayCheckin.cravingsResisted} craving
                  {todayCheckin.cravingsResisted === 1 ? '' : 's'} resisted today
                </span>
              )}
            </div>
            {limitSuggestion && todayLog && (
              <p className="text-sm text-muted mb-3">
                Your log shows <span className="font-medium text-fg">{fmtMinutes(todayLog.totalMinutes)}</span> today
                {limitSuggestion === 'success'
                  ? ` — under your ${fmtMinutes(limitGoal ?? 0)} limit. Looks like a clean day.`
                  : ` — over your ${fmtMinutes(limitGoal ?? 0)} limit.`}
              </p>
            )}
            <div className="grid grid-cols-3 gap-2 mt-2">
              <Button
                className="flex-col h-16 gap-1 bg-sage-600 hover:bg-sage-700"
                onClick={() => openCheckIn('success')}
              >
                <IconLeaf className="w-5 h-5" />
                <span className="text-xs">{style === 'limit' ? 'Under limit' : 'Stayed clean'}</span>
              </Button>
              <Button
                variant="surface"
                className="flex-col h-16 gap-1 text-terra border-terra/40 hover:border-terra"
                onClick={() => openCheckIn('slip')}
              >
                <IconLeafFall className="w-5 h-5" />
                <span className="text-xs">I slipped</span>
              </Button>
              <Button
                variant="surface"
                className="flex-col h-16 gap-1"
                onClick={() => openCheckIn('freeze')}
                disabled={freezeLeft <= 0}
                title={freezeLeft <= 0 ? 'No freezes left this month' : `${freezeLeft} left this month`}
              >
                <IconSnowflake className="w-5 h-5" />
                <span className="text-xs">{freezeLeft > 0 ? `Freeze (${freezeLeft})` : 'No freezes'}</span>
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* craving SOS */}
      {!allowedToday && (
        <button
          onClick={handleSOS}
          className={cx(
            'flex items-center justify-center gap-2 h-12 rounded-2xl border-2 border-dashed transition-colors',
            sosPulse
              ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent'
              : 'border-border text-muted hover:border-accent/50 hover:text-fg'
          )}
        >
          {sosPulse ? (
            <span className="flex items-center gap-2 font-medium text-sm">
              <IconWave className="w-5 h-5" /> Ride it out — it passes. Craving counted.
            </span>
          ) : (
            <>
              <IconWave className="w-5 h-5" />
              <span className="font-medium text-sm">Craving? Tap to log it</span>
            </>
          )}
        </button>
      )}

      {/* quick stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-3">
          <StatBox label="Best streak" value={`${stats.best}`} unit="days" />
          <StatBox label="Clean days" value={`${stats.totalCleanDays}`} unit="total" />
          <StatBox label="Cravings beat" value={`${totalCravings}`} unit="all time" />
        </div>
      )}

      {/* screen time mini */}
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle>Screen time today</CardTitle>
            {todayLog ? (
              <>
                <div className="text-lg font-semibold mt-1.5 tabular-nums">
                  {fmtMinutes(todayLog.totalMinutes)}
                  {plan.screenTimeGoalMin != null && (
                    <span className="text-sm text-muted font-normal">
                      {' '}
                      / {fmtMinutes(plan.screenTimeGoalMin)}
                    </span>
                  )}
                </div>
                {plan.screenTimeGoalMin != null && (
                  <div className="mt-2 h-2 rounded-full bg-border overflow-hidden">
                    <div
                      className={cx(
                        'h-full rounded-full transition-all',
                        todayLog.totalMinutes > plan.screenTimeGoalMin ? 'bg-terra' : 'bg-accent'
                      )}
                      style={{
                        width: `${Math.min(100, (todayLog.totalMinutes / Math.max(1, plan.screenTimeGoalMin)) * 100)}%`,
                      }}
                    />
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-muted mt-1">Not logged yet today.</p>
            )}
          </div>
          <Link
            to="/log"
            className="shrink-0 text-sm font-medium text-accent hover:underline underline-offset-2"
          >
            {todayLog ? 'Open log →' : 'Log it →'}
          </Link>
        </div>
      </Card>

      {/* journal snippet */}
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <CardTitle>Journal</CardTitle>
            {lastJournal ? (
              <div className="mt-1.5 flex items-start gap-2 min-w-0">
                <MoodFaceIcon
                  level={lastJournal.mood}
                  className="w-6 h-6 shrink-0 text-accent"
                />
                <p className="text-sm text-muted line-clamp-2">{lastJournal.note || 'No note'}</p>
              </div>
            ) : (
              <p className="text-sm text-muted mt-1">How&apos;s the detox feeling? Write it down.</p>
            )}
          </div>
          <Link
            to="/journal"
            className="shrink-0 text-sm font-medium text-accent hover:underline underline-offset-2"
          >
            {lastJournal ? 'Open →' : 'Write →'}
          </Link>
        </div>
      </Card>

      {/* achievements teaser */}
      <Link to="/achievements" className="block">
        <Card className="p-4 flex items-center justify-between hover:border-accent/40 transition-colors">
          <div className="flex items-center gap-3">
            <IconTrophy className="w-5 h-5 text-accent" />
            <span className="text-sm font-medium">Achievements</span>
          </div>
          <span className="text-sm text-muted tabular-nums">{unlockedCount ?? 0} / 14</span>
        </Card>
      </Link>

      {plan?.id != null && (
        <CheckInModal
          open={checkInOpen}
          onClose={() => setCheckInOpen(false)}
          plan={plan}
          date={today}
          existing={todayCheckin}
          presetStatus={preset}
          onSaved={(fresh) => {
            if (fresh.length > 0) setBadges(fresh);
          }}
        />
      )}
      <CelebrationModal badges={badges} onClose={() => setBadges([])} />
    </div>
  );
}

function StatBox({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <Card className="p-3 text-center">
      <div className="text-2xl font-bold tabular-nums leading-tight">{value}</div>
      <div className="text-[11px] text-muted">
        {label} <span className="opacity-70">· {unit}</span>
      </div>
    </Card>
  );
}
