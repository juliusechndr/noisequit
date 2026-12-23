import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { db } from '@/db/db';
import { computeStreaks, nextMilestone } from '@/lib/streak';
import type { AchievementDef } from '@/lib/achievements';
import { fmtHuman, fmtMinutes, greeting, todayStr } from '@/lib/dates';
import { platformEmoji } from '@/lib/platforms';
import { useSettings } from '@/store/settings';
import { bumpCraving } from '@/db/repo/checkins';
import { CheckInModal } from '@/features/checkin/CheckInModal';
import { CelebrationModal } from '@/features/achievements/CelebrationModal';
import { PlanModal } from '@/features/plan/PlanModal';
import type { CheckInStatus } from '@/types';
import { IconFlame, IconTrophy, IconLeaf } from '@/components/ui/icons';
import { cx } from '@/lib/cx';

const MOOD_EMOJI = ['😖', '😕', '😐', '🙂', '😄'];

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
    () => (plan ? computeStreaks(checkins ?? [], { startDate: plan.startDate, strict: plan.strictMode }) : null),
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
        <span className="text-5xl" aria-hidden="true">🌿</span>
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
          <ProgressRing
            value={milestone ? stats.current : 1}
            max={milestone ?? 1}
            size={190}
          >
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
                className="text-xs bg-sage-50 dark:bg-sage-900/40 text-muted rounded-full px-2.5 py-1"
              >
                {platformEmoji(p)} {p}
              </span>
            ))}
          </div>
        </Card>
      )}

      {/* today's check-in */}
      <Card className="p-4">
        {todayCheckin?.status ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-2xl" aria-hidden="true">
                {todayCheckin.status === 'success'
                  ? '🌿'
                  : todayCheckin.status === 'slip'
                    ? '🍂'
                    : '❄️'}
              </span>
              <div className="leading-tight">
                <div className="font-medium">
                  {todayCheckin.status === 'success'
                    ? 'Today is a clean day'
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
            <div className="flex items-center justify-between mb-3">
              <CardTitle>How did today go?</CardTitle>
              {todayCheckin && todayCheckin.cravingsResisted > 0 && (
                <span className="text-xs text-muted">
                  {todayCheckin.cravingsResisted} craving
                  {todayCheckin.cravingsResisted === 1 ? '' : 's'} resisted today
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Button
                className="flex-col h-16 gap-1 bg-sage-600 hover:bg-sage-700"
                onClick={() => openCheckIn('success')}
              >
                <IconLeaf className="w-5 h-5" />
                <span className="text-xs">Stayed clean</span>
              </Button>
              <Button
                variant="surface"
                className="flex-col h-16 gap-1 text-terra border-terra/40 hover:border-terra"
                onClick={() => openCheckIn('slip')}
              >
                <span aria-hidden="true">🍂</span>
                <span className="text-xs">I slipped</span>
              </Button>
              <Button
                variant="surface"
                className="flex-col h-16 gap-1"
                onClick={() => openCheckIn('freeze')}
                disabled={freezeLeft <= 0}
                title={freezeLeft <= 0 ? 'No freezes left this month' : `${freezeLeft} left this month`}
              >
                <span aria-hidden="true">❄️</span>
                <span className="text-xs">{freezeLeft > 0 ? `Freeze (${freezeLeft})` : 'No freezes'}</span>
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* craving SOS */}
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
          <span className="font-medium text-sm">🌊 Ride it out — it passes. Craving counted.</span>
        ) : (
          <>
            <span aria-hidden="true">🌊</span>
            <span className="font-medium text-sm">Craving? Tap to log it</span>
          </>
        )}
      </button>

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
                <span className="text-xl shrink-0" aria-hidden="true">
                  {MOOD_EMOJI[Math.min(4, Math.max(0, lastJournal.mood - 1))]}
                </span>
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
