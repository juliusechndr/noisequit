import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cx } from '@/lib/cx';
import { todayStr } from '@/lib/dates';
import { PLATFORMS } from '@/lib/platforms';
import type { Plan } from '@/types';
import { createActivePlan } from '@/db/repo/plans';
import { useSettings } from '@/store/settings';

const STEPS = 3;

export function OnboardingPage() {
  const displayName = useSettings((s) => s.displayName);
  const setDisplayName = useSettings((s) => s.setDisplayName);
  const finishOnboarding = useSettings((s) => s.finishOnboarding);

  const [step, setStep] = useState(0);
  const [name, setName] = useState(displayName);
  const [planName, setPlanName] = useState('My Digital Detox');
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(todayStr());
  const [goal, setGoal] = useState('');
  const [freeze, setFreeze] = useState(2);
  const [creating, setCreating] = useState(false);

  const togglePlatform = (p: string) =>
    setPlatforms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));

  const start = async () => {
    setCreating(true);
    try {
      const goalMin = goal.trim() === '' ? null : Math.max(0, Number(goal));
      const plan: Omit<Plan, 'id'> = {
        name: planName.trim() || 'My Digital Detox',
        platforms,
        startDate,
        endDate: null,
        screenTimeGoalMin: Number.isFinite(goalMin) ? goalMin : null,
        freezeAllowancePerMonth: Math.max(0, freeze),
        strictMode: false,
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
        {/* progress dots */}
        <div className="flex justify-center gap-2 mb-8" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEPS}>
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
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-accent text-on-accent text-3xl">
              🌿
            </span>
            <div className="text-center">
              <h1 className="text-2xl font-bold">Welcome to FallenAverage</h1>
              <p className="text-muted mt-2">
                A calm, private companion for your social media detox. Everything stays on your
                device — no accounts, no tracking.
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
            <Button className="mt-auto h-12" onClick={() => setStep(1)}>
              Continue
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-5 flex-1">
            <div>
              <h1 className="text-2xl font-bold">Set up your detox</h1>
              <p className="text-muted mt-1">You can change any of this later.</p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="onb-plan-name">
                Give it a name
              </label>
              <input
                id="onb-plan-name"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full h-11 rounded-xl border border-border bg-card px-3.5 text-fg focus:outline-2 focus:outline-accent"
              />
            </div>

            <div>
              <div className="text-sm font-medium mb-2">
                What are you detoxing from? <span className="text-terra">*</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.map((p) => {
                  const on = platforms.includes(p.name);
                  return (
                    <button
                      key={p.name}
                      onClick={() => togglePlatform(p.name)}
                      aria-pressed={on}
                      className={cx(
                        'flex items-center gap-1.5 h-10 px-3 rounded-full border text-sm transition-colors',
                        on
                          ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
                          : 'border-border text-muted hover:border-accent/40'
                      )}
                    >
                      <span aria-hidden="true">{p.emoji}</span>
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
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
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="onb-goal">
                  Screen time goal <span className="text-muted font-normal">(min/day)</span>
                </label>
                <input
                  id="onb-goal"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="optional"
                  className="w-full h-11 rounded-xl border border-border bg-card px-3 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="onb-freeze">
                Freezes per month
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="onb-freeze"
                  type="number"
                  min={0}
                  max={10}
                  value={freeze}
                  onChange={(e) => setFreeze(Number(e.target.value))}
                  className="w-20 h-11 rounded-xl border border-border bg-card px-3 text-fg focus:outline-2 focus:outline-accent"
                />
                <p className="text-sm text-muted">
                  For travel, sick days, life — a freeze pauses your streak without breaking it.
                </p>
              </div>
            </div>

            <div className="mt-auto flex gap-2">
              <Button variant="ghost" className="h-12 px-5" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button
                className="flex-1 h-12"
                onClick={() => setStep(2)}
                disabled={platforms.length === 0}
              >
                Continue
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4 flex-1">
            <div>
              <h1 className="text-2xl font-bold">How it works</h1>
              <p className="text-muted mt-1">Three small rituals. That&apos;s the whole app.</p>
            </div>

            <Card className="p-4 flex items-center gap-4">
              <span className="text-3xl" aria-hidden="true">🌿</span>
              <div>
                <div className="font-semibold">Check in daily</div>
                <div className="text-sm text-muted">
                  One tap: clean day, slip, or freeze. Your streak grows with every clean day.
                </div>
              </div>
            </Card>
            <Card className="p-4 flex items-center gap-4">
              <span className="text-3xl" aria-hidden="true">❄️</span>
              <div>
                <div className="font-semibold">Freezes forgive</div>
                <div className="text-sm text-muted">
                  {freeze} per month. Real life happens — your streak survives it.
                </div>
              </div>
            </Card>
            <Card className="p-4 flex items-center gap-4">
              <span className="text-3xl" aria-hidden="true">🍂</span>
              <div>
                <div className="font-semibold">Slips are data</div>
                <div className="text-sm text-muted">
                  A slip resets the count, never the progress. The comeback is the story.
                </div>
              </div>
            </Card>

            <Button className="mt-auto h-12" onClick={start} disabled={creating}>
              {creating ? 'Setting up…' : 'Start my detox 🚀'}
            </Button>
            <Button variant="ghost" className="h-10" onClick={() => setStep(1)}>
              Back
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
