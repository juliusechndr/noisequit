import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { db } from '@/db/db';
import { useSettings } from '@/store/settings';
import { addDays, fmtHuman, fmtMinutes, mondayOf, todayStr } from '@/lib/dates';
import { planAllowedDays, planStyle, taperTargetForDate } from '@/lib/planStyle';
import { computeWeekStats, triggerLabel } from '@/lib/behavior';
import { listSlipDebriefs, listUrgeEvents, listWeeklyReviews, upsertWeeklyReview } from '@/db/repo/behavior';
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconDownload,
  IconLeafFall,
  IconTarget,
  IconWave,
} from '@/components/ui/icons';

export function ReviewPage() {
  const activePlanId = useSettings((s) => s.activePlanId);
  const today = todayStr();
  const currentMonday = mondayOf(today);

  const plan = useLiveQuery(() => (activePlanId ? db.plans.get(activePlanId) : undefined), [
    activePlanId,
  ]);
  const checkins = useLiveQuery(
    () => (activePlanId ? db.checkins.where('planId').equals(activePlanId).toArray() : []),
    [activePlanId]
  );
  const logs = useLiveQuery(() => db.screenLogs.toArray(), []);
  const urges = useLiveQuery(() => listUrgeEvents(), []);
  const debriefs = useLiveQuery(() => listSlipDebriefs(), []);
  const reviews = useLiveQuery(() => listWeeklyReviews(), []);

  const [weekStart, setWeekStart] = useState(currentMonday);
  const [adjustment, setAdjustment] = useState('');
  const [adjSeedKey, setAdjSeedKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const reportRef = useRef<HTMLTextAreaElement>(null);

  const stats = useMemo(
    () =>
      computeWeekStats({
        checkins: checkins ?? [],
        logs: logs ?? [],
        urges: urges ?? [],
        weekStart,
        today,
        allowedDays: plan && planStyle(plan) === 'schedule' ? planAllowedDays(plan) : undefined,
      }),
    [checkins, logs, urges, weekStart, today, plan]
  );

  const existingReview = (reviews ?? []).find((r) => r.weekStart === weekStart);
  // seed the adjustment box from the saved review for THIS week (derive-during-render)
  const adjKey = `${weekStart}:${existingReview?.id ?? 'none'}`;
  if (adjKey !== adjSeedKey) {
    setAdjSeedKey(adjKey);
    setAdjustment(existingReview?.adjustment ?? '');
  }
  const target = plan ? taperTargetForDate(plan, weekStart) : null;

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const logByDate = useMemo(() => new Map((logs ?? []).map((l) => [l.date, l])), [logs]);
  const checkinByDate = useMemo(() => new Map((checkins ?? []).map((c) => [c.date, c])), [checkins]);

  const triggerEntries = Object.entries(stats.triggerCounts).sort((a, b) => b[1] - a[1]);
  const maxTrigger = triggerEntries[0]?.[1] ?? 1;

  const reportText = useMemo(() => {
    if (!plan) return '';
    const lines = [
      `FallenAverage weekly report — week of ${fmtHuman(weekStart)}`,
      `Protocol: ${plan.name}`,
      `Adherence: ${stats.adherence != null ? `${Math.round(stats.adherence * 100)}% (${stats.followed} followed / ${stats.slipped} slipped)` : 'no decided days yet'}`,
      `Minutes: ${stats.avgMinutes != null ? `avg ${fmtMinutes(stats.avgMinutes)}/day over ${stats.loggedDays} logged day(s)` : 'not logged yet'}${target != null ? ` (target ≤ ${fmtMinutes(target)}/day)` : ''}`,
      `Urges: ${stats.urgeCount} · rode out ${stats.rodeOut}${stats.topTrigger ? ` · top trigger: ${triggerLabel(stats.topTrigger)}` : ''}`,
      `Slips debriefed: ${(debriefs ?? []).filter((d) => d.date >= weekStart && d.date <= today).length}`,
      `My one adjustment for next week: ${adjustment.trim() || existingReview?.adjustment || '(not chosen yet)'}`,
    ];
    return lines.join('\n');
  }, [plan, weekStart, stats, target, debriefs, adjustment, existingReview, today]);

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
    } catch {
      // clipboard API unavailable (e.g. non-secure LAN origin) — fall back to select + copy
      const el = reportRef.current;
      if (el) {
        el.focus();
        el.select();
        try {
          setCopied(document.execCommand('copy'));
        } catch {
          setCopied(false);
        }
      } else {
        setCopied(false);
      }
    }
    window.setTimeout(() => setCopied(false), 2000);
  };

  const saveReview = async () => {
    if (!adjustment.trim()) return;
    await upsertWeeklyReview({
      weekStart,
      adjustment: adjustment.trim(),
      topTrigger: stats.topTrigger ? triggerLabel(stats.topTrigger) : null,
      adherencePct: stats.adherence != null ? Math.round(stats.adherence * 100) : null,
    });
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1500);
  };

  if (!plan) {
    return (
      <div className="flex flex-col items-center gap-4 pt-16 text-center">
        <IconTarget className="w-10 h-10 text-accent" />
        <div>
          <h1 className="text-xl font-bold">No active protocol</h1>
          <p className="text-muted text-sm mt-1">Reviews need a plan first.</p>
        </div>
        <Link to="/plan">
          <Button>Set up my plan</Button>
        </Link>
      </div>
    );
  }

  const isCurrentWeek = weekStart === currentMonday;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Review</h1>
          <p className="text-sm text-muted">Week of {fmtHuman(weekStart)}</p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="surface" size="sm" aria-label="Previous week" onClick={() => setWeekStart((w) => addDays(w, -7))}>
            <IconChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="surface" size="sm" disabled={isCurrentWeek} onClick={() => setWeekStart(currentMonday)}>
            This week
          </Button>
          <Button
            variant="surface"
            size="sm"
            aria-label="Next week"
            disabled={isCurrentWeek}
            onClick={() => setWeekStart((w) => addDays(w, 7))}
          >
            <IconChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* adherence + minutes */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <div className="text-3xl font-bold tabular-nums leading-tight">
            {stats.adherence != null ? `${Math.round(stats.adherence * 100)}%` : '—'}
          </div>
          <div className="text-[11px] text-muted mt-0.5">
            adherence · {stats.followed} followed / {stats.slipped} slipped
            {stats.plannedBreaks > 0 && ` · ${stats.plannedBreaks} planned break(s)`}
          </div>
          {stats.adherence != null && (
            <div className="mt-2.5 h-2 rounded-full bg-border overflow-hidden">
              <div className="h-full bg-accent rounded-full" style={{ width: `${Math.round(stats.adherence * 100)}%` }} />
            </div>
          )}
        </Card>
        <Card className="p-4">
          <div className="text-3xl font-bold tabular-nums leading-tight">
            {stats.avgMinutes != null ? fmtMinutes(stats.avgMinutes) : '—'}
          </div>
          <div className="text-[11px] text-muted mt-0.5">
            avg minutes/day
            {target != null && ` · target ≤ ${fmtMinutes(target)}`}
          </div>
          <div className="text-[11px] text-muted mt-1">
            {stats.loggedDays} of {days.filter((d) => d <= today).length} days logged
          </div>
        </Card>
      </div>

      {/* day rows */}
      <Card className="p-4">
        <CardTitle>Daily log</CardTitle>
        <ul className="mt-2 flex flex-col divide-y divide-border">
          {days.map((d) => {
            const log = logByDate.get(d);
            const c = checkinByDate.get(d);
            const dayTarget = taperTargetForDate(plan, d);
            return (
              <li
                key={d}
                className={`flex items-center justify-between gap-3 py-2 text-sm ${d > today ? 'opacity-45' : ''}`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {c?.status === 'success' && <IconCheck className="w-4 h-4 text-accent shrink-0" />}
                  {c?.status === 'slip' && <IconLeafFall className="w-4 h-4 text-terra shrink-0" />}
                  <span className="truncate">
                    {fmtHuman(d)}
                    {d === today && <span className="text-muted"> · today</span>}
                  </span>
                </span>
                <span className="tabular-nums text-muted shrink-0">
                  {log ? fmtMinutes(log.totalMinutes) : '—'}
                  {dayTarget != null && <span className="opacity-70"> / {fmtMinutes(dayTarget)}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* urges & triggers */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <CardTitle>Urges this week</CardTitle>
          <span className="flex items-center gap-1 text-sm text-muted">
            <IconWave className="w-4 h-4" /> {stats.rodeOut}/{stats.urgeCount} rode out
          </span>
        </div>
        {triggerEntries.length === 0 ? (
          <p className="text-sm text-muted mt-2">
            No urges logged. When one hits, use the urge tool on Today — that&apos;s where the
            patterns come from.
          </p>
        ) : (
          <div className="flex flex-col gap-2 mt-3">
            {triggerEntries.map(([key, count]) => (
              <div key={key}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{triggerLabel(key)}</span>
                  <span className="text-muted tabular-nums">{count}</span>
                </div>
                <div className="h-2 rounded-full bg-border overflow-hidden">
                  <div className="h-full bg-terra rounded-full" style={{ width: `${(count / maxTrigger) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {(debriefs ?? []).filter((d) => d.date >= weekStart && d.date <= today).length > 0 && (
          <div className="mt-4 pt-3 border-t border-border">
            <CardTitle>Slip debriefs</CardTitle>
            <ul className="mt-2 flex flex-col gap-2">
              {(debriefs ?? [])
                .filter((d) => d.date >= weekStart && d.date <= today)
                .slice(0, 5)
                .map((d) => (
                  <li key={d.id} className="text-sm text-muted">
                    <span className="text-fg font-medium">{fmtHuman(d.date).split(', ')[0]}</span> ·{' '}
                    {d.trigger} → fix: <span className="text-fg">{d.fix}</span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </Card>

      {/* weekly adjustment */}
      <Card className="p-4">
        <CardTitle>One adjustment for next week</CardTitle>
        <p className="text-sm text-muted mt-2">
          Reviews fail when they produce twelve goals. Pick exactly one change — the highest-leverage
          fix from your urges and slips above.
        </p>
        <textarea
          rows={2}
          value={adjustment}
          onChange={(e) => setAdjustment(e.target.value)}
          placeholder={existingReview ? 'Your saved adjustment for this week — edit to update it' : 'e.g. OS limit on TikTok at 20 min, set tonight'}
          aria-label="One adjustment for next week"
          className="mt-3 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent resize-none"
        />
        <div className="flex items-center gap-3 mt-1">
          <Button onClick={saveReview} disabled={!adjustment.trim()}>
            Save this week&apos;s adjustment
          </Button>
          {savedFlash && (
            <span className="flex items-center gap-1 text-sm text-accent font-medium">
              <IconCheck className="w-4 h-4" /> Saved
            </span>
          )}
        </div>
        {(reviews ?? []).length > 0 && (
          <ul className="mt-4 pt-3 border-t border-border flex flex-col gap-1.5">
            {(reviews ?? []).slice(0, 4).map((r) => (
              <li key={r.id} className="text-sm text-muted">
                <span className="text-fg font-medium">{fmtHuman(r.weekStart).split(', ')[1]}</span>
                {r.adherencePct != null && ` · ${r.adherencePct}% adherence`} — {r.adjustment}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* accountability report */}
      <Card className="p-4">
        <CardTitle>Accountability report</CardTitle>
        <p className="text-sm text-muted mt-2">
          Send this to a partner or friend each week. Accountability works when it&apos;s specific
          and regular — this is both.
        </p>
        <textarea
          ref={reportRef}
          readOnly
          rows={7}
          value={reportText}
          aria-label="Weekly report text"
          className="mt-3 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-fg resize-none"
        />
        <div className="flex items-center gap-3 mt-2">
          <Button variant="surface" size="sm" onClick={copyReport}>
            <IconDownload className="w-4 h-4" /> Copy report
          </Button>
          {copied && (
            <span className="flex items-center gap-1 text-sm text-accent font-medium">
              <IconCheck className="w-4 h-4" /> Copied — paste it to your person
            </span>
          )}
        </div>
        <p className="text-xs text-muted mt-2 flex items-center gap-1.5">
          <IconClock className="w-3.5 h-3.5" />
          <span>Two minutes a week. That&apos;s the whole maintenance cost of this app.</span>
        </p>
      </Card>
    </div>
  );
}
