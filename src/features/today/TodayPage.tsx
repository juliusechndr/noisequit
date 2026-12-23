import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { db } from '@/db/db';
import { useSettings } from '@/store/settings';
import { fmtHuman, fmtMinutes, greeting, todayStr } from '@/lib/dates';
import {
  isAllowedDayForPlan,
  planStyle,
  taperBaselineMin,
  taperTargetForDate,
  taperWeekIndex,
} from '@/lib/planStyle';
import { SETUP_GUIDE_ITEMS } from '@/lib/behavior';
import { upsertCheckIn } from '@/db/repo/checkins';
import { upsertScreenLog } from '@/db/repo/screenLogs';
import { getSlipDebrief, listIfThenPlans } from '@/db/repo/behavior';
import { UrgeModal } from '@/features/today/UrgeModal';
import { SlipDebriefModal } from '@/features/today/SlipDebriefModal';
import type { CheckInStatus } from '@/types';
import {
  IconCalendar,
  IconCheck,
  IconClock,
  IconLeafFall,
  IconList,
  IconSnowflake,
  IconTarget,
  IconWave,
} from '@/components/ui/icons';
import { cx } from '@/lib/cx';

const QUICK_MINUTES = [0, 15, 30, 45, 60, 90, 120];

export function TodayPage() {
  const displayName = useSettings((s) => s.displayName);
  const activePlanId = useSettings((s) => s.activePlanId);
  const today = todayStr();

  const plan = useLiveQuery(() => (activePlanId ? db.plans.get(activePlanId) : undefined), [
    activePlanId,
  ]);
  const checkins = useLiveQuery(
    () => (activePlanId ? db.checkins.where('planId').equals(activePlanId).toArray() : []),
    [activePlanId]
  );
  const todayLog = useLiveQuery(() => db.screenLogs.where('date').equals(today).first());
  const ifThens = useLiveQuery(() => listIfThenPlans(), []);
  const setupChecks = useLiveQuery(() => db.setupChecks.toArray(), []);
  const urgesToday = useLiveQuery(() => db.urgeEvents.where('date').equals(today).toArray(), [today]);
  const debrief = useLiveQuery(
    () => (plan?.id != null ? getSlipDebrief(plan.id, today) : undefined),
    [plan?.id, today]
  );

  const [urgeOpen, setUrgeOpen] = useState(false);
  const [debriefOpen, setDebriefOpen] = useState(false);
  const [quick, setQuick] = useState('');
  const [quickKey, setQuickKey] = useState<string | null>(null);
  const [quickSaved, setQuickSaved] = useState(false);

  const todayCheckin = checkins?.find((c) => c.date === today);
  const activeIfThens = useMemo(() => (ifThens ?? []).filter((p) => p.active), [ifThens]);

  // seed the quick-log input from today's stored log (derive-during-render)
  const logKey = todayLog ? `log-${todayLog.id}-${todayLog.totalMinutes}` : 'none';
  if (quickKey !== logKey) {
    setQuickKey(logKey);
    setQuick(todayLog ? String(todayLog.totalMinutes) : '');
  }

  const incompleteSetup = useMemo(() => {
    const done = new Set((setupChecks ?? []).filter((c) => c.done).map((c) => c.key));
    return SETUP_GUIDE_ITEMS.filter((i) => !done.has(i.key));
  }, [setupChecks]);

  const saveQuick = async () => {
    const mins = Math.max(0, Number(quick) || 0);
    await upsertScreenLog({ date: today, totalMinutes: mins, apps: todayLog?.apps ?? [] });
    setQuickSaved(true);
    window.setTimeout(() => setQuickSaved(false), 1500);
  };

  if (!plan) {
    return (
      <div className="flex flex-col items-center gap-5 pt-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-sage-50 dark:bg-sage-900/40 text-accent">
          <IconTarget className="w-8 h-8" />
        </span>
        <div>
          <h1 className="text-2xl font-bold">No active protocol</h1>
          <p className="text-muted mt-1">Set up your detox plan — it takes two minutes.</p>
        </div>
        <Link to="/plan">
          <Button size="lg">Set up my plan</Button>
        </Link>
      </div>
    );
  }

  const style = planStyle(plan);
  const allowedToday = isAllowedDayForPlan(plan, today);
  const status = todayCheckin?.status ?? null;
  const target = taperTargetForDate(plan, today);
  const rodeOutToday = (urgesToday ?? []).filter((u) => u.outcome === 'rode_out').length;

  const verify = async (next: CheckInStatus) => {
    if (plan.id == null) return;
    await upsertCheckIn({
      planId: plan.id,
      date: today,
      status: next,
      cravingsResisted: todayCheckin?.cravingsResisted ?? 0,
      note: todayCheckin?.note,
    });
    if (next === 'slip') setDebriefOpen(true);
  };

  const nowHHMM = (() => {
    const n = new Date();
    return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
  })();
  const windowOpen =
    plan.windowStart && plan.windowEnd ? nowHHMM >= plan.windowStart && nowHHMM < plan.windowEnd : null;

  const protocolHeadline =
    style === 'taper'
      ? `Today's target: ≤ ${target != null ? fmtMinutes(target) : '—'}`
      : style === 'schedule'
        ? allowedToday
          ? 'Free day — social media is allowed today'
          : 'Detox day — no feeds today'
        : 'Full quit — no social media today';

  const protocolSub =
    style === 'taper'
      ? `Week ${taperWeekIndex(plan, today) + 1} of your taper · baseline ${fmtMinutes(taperBaselineMin(plan))}/day`
      : style === 'schedule'
        ? plan.windowStart && plan.windowEnd
          ? `Window today: ${plan.windowStart}–${plan.windowEnd}${windowOpen ? ' · open now' : ''}`
          : 'No daily window set — allowed days are fully free'
        : 'Zero is the target. Every followed day counts.';

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">
          {greeting()}, {displayName || 'friend'}
        </h1>
        <p className="text-muted text-sm">{fmtHuman(today)}</p>
      </div>

      {/* protocol */}
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-50 dark:bg-sage-900/40 text-accent">
            <IconTarget className="w-6 h-6" />
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-lg leading-snug">{protocolHeadline}</div>
            <p className="text-sm text-muted mt-0.5">{protocolSub}</p>
            <div className="flex flex-wrap gap-1.5 mt-2.5">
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
            {style === 'taper' && target != null && todayLog && (
              <div className="mt-3">
                <div className="h-2 rounded-full bg-border overflow-hidden">
                  <div
                    className={cx(
                      'h-full rounded-full transition-all',
                      todayLog.totalMinutes > target ? 'bg-terra' : 'bg-accent'
                    )}
                    style={{ width: `${Math.min(100, (todayLog.totalMinutes / Math.max(1, target)) * 100)}%` }}
                  />
                </div>
                <p className="text-xs text-muted mt-1">
                  Logged so far: {fmtMinutes(todayLog.totalMinutes)} of {fmtMinutes(target)}
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* verification */}
      <Card className="p-4">
        {allowedToday ? (
          <div className="flex items-start gap-3">
            <IconCalendar className="w-6 h-6 text-accent shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Allowed day — nothing to verify</div>
              <p className="text-sm text-muted mt-0.5">
                Social media is on today&apos;s schedule. Enjoy it without logging anything; it
                does not count for or against your adherence.
              </p>
            </div>
          </div>
        ) : status ? (
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {status === 'success' && <IconCheck className="w-7 h-7 text-accent shrink-0" />}
                {status === 'slip' && <IconLeafFall className="w-7 h-7 text-terra shrink-0" />}
                {status === 'freeze' && <IconSnowflake className="w-7 h-7 text-muted shrink-0" />}
                <div className="leading-tight">
                  <div className="font-medium">
                    {status === 'success'
                      ? 'Followed today'
                      : status === 'slip'
                        ? 'Slipped today — the debrief is what matters'
                        : 'Planned break today'}
                  </div>
                  <div className="text-sm text-muted">
                    {status === 'success'
                      ? 'Protocol followed. Nothing else needed.'
                      : status === 'slip'
                        ? debrief
                          ? `Fix decided: ${debrief.fix}`
                          : 'Take sixty seconds to debrief it below.'
                        : 'A planned break protects the rest of the week.'}
                  </div>
                </div>
              </div>
              {status !== 'success' && (
                <Button variant="ghost" size="sm" onClick={() => setDebriefOpen(true)}>
                  {debrief ? 'Edit debrief' : 'Debrief'}
                </Button>
              )}
            </div>
            {status === 'slip' && !debrief && (
              <Button className="w-full mt-3" variant="surface" onClick={() => setDebriefOpen(true)}>
                Debrief this slip (1 min)
              </Button>
            )}
            <div className="flex gap-2 mt-3">
              <Button variant="ghost" size="sm" className="flex-1" onClick={() => verify('success')}>
                Actually followed it
              </Button>
              <Button variant="ghost" size="sm" className="flex-1" onClick={() => verify('slip')}>
                Actually slipped
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <CardTitle>How did today go?</CardTitle>
            <div className="grid grid-cols-3 gap-2 mt-3">
              <Button className="flex-col h-16 gap-1 bg-sage-600 hover:bg-sage-700" onClick={() => verify('success')}>
                <IconCheck className="w-5 h-5" />
                <span className="text-xs">Followed plan</span>
              </Button>
              <Button
                variant="surface"
                className="flex-col h-16 gap-1 text-terra border-terra/40 hover:border-terra"
                onClick={() => verify('slip')}
              >
                <IconLeafFall className="w-5 h-5" />
                <span className="text-xs">I slipped</span>
              </Button>
              <Button variant="surface" className="flex-col h-16 gap-1" onClick={() => verify('freeze')}>
                <IconSnowflake className="w-5 h-5" />
                <span className="text-xs">Planned break</span>
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* urge tool entry */}
      {!allowedToday && (
        <button
          onClick={() => setUrgeOpen(true)}
          className="flex items-center justify-center gap-2 h-14 rounded-2xl border-2 border-dashed border-accent/50 text-accent hover:bg-sage-50 dark:hover:bg-sage-900/30 transition-colors"
        >
          <IconWave className="w-6 h-6" />
          <span className="font-semibold text-sm">
            Urge right now? Open the 90-second tool
            {(urgesToday?.length ?? 0) > 0 && (
              <span className="block text-xs font-normal text-muted">
                Today: {urgesToday?.length} urge(s) · {rodeOutToday} rode out
              </span>
            )}
          </span>
        </button>
      )}

      {/* if-then plans */}
      {activeIfThens.length > 0 && (
        <Card className="p-4">
          <CardTitle>Your if–then plans</CardTitle>
          <ul className="mt-2 flex flex-col gap-1.5">
            {activeIfThens.map((p) => (
              <li key={p.id} className="text-sm text-muted">
                <span className="text-fg font-medium">If</span> {p.trigger}{' '}
                <span className="text-fg font-medium">then</span> {p.response}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* setup nudge */}
      {incompleteSetup.length > 0 && (
        <Card className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <IconList className="w-6 h-6 text-accent shrink-0" />
            <div className="min-w-0">
              <div className="font-medium text-sm">Setup is your strongest lever</div>
              <p className="text-sm text-muted truncate">
                {incompleteSetup.length} friction step{incompleteSetup.length === 1 ? '' : 's'} left —
                next: {incompleteSetup[0].title}
              </p>
            </div>
          </div>
          <Link to="/plan" className="shrink-0 text-sm font-medium text-accent hover:underline underline-offset-2">
            Open Plan →
          </Link>
        </Card>
      )}

      {/* 5-second quick log */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <CardTitle>Today&apos;s minutes (5-second log)</CardTitle>
          {quickSaved && (
            <span className="flex items-center gap-1 text-sm text-accent font-medium">
              <IconCheck className="w-4 h-4" /> Saved
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {QUICK_MINUTES.map((m) => (
            <button
              key={m}
              onClick={() => setQuick(String(m))}
              aria-pressed={quick === String(m)}
              className={cx(
                'h-9 px-3 rounded-full border text-sm tabular-nums transition-colors',
                quick === String(m)
                  ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
                  : 'border-border text-muted hover:border-accent/40 hover:text-fg'
              )}
            >
              {m}m
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 mt-3">
          <div className="flex items-center gap-2 flex-1">
            <IconClock className="w-5 h-5 text-muted shrink-0" />
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={quick}
              onChange={(e) => setQuick(e.target.value)}
              placeholder="Minutes today"
              aria-label="Minutes today"
              className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg tabular-nums placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
            />
          </div>
          <Button onClick={saveQuick} disabled={quick === ''}>
            Save
          </Button>
        </div>
        <p className="text-xs text-muted mt-2">
          Best from your phone&apos;s own Digital Wellbeing / Screen Time report.
        </p>
      </Card>

      {plan.id != null && (
        <>
          <UrgeModal
            open={urgeOpen}
            onClose={() => setUrgeOpen(false)}
            planId={plan.id}
            onUsedAnyway={() => {
              if (status == null) void verify('slip');
            }}
          />
          <SlipDebriefModal
            open={debriefOpen}
            onClose={() => setDebriefOpen(false)}
            planId={plan.id}
            date={today}
            existing={debrief}
          />
        </>
      )}
    </div>
  );
}
