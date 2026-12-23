import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { PlatformPicker } from '@/components/ui/PlatformPicker';
import { cx } from '@/lib/cx';
import { todayStr } from '@/lib/dates';
import type { DetoxStyle, Plan } from '@/types';
import { createActivePlan } from '@/db/repo/plans';
import { useSettings } from '@/store/settings';
import { DETOX_STYLES, WEEKDAY_ORDER, isStyleValid, weekdayShort } from '@/lib/planStyle';
import {
  IconBan,
  IconCalendar,
  IconList,
  IconLogo,
  IconTarget,
  IconTimer,
  IconWave,
} from '@/components/ui/icons';

const STEPS = 2;
const MODE_ICONS: Record<string, typeof IconTarget> = {
  taper: IconTarget,
  quit: IconBan,
  schedule: IconCalendar,
};

export function OnboardingPage() {
  const displayName = useSettings((s) => s.displayName);
  const setDisplayName = useSettings((s) => s.setDisplayName);
  const finishOnboarding = useSettings((s) => s.finishOnboarding);

  const [step, setStep] = useState(0);
  const [name, setName] = useState(displayName);
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [style, setStyle] = useState<DetoxStyle>('taper');
  const [baseline, setBaseline] = useState('');
  const [pct, setPct] = useState(20);
  const [allowedDays, setAllowedDays] = useState<number[]>([]);
  const [startDate, setStartDate] = useState(todayStr());
  const [creating, setCreating] = useState(false);

  const baselineNum = baseline.trim() === '' ? null : Math.max(0, Number(baseline));
  const styleValid = isStyleValid(style, baselineNum, allowedDays);

  const toggleDay = (d: number) =>
    setAllowedDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  const start = async () => {
    setCreating(true);
    try {
      const actions: Record<string, string> = {};
      for (const p of platforms) actions[p] = 'timebox';
      const plan: Omit<Plan, 'id'> = {
        name: 'My detox',
        platforms,
        startDate,
        endDate: null,
        screenTimeGoalMin: style === 'taper' ? baselineNum : null,
        freezeAllowancePerMonth: 2,
        strictMode: false,
        style,
        baselineMin: style === 'taper' ? baselineNum : null,
        taperPct: style === 'taper' ? pct : undefined,
        allowedDays: style === 'schedule' ? allowedDays : [],
        windowStart: null,
        windowEnd: null,
        perAppActions: actions as Plan['perAppActions'],
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      const id = await createActivePlan(plan);
      setDisplayName(name.trim());
      finishOnboarding(id);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-dvh bg-bg text-fg flex flex-col">
      <div className="mx-auto w-full max-w-md flex-1 flex flex-col px-5 pt-10 pb-8">
        <div
          className="flex justify-center gap-2 mb-8"
          role="progressbar"
          aria-valuenow={step + 1}
          aria-valuemin={1}
          aria-valuemax={STEPS}
        >
          {Array.from({ length: STEPS }, (_, i) => (
            <span
              key={i}
              className={cx(
                'h-2 rounded-full transition-all',
                i === step ? 'w-6 bg-accent' : i < step ? 'w-2 bg-accent/60' : 'w-2 bg-border'
              )}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="flex flex-col gap-6 flex-1">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-accent text-on-accent">
              <IconLogo className="w-9 h-9" />
            </span>
            <div className="text-center">
              <h1 className="text-2xl font-bold">A protocol, not a diary</h1>
              <p className="text-muted mt-2">
                FallenAverage sets up friction in your phone, gives you a tool for urges, and asks
                for two minutes a week. No streaks to babysit, no journaling homework. Everything
                stays on your device.
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="onb-name">
                What should we call you?
              </label>
              <input
                id="onb-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full h-12 rounded-xl border border-border bg-card px-4 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
              />
            </div>
            <div>
              <div className="text-sm font-medium mb-2">
                What are you detoxing from? <span className="text-terra">*</span>
              </div>
              <PlatformPicker selected={platforms} onChange={setPlatforms} inputId="onb-custom-platform" />
            </div>
            <Button className="mt-auto h-12" onClick={() => setStep(1)} disabled={platforms.length === 0}>
              Continue
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-5 flex-1">
            <div>
              <h1 className="text-2xl font-bold">Pick your protocol</h1>
              <p className="text-muted mt-1">
                Most people succeed by tapering. Full quit is there when you want it.
              </p>
            </div>

            <div className="flex flex-col gap-2" role="radiogroup" aria-label="Detox mode">
              {DETOX_STYLES.map((s) => {
                const Icon = MODE_ICONS[s.value];
                const on = style === s.value;
                return (
                  <button
                    key={s.value}
                    role="radio"
                    aria-checked={on}
                    onClick={() => setStyle(s.value)}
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

            {style === 'taper' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="onb-baseline">
                    Current usage <span className="text-terra">*</span>{' '}
                    <span className="text-muted font-normal">(min/day)</span>
                  </label>
                  <input
                    id="onb-baseline"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={baseline}
                    onChange={(e) => setBaseline(e.target.value)}
                    placeholder="e.g. 180"
                    className="w-full h-11 rounded-xl border border-border bg-card px-3.5 text-fg tabular-nums placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
                  />
                  <p className="text-xs text-muted mt-1">
                    From Digital Wellbeing / Screen Time — a rough number is fine.
                  </p>
                </div>
                <div>
                  <div className="text-sm font-medium mb-1.5">Reduce by</div>
                  <div className="flex gap-1.5">
                    {[10, 20, 30].map((p) => (
                      <button
                        key={p}
                        onClick={() => setPct(p)}
                        aria-pressed={pct === p}
                        className={cx(
                          'h-11 px-3.5 rounded-xl border text-sm tabular-nums transition-colors',
                          pct === p
                            ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
                            : 'border-border text-muted hover:border-accent/40 hover:text-fg'
                        )}
                      >
                        {p}%
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted mt-1">Per week.</p>
                </div>
              </div>
            )}

            {style === 'schedule' && (
              <div>
                <div className="text-sm font-medium mb-2">
                  Social media allowed on <span className="text-terra">*</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_ORDER.map((d) => {
                    const on = allowedDays.includes(d);
                    return (
                      <button
                        key={d}
                        onClick={() => toggleDay(d)}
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
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="onb-start">
                Start date
              </label>
              <input
                id="onb-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-11 rounded-xl border border-border bg-card px-3 text-fg focus:outline-2 focus:outline-accent"
              />
            </div>

            <div className="rounded-2xl border border-border p-3.5 flex flex-col gap-2 text-sm text-muted">
              <span className="flex items-center gap-2">
                <IconList className="w-4 h-4 text-accent shrink-0" /> Next: a one-time friction
                checklist (OS limits, notifications off) — guided per phone.
              </span>
              <span className="flex items-center gap-2">
                <IconWave className="w-4 h-4 text-accent shrink-0" /> When an urge hits: a
                90-second tool, right on Today.
              </span>
              <span className="flex items-center gap-2">
                <IconTimer className="w-4 h-4 text-accent shrink-0" /> Weekly: a two-minute review
                and one adjustment.
              </span>
            </div>

            <div className="mt-auto flex gap-2">
              <Button variant="ghost" className="h-12 px-5" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button className="flex-1 h-12" onClick={start} disabled={!styleValid || creating}>
                {creating ? 'Setting up…' : 'Start my protocol'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
