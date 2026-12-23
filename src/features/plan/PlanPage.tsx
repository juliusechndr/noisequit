import { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PlatformPicker } from '@/components/ui/PlatformPicker';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { cx } from '@/lib/cx';
import { db } from '@/db/db';
import { useSettings, type ThemeMode } from '@/store/settings';
import { createActivePlan, listPlans, setPlanStatus, upsertPlan } from '@/db/repo/plans';
import {
  addIfThenPlan,
  deleteIfThenPlan,
  getSetupChecks,
  listIfThenPlans,
  setIfThenActive,
  setSetupCheck,
} from '@/db/repo/behavior';
import { exportBackup, importBackup, parseBackup, resetEverything } from '@/lib/backup';
import { fmtHuman, todayStr } from '@/lib/dates';
import {
  WEEKDAY_ORDER,
  isStyleValid,
  planAllowedDays,
  planStyle,
  styleSummary,
  taperBaselineMin,
  taperPct,
  weekdayShort,
  DETOX_STYLES,
} from '@/lib/planStyle';
import {
  APP_ACTION_DEFS,
  REPLACEMENT_PRESETS,
  SETUP_GUIDE_ITEMS,
  appActionLabel,
  platformCheckKey,
} from '@/lib/behavior';
import type { AppAction, DetoxStyle, Plan } from '@/types';
import {
  IconBan,
  IconCalendar,
  IconCheck,
  IconDownload,
  IconList,
  IconMoon,
  IconMonitor,
  IconPlus,
  IconSun,
  IconTarget,
  IconTrash,
  IconUpload,
} from '@/components/ui/icons';

type Device = 'android' | 'ios';

interface PlanForm {
  name: string;
  platforms: string[];
  style: DetoxStyle;
  baseline: string;
  pct: number;
  allowedDays: number[];
  windowStart: string;
  windowEnd: string;
  startDate: string;
  actions: Record<string, AppAction>;
}

const emptyForm: PlanForm = {
  name: 'My detox',
  platforms: [],
  style: 'taper',
  baseline: '',
  pct: 20,
  allowedDays: [],
  windowStart: '',
  windowEnd: '',
  startDate: todayStr(),
  actions: {},
};

function formFromPlan(plan: Plan): PlanForm {
  return {
    name: plan.name,
    platforms: [...plan.platforms],
    style: planStyle(plan),
    baseline: String(taperBaselineMin(plan)),
    pct: taperPct(plan),
    allowedDays: [...planAllowedDays(plan)],
    windowStart: plan.windowStart ?? '',
    windowEnd: plan.windowEnd ?? '',
    startDate: plan.startDate,
    actions: { ...(plan.perAppActions ?? {}) },
  };
}

const MODE_ICONS: Record<string, typeof IconTarget> = {
  taper: IconTarget,
  quit: IconBan,
  schedule: IconCalendar,
};

export function PlanPage() {
  const activePlanId = useSettings((s) => s.activePlanId);
  const setActivePlanId = useSettings((s) => s.setActivePlanId);
  const displayName = useSettings((s) => s.displayName);
  const setDisplayName = useSettings((s) => s.setDisplayName);
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);

  const plan = useLiveQuery(() => (activePlanId ? db.plans.get(activePlanId) : undefined), [
    activePlanId,
  ]);
  const plans = useLiveQuery(() => listPlans(), []);
  const checks = useLiveQuery(() => getSetupChecks(), []);
  const ifThens = useLiveQuery(() => listIfThenPlans(), []);

  const [device, setDevice] = useState<Device>(
    /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'android'
  );
  const [savedFlash, setSavedFlash] = useState(false);
  const [importMsg, setImportMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // ---- protocol form (seeded from the active plan, re-seeded on plan switch)
  const formKey = plan ? `plan-${plan.id}` : 'none';
  const [seededKey, setSeededKey] = useState('none');
  const [form, setForm] = useState<PlanForm>(emptyForm);
  if (formKey !== seededKey) {
    setSeededKey(formKey);
    setForm(plan ? formFromPlan(plan) : emptyForm);
  }
  const patch = (p: Partial<PlanForm>) => setForm((f) => ({ ...f, ...p }));

  const baselineNum = form.baseline.trim() === '' ? null : Math.max(0, Number(form.baseline));
  const formValid =
    form.platforms.length > 0 && isStyleValid(form.style, baselineNum, form.allowedDays);

  const saveProtocol = async () => {
    if (!plan?.id || !formValid) return;
    const actions: Record<string, AppAction> = {};
    for (const p of form.platforms) actions[p] = form.actions[p] ?? 'timebox';
    await upsertPlan({
      ...plan,
      name: form.name.trim() || 'My detox',
      platforms: form.platforms,
      style: form.style,
      baselineMin: form.style === 'taper' ? baselineNum : (plan.baselineMin ?? null),
      taperPct: form.style === 'taper' ? form.pct : plan.taperPct,
      allowedDays: form.style === 'schedule' ? form.allowedDays : [],
      windowStart: form.style === 'schedule' && form.windowStart ? form.windowStart : null,
      windowEnd: form.style === 'schedule' && form.windowEnd ? form.windowEnd : null,
      startDate: form.startDate,
      screenTimeGoalMin: form.style === 'taper' ? baselineNum : plan.screenTimeGoalMin,
      perAppActions: actions,
    });
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1500);
  };

  const createNewPlan = async () => {
    const id = await createActivePlan({
      name: 'New detox',
      platforms: [],
      startDate: todayStr(),
      endDate: null,
      screenTimeGoalMin: null,
      freezeAllowancePerMonth: 2,
      strictMode: false,
      style: 'taper',
      baselineMin: 60,
      taperPct: 20,
      allowedDays: [],
      windowStart: null,
      windowEnd: null,
      perAppActions: {},
      status: 'active',
      createdAt: new Date().toISOString(),
    });
    setActivePlanId(id);
  };

  // ---- setup checklist -------------------------------------------------------
  const doneSet = useMemo(() => new Set(Object.entries(checks ?? {}).filter(([, v]) => v).map(([k]) => k)), [checks]);

  const perPlatformItems = useMemo(() => {
    if (!plan) return [];
    const out: { key: string; platform: string; action: AppAction; title: string }[] = [];
    for (const p of plan.platforms) {
      const action = plan.perAppActions?.[p] ?? 'timebox';
      if (action === 'keep') continue;
      const verb =
        action === 'delete'
          ? 'delete the app'
          : action === 'browser'
            ? 'move to browser-only (remove the app icon)'
            : 'set an OS time limit';
      out.push({
        key: platformCheckKey(p, action),
        platform: p,
        action,
        title: `${p}: ${verb}`,
      });
    }
    return out;
  }, [plan]);

  const totalChecks = SETUP_GUIDE_ITEMS.length + perPlatformItems.length;
  const doneChecks =
    SETUP_GUIDE_ITEMS.filter((i) => doneSet.has(i.key)).length +
    perPlatformItems.filter((i) => doneSet.has(i.key)).length;

  // ---- if-then ---------------------------------------------------------------
  const [triggerText, setTriggerText] = useState('');
  const [responseText, setResponseText] = useState('');

  const handleImport = async (file: File) => {
    try {
      const backup = await parseBackup(file);
      const ok = window.confirm(
        `Restore backup from ${fmtHuman(backup.exportedAt.slice(0, 10))}? This replaces ALL current data.`
      );
      if (!ok) return;
      const counts = await importBackup(backup);
      const restored = await listPlans();
      const active = restored.find((p) => p.status === 'active');
      if (active?.id != null) setActivePlanId(active.id);
      setImportMsg(
        `Restored ${counts.checkins} check-ins, ${counts.screenLogs} screen logs, ${counts.behaviorRecords} behaviour records.`
      );
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : 'Import failed.');
    }
  };

  const handleReset = async () => {
    const ok = window.confirm('Delete ALL data and start over? This cannot be undone.');
    if (!ok) return;
    await resetEverything();
    window.location.reload();
  };

  const otherPlans = (plans ?? []).filter((p) => p.id !== plan?.id);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">Plan</h1>
        <p className="text-muted text-sm">
          {plan ? `${plan.name} · ${styleSummary(plan)}` : 'No active plan yet'}
        </p>
      </div>

      {/* protocol + apps */}
      <Card className="p-4 flex flex-col gap-4">
        <CardTitle>Protocol & apps</CardTitle>

        <div>
          <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="pp-name">
            Plan name
          </label>
          <input
            id="pp-name"
            value={form.name}
            onChange={(e) => patch({ name: e.target.value })}
            className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg focus:outline-2 focus:outline-accent"
          />
        </div>

        <div>
          <div className="text-sm font-medium text-fg mb-2">
            Platforms in this detox <span className="text-terra">*</span>
          </div>
          <PlatformPicker
            selected={form.platforms}
            onChange={(platforms) => patch({ platforms })}
            inputId="pp-custom-platform"
          />
        </div>

        {form.platforms.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="text-sm font-medium text-fg">What happens to each app?</div>
            {form.platforms.map((p) => (
              <div key={p} className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 w-32 shrink-0 text-sm font-medium">
                  <PlatformIcon name={p} size={16} /> {p}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {APP_ACTION_DEFS.map((a) => {
                    const on = (form.actions[p] ?? 'timebox') === a.value;
                    return (
                      <button
                        key={a.value}
                        onClick={() => patch({ actions: { ...form.actions, [p]: a.value } })}
                        aria-pressed={on}
                        title={a.blurb}
                        className={cx(
                          'h-8 px-2.5 rounded-full border text-xs transition-colors',
                          on
                            ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
                            : 'border-border text-muted hover:border-accent/40 hover:text-fg'
                        )}
                      >
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div>
          <div className="text-sm font-medium text-fg mb-2">How will you detox?</div>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="Detox mode">
            {DETOX_STYLES.map((s) => {
              const Icon = MODE_ICONS[s.value];
              const on = form.style === s.value;
              return (
                <button
                  key={s.value}
                  role="radio"
                  aria-checked={on}
                  onClick={() => patch({ style: s.value })}
                  className={cx(
                    'flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition-colors',
                    on ? 'border-accent bg-sage-50 dark:bg-sage-900/40' : 'border-border'
                  )}
                >
                  <span
                    className={cx(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                      on ? 'bg-accent text-on-accent' : 'bg-sage-50 dark:bg-sage-900/40 text-muted'
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span>
                    <span className="block font-medium text-fg">{s.title}</span>
                    <span className="block text-sm text-muted">{s.blurb}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {form.style === 'taper' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="pp-baseline">
                Baseline <span className="text-terra">*</span>{' '}
                <span className="text-muted font-normal">(min/day now)</span>
              </label>
              <input
                id="pp-baseline"
                type="number"
                min={1}
                inputMode="numeric"
                value={form.baseline}
                onChange={(e) => patch({ baseline: e.target.value })}
                placeholder="e.g. 180"
                className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg tabular-nums placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
              />
              <p className="text-xs text-muted mt-1">Check Digital Wellbeing / Screen Time for today&apos;s average.</p>
            </div>
            <div>
              <div className="text-sm font-medium text-fg mb-1.5">Reduce by</div>
              <div className="flex gap-1.5">
                {[10, 20, 30].map((pct) => (
                  <button
                    key={pct}
                    onClick={() => patch({ pct })}
                    aria-pressed={form.pct === pct}
                    className={cx(
                      'h-11 px-3.5 rounded-xl border text-sm tabular-nums transition-colors',
                      form.pct === pct
                        ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
                        : 'border-border text-muted hover:border-accent/40 hover:text-fg'
                    )}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted mt-1">Per week. 20% is the sweet spot for most people.</p>
            </div>
          </div>
        )}

        {form.style === 'schedule' && (
          <div className="flex flex-col gap-3">
            <div>
              <div className="text-sm font-medium text-fg mb-2">
                Allowed days <span className="text-terra">*</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {WEEKDAY_ORDER.map((d) => {
                  const on = form.allowedDays.includes(d);
                  return (
                    <button
                      key={d}
                      onClick={() =>
                        patch({
                          allowedDays: on
                            ? form.allowedDays.filter((x) => x !== d)
                            : [...form.allowedDays, d],
                        })
                      }
                      aria-pressed={on}
                      className={cx(
                        'h-10 px-3.5 rounded-full border text-sm transition-colors',
                        on
                          ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
                          : 'border-border text-muted hover:border-accent/40 hover:text-fg'
                      )}
                    >
                      {weekdayShort(d)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-muted mb-1.5" htmlFor="pp-win-start">
                  Window start <span className="font-normal">(optional)</span>
                </label>
                <input
                  id="pp-win-start"
                  type="time"
                  value={form.windowStart}
                  onChange={(e) => patch({ windowStart: e.target.value })}
                  className="w-full h-11 rounded-xl border border-border bg-bg px-3 text-fg focus:outline-2 focus:outline-accent"
                />
              </div>
              <div>
                <label className="block text-sm text-muted mb-1.5" htmlFor="pp-win-end">
                  Window end
                </label>
                <input
                  id="pp-win-end"
                  type="time"
                  value={form.windowEnd}
                  onChange={(e) => patch({ windowEnd: e.target.value })}
                  className="w-full h-11 rounded-xl border border-border bg-bg px-3 text-fg focus:outline-2 focus:outline-accent"
                />
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="pp-start">
            Start date
          </label>
          <input
            id="pp-start"
            type="date"
            value={form.startDate}
            onChange={(e) => patch({ startDate: e.target.value })}
            className="w-full h-11 rounded-xl border border-border bg-bg px-3 text-fg focus:outline-2 focus:outline-accent"
          />
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={saveProtocol} disabled={!plan || !formValid}>
            Save protocol
          </Button>
          {savedFlash && (
            <span className="flex items-center gap-1 text-sm text-accent font-medium">
              <IconCheck className="w-4 h-4" /> Saved
            </span>
          )}
          {!formValid && plan && (
            <span className="text-xs text-muted">
              {form.platforms.length === 0
                ? 'Add at least one platform.'
                : form.style === 'taper'
                  ? 'Enter your baseline minutes.'
                  : 'Pick at least one allowed day.'}
            </span>
          )}
        </div>
      </Card>

      {/* friction setup checklist */}
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Friction setup — do this once</CardTitle>
          <span className="text-xs text-muted tabular-nums">
            {doneChecks}/{totalChecks}
          </span>
        </div>
        <p className="text-sm text-muted mt-2">
          Willpower is unreliable; your phone settings are not. Work through these once — the OS
          enforces them every day after.
        </p>

        <div className="flex gap-1.5 mt-3" role="radiogroup" aria-label="Device type">
          {(['android', 'ios'] as Device[]).map((d) => (
            <button
              key={d}
              role="radio"
              aria-checked={device === d}
              onClick={() => setDevice(d)}
              className={cx(
                'h-9 px-3.5 rounded-full border text-sm transition-colors',
                device === d
                  ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
                  : 'border-border text-muted hover:border-accent/40 hover:text-fg'
              )}
            >
              {d === 'android' ? 'Android' : 'iPhone'}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 mt-3">
          {SETUP_GUIDE_ITEMS.map((item) => (
            <CheckRow
              key={item.key}
              done={doneSet.has(item.key)}
              title={item.title}
              why={item.why}
              steps={device === 'android' ? item.android : item.ios}
              onToggle={(v) => void setSetupCheck(item.key, v)}
            />
          ))}
          {perPlatformItems.map((item) => (
            <CheckRow
              key={item.key}
              done={doneSet.has(item.key)}
              title={item.title}
              why={`You chose “${appActionLabel(item.action)}” for ${item.platform}. This step makes that decision real.`}
              steps={[
                device === 'android'
                  ? `Android: long-press ${item.platform} → App info, then remove/uninstall or set its timer in Digital Wellbeing.`
                  : `iPhone: long-press ${item.platform} → Remove App (or keep only in App Library), then set the limit in Screen Time.`,
                'Verify it: close the app fully and confirm the new friction is in place.',
              ]}
              platform={item.platform}
              onToggle={(v) => void setSetupCheck(item.key, v)}
            />
          ))}
        </div>
      </Card>

      {/* if-then plans */}
      <Card className="p-4">
        <CardTitle>If–then plans</CardTitle>
        <p className="text-sm text-muted mt-2">
          Pre-decide your response to the moments you usually scroll. “If it&apos;s after dinner,
          then I make tea and leave the phone in the kitchen.”
        </p>
        <ul className="flex flex-col gap-2 mt-3">
          {(ifThens ?? []).map((p) => (
            <li key={p.id} className="flex items-start gap-2 rounded-xl border border-border p-3">
              <input
                type="checkbox"
                checked={p.active}
                onChange={(e) => p.id != null && void setIfThenActive(p.id, e.target.checked)}
                aria-label={p.active ? 'Deactivate plan' : 'Activate plan'}
                className="mt-1 h-4 w-4 accent-[#6F8F77]"
              />
              <span className={cx('flex-1 text-sm', !p.active && 'opacity-50 line-through')}>
                <span className="font-medium text-fg">If</span> {p.trigger}{' '}
                <span className="font-medium text-fg">then</span> {p.response}
              </span>
              <button
                onClick={() => p.id != null && void deleteIfThenPlan(p.id)}
                aria-label="Delete plan"
                className="p-1.5 rounded-lg text-muted hover:text-terra hover:bg-terra/10"
              >
                <IconTrash className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
        <div className="grid gap-2 mt-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            value={triggerText}
            onChange={(e) => setTriggerText(e.target.value)}
            placeholder="If… (e.g. after dinner I reach for my phone)"
            aria-label="If trigger"
            className="h-10 rounded-xl border border-border bg-bg px-3 text-sm text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
          />
          <input
            value={responseText}
            onChange={(e) => setResponseText(e.target.value)}
            placeholder="Then… (e.g. I make tea, phone stays in kitchen)"
            aria-label="Then response"
            className="h-10 rounded-xl border border-border bg-bg px-3 text-sm text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
          />
          <Button
            size="sm"
            className="h-10 px-3"
            disabled={!triggerText.trim() || !responseText.trim()}
            onClick={async () => {
              await addIfThenPlan(triggerText, responseText);
              setTriggerText('');
              setResponseText('');
            }}
          >
            <IconPlus className="w-4 h-4" /> Add
          </Button>
        </div>

        <div className="mt-4 pt-3 border-t border-border">
          <div className="text-sm font-medium text-fg mb-1.5">Replacement menu (used by the urge tool)</div>
          <div className="flex flex-wrap gap-1.5">
            {REPLACEMENT_PRESETS.map((r) => (
              <span key={r} className="text-xs rounded-full bg-sage-50 dark:bg-sage-900/40 text-muted px-2.5 py-1">
                {r}
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* other plans */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <CardTitle>Other plans</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => void createNewPlan()}>
            <IconPlus className="w-4 h-4" /> New plan
          </Button>
        </div>
        {otherPlans.length === 0 ? (
          <p className="text-sm text-muted mt-2">One active protocol at a time. Finished ones can rest here.</p>
        ) : (
          <div className="flex flex-col gap-2 mt-3">
            {otherPlans.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-border p-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{p.name}</div>
                  <div className="text-xs text-muted">
                    {p.status === 'completed' ? 'Completed' : 'Archived'} · {styleSummary(p)} · since{' '}
                    {fmtHuman(p.startDate)}
                  </div>
                </div>
                {p.status !== 'completed' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      if (p.id == null) return;
                      if (plan?.id != null) await setPlanStatus(plan.id, 'archived');
                      await setPlanStatus(p.id, 'active');
                      setActivePlanId(p.id);
                    }}
                  >
                    Make active
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
        {plan && (
          <div className="flex gap-2 mt-3">
            <Button
              variant="surface"
              size="sm"
              onClick={async () => {
                if (plan.id == null) return;
                await setPlanStatus(plan.id, 'completed');
                setActivePlanId(null);
              }}
            >
              Complete this detox
            </Button>
          </div>
        )}
      </Card>

      {/* profile / appearance / data */}
      <Card className="p-4 flex flex-col gap-4">
        <div>
          <CardTitle>Profile</CardTitle>
          <label className="block text-sm text-muted mt-2 mb-1.5" htmlFor="pp-display-name">
            Display name
          </label>
          <input
            id="pp-display-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
            className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
          />
        </div>

        <div>
          <CardTitle>Appearance</CardTitle>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {(
              [
                { mode: 'light' as ThemeMode, label: 'Light', Icon: IconSun },
                { mode: 'dark' as ThemeMode, label: 'Dark', Icon: IconMoon },
                { mode: 'system' as ThemeMode, label: 'Auto', Icon: IconMonitor },
              ]
            ).map(({ mode, label, Icon }) => (
              <button
                key={mode}
                onClick={() => setTheme(mode)}
                aria-pressed={theme === mode}
                className={cx(
                  'flex flex-col items-center gap-1.5 rounded-xl border-2 py-3 text-sm transition-colors',
                  theme === mode
                    ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent'
                    : 'border-border text-muted'
                )}
              >
                <Icon className="w-5 h-5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <CardTitle>Your data</CardTitle>
          <p className="text-sm text-muted mt-2">
            Everything lives on this device — nothing is sent anywhere. Export a backup to move
            devices or keep an archive (older journal/achievement data included).
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <Button variant="surface" size="sm" onClick={exportBackup}>
              <IconDownload className="w-4 h-4" /> Export backup
            </Button>
            <Button variant="surface" size="sm" onClick={() => fileRef.current?.click()}>
              <IconUpload className="w-4 h-4" /> Import backup
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImport(f);
                e.target.value = '';
              }}
            />
          </div>
          {importMsg && <p className="text-sm text-accent mt-2">{importMsg}</p>}
          <div className="mt-4 pt-4 border-t border-border">
            <Button variant="danger" size="sm" onClick={handleReset}>
              <IconTrash className="w-4 h-4" /> Delete everything
            </Button>
          </div>
        </div>

        <div className="pt-1">
          <CardTitle>About</CardTitle>
          <p className="text-sm text-muted mt-2 flex items-start gap-2">
            <IconList className="w-4 h-4 mt-0.5 shrink-0 text-accent" />
            <span>
              Noisequit v0.3.1 — a behaviour-change protocol, not a diary. Friction first,
              willpower last. Install it as an app from your browser menu for the full
              experience. Free software under the GNU GPL v3.
            </span>
          </p>
        </div>
      </Card>
    </div>
  );
}

function CheckRow({
  done,
  title,
  why,
  steps,
  platform,
  onToggle,
}: {
  done: boolean;
  title: string;
  why: string;
  steps: string[];
  platform?: string;
  onToggle: (done: boolean) => void;
}) {
  return (
    <div className="rounded-xl border border-border p-3">
      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={done}
          onChange={(e) => onToggle(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[#6F8F77]"
        />
        <span className="flex-1 min-w-0">
          <span className={cx('flex items-center gap-1.5 font-medium text-sm', done && 'line-through opacity-60')}>
            {platform && <PlatformIcon name={platform} size={14} />}
            {title}
          </span>
          <span className="block text-sm text-muted mt-0.5">{why}</span>
        </span>
      </label>
      <details className="mt-2 ml-8">
        <summary className="text-xs font-medium text-accent cursor-pointer select-none">
          Step-by-step setup
        </summary>
        <ol className="list-decimal ml-4 mt-1.5 flex flex-col gap-1">
          {steps.map((s, i) => (
            <li key={i} className="text-sm text-muted">
              {s}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
