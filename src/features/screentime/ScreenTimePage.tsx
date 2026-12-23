import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { db } from '@/db/db';
import { addDays, fmtMinutes, fmtTick, relativeDay, todayStr } from '@/lib/dates';
import { upsertScreenLog, listRecentScreenLogs } from '@/db/repo/screenLogs';
import { syncAchievements } from '@/db/sync';
import type { AchievementDef } from '@/lib/achievements';
import type { AppUsage } from '@/types';
import { CelebrationModal } from '@/features/achievements/CelebrationModal';
import { BarTrend } from '@/components/charts/TrendCharts';
import { useSettings } from '@/store/settings';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { IconCheck, IconChevronLeft, IconChevronRight, IconPlus, IconTrash } from '@/components/ui/icons';

interface Draft {
  /** identity of the log the draft was seeded from */
  key: string;
  total: string;
  apps: AppUsage[];
}

const emptyDraft: Draft = { key: 'none', total: '', apps: [] };

function sum(list: AppUsage[]): number {
  return list.reduce((s, a) => s + (Number.isFinite(a.minutes) ? a.minutes : 0), 0);
}

export function ScreenTimePage() {
  const today = todayStr();
  const activePlanId = useSettings((s) => s.activePlanId);
  const plan = useLiveQuery(() => (activePlanId ? db.plans.get(activePlanId) : undefined), [
    activePlanId,
  ]);

  const [searchParams] = useSearchParams();
  const presetRaw = searchParams.get('date');
  const presetDate =
    presetRaw && /^\d{4}-\d{2}-\d{2}$/.test(presetRaw) && presetRaw <= today ? presetRaw : null;

  const [date, setDate] = useState(presetDate ?? today);
  const log = useLiveQuery(() => db.screenLogs.where('date').equals(date).first(), [date]);
  const recent = useLiveQuery(() => listRecentScreenLogs(7), []);

  const [badges, setBadges] = useState<AchievementDef[]>([]);
  const [savedFlash, setSavedFlash] = useState(false);

  /**
   * Draft editor state, re-seeded whenever the selected day's log resolves
   * (derive-during-render: resets only when a *different* log arrives).
   * A stale live-query result for another date is treated as "no log yet".
   */
  const logKey = log && log.date === date ? `log-${log.id}` : 'none';
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  if (logKey !== draft.key) {
    setDraft(
      log && log.date === date
        ? { key: logKey, total: String(log.totalMinutes), apps: log.apps.map((a) => ({ ...a })) }
        : { key: logKey, total: '', apps: [] }
    );
  }
  const total = draft.key === logKey ? draft.total : '';
  const apps = draft.key === logKey ? draft.apps : [];

  const chart = useMemo(() => {
    const days: string[] = [];
    for (let i = 6; i >= 0; i--) days.push(addDays(date, -i));
    const byDate = new Map((recent ?? []).map((l) => [l.date, l]));
    return days.map((d) => ({
      label: fmtTick(d),
      value: byDate.get(d)?.totalMinutes ?? 0,
    }));
  }, [recent, date]);

  const setAppMinutes = (i: number, minutes: number) =>
    setDraft((d) => {
      const next = d.apps.map((a, j) => (j === i ? { ...a, minutes } : a));
      return { ...d, apps: next, total: String(sum(next)) };
    });

  const setAppName = (i: number, name: string) =>
    setDraft((d) => ({ ...d, apps: d.apps.map((a, j) => (j === i ? { ...a, name } : a)) }));

  const removeApp = (i: number) =>
    setDraft((d) => {
      const next = d.apps.filter((_, j) => j !== i);
      return { ...d, apps: next, total: String(sum(next)) };
    });

  const addApp = (name: string) =>
    setDraft((d) =>
      d.apps.some((a) => a.name === name) ? d : { ...d, apps: [...d.apps, { name, minutes: 0 }] }
    );

  const addBlank = () =>
    setDraft((d) => ({ ...d, apps: [...d.apps, { name: '', minutes: 0 }] }));

  const save = async () => {
    const totalMinutes = Math.max(0, Number(total) || sum(apps) || 0);
    await upsertScreenLog({
      date,
      totalMinutes,
      apps: apps.filter((a) => a.name.trim() !== '' && a.minutes > 0),
    });
    const fresh = await syncAchievements();
    if (fresh.length > 0) setBadges(fresh);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1500);
  };

  const canNext = date < today;
  const goal = plan?.screenTimeGoalMin ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Screen time</h1>
        <div className="flex items-center gap-1">
          <Button
            variant="surface"
            size="sm"
            aria-label="Previous day"
            onClick={() => setDate((d) => addDays(d, -1))}
          >
            <IconChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-medium px-2 min-w-32 text-center">
            {relativeDay(date)}
          </span>
          <Button
            variant="surface"
            size="sm"
            aria-label="Next day"
            onClick={() => setDate((d) => (canNext ? addDays(d, 1) : d))}
            disabled={!canNext}
          >
            <IconChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Card className="p-4 flex flex-col gap-4">
        <CardTitle>Log your usage</CardTitle>

        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="block text-sm text-muted mb-1" htmlFor="st-total">
              Total minutes on social media
            </label>
            <input
              id="st-total"
              type="number"
              min={0}
              inputMode="numeric"
              value={total}
              onChange={(e) => setDraft((d) => ({ ...d, total: e.target.value }))}
              placeholder="e.g. 45"
              className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg tabular-nums placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
            />
          </div>
          {goal != null && total !== '' && (
            <span
              className={`text-sm font-medium pb-3 ${Number(total) > goal ? 'text-terra' : 'text-accent'}`}
            >
              {Number(total) > goal
                ? `${fmtMinutes(Number(total) - goal)} over`
                : `${fmtMinutes(goal - Number(total))} under`}
            </span>
          )}
        </div>

        {/* per-app breakdown */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted">Per-app breakdown</span>
            <span className="text-xs text-muted/70">optional</span>
          </div>
          {plan && plan.platforms.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {plan.platforms.map((p) => (
                <button
                  key={p}
                  onClick={() => addApp(p)}
                  className="flex items-center gap-1 h-8 px-2.5 rounded-full border border-border text-xs text-muted hover:border-accent/50 hover:text-fg"
                >
                  <span aria-hidden="true"><PlatformIcon name={p} size={13} /></span>+ {p}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-col gap-2">
            {apps.map((a, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-6 flex justify-center shrink-0">
                  <PlatformIcon name={a.name.trim() || 'App'} size={17} />
                </span>
                <input
                  value={a.name}
                  onChange={(e) => setAppName(i, e.target.value)}
                  aria-label={`App ${i + 1} name`}
                  className="flex-1 h-10 rounded-xl border border-border bg-bg px-3 text-sm text-fg focus:outline-2 focus:outline-accent"
                />
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={a.minutes || ''}
                  onChange={(e) => setAppMinutes(i, Number(e.target.value))}
                  aria-label={`${a.name || 'app'} minutes`}
                  className="w-24 h-10 rounded-xl border border-border bg-bg px-3 text-sm text-fg tabular-nums focus:outline-2 focus:outline-accent"
                />
                <button
                  onClick={() => removeApp(i)}
                  aria-label={`Remove ${a.name || 'app'}`}
                  className="p-2 rounded-lg text-muted hover:text-terra hover:bg-terra/10"
                >
                  <IconTrash className="w-4 h-4" />
                </button>
              </div>
            ))}
            <Button variant="ghost" size="sm" className="self-start" onClick={addBlank}>
              <IconPlus className="w-4 h-4" /> Add app
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={save} disabled={total === '' && sum(apps) === 0}>
            Save day
          </Button>
          {savedFlash && (
            <span className="flex items-center gap-1 text-sm text-accent font-medium">
              <IconCheck className="w-4 h-4" /> Saved
            </span>
          )}
        </div>
      </Card>

      <Card className="p-4">
        <CardTitle> Last 7 days</CardTitle>
        <div className="mt-3">
          <BarTrend data={chart} goal={goal} height={190} />
        </div>
        {goal != null && (
          <p className="text-xs text-muted mt-1">Dashed line: your {fmtMinutes(goal)}/day goal</p>
        )}
      </Card>

      <CelebrationModal badges={badges} onClose={() => setBadges([])} />
    </div>
  );
}
