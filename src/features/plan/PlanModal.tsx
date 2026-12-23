import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cx } from '@/lib/cx';
import type { Plan } from '@/types';
import { todayStr } from '@/lib/dates';
import { PLATFORMS } from '@/lib/platforms';
import { createActivePlan, upsertPlan } from '@/db/repo/plans';
import { useSettings } from '@/store/settings';
import { syncAchievements } from '@/db/sync';

interface PlanModalProps {
  open: boolean;
  onClose: () => void;
  /** When omitted a new plan is created. */
  plan?: Plan | undefined;
  onSaved?: () => void;
}

export function PlanModal({ open, onClose, plan, onSaved }: PlanModalProps) {
  // unmounting the form when closed resets its state for the next open
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={plan ? 'Edit plan' : 'New detox plan'}>
      <PlanForm plan={plan} onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

function PlanForm({
  plan,
  onClose,
  onSaved,
}: { plan?: Plan | undefined; onClose: () => void; onSaved?: () => void }) {
  const setActivePlanId = useSettings((s) => s.setActivePlanId);
  const [name, setName] = useState(plan?.name ?? 'My Digital Detox');
  const [platforms, setPlatforms] = useState<string[]>(plan?.platforms ?? []);
  const [startDate, setStartDate] = useState(plan?.startDate ?? todayStr());
  const [goal, setGoal] = useState(
    plan?.screenTimeGoalMin != null ? String(plan.screenTimeGoalMin) : ''
  );
  const [freeze, setFreeze] = useState(plan?.freezeAllowancePerMonth ?? 2);
  const [strict, setStrict] = useState(plan?.strictMode ?? false);
  const [saving, setSaving] = useState(false);

  const togglePlatform = (p: string) => {
    setPlatforms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  };

  const save = async () => {
    setSaving(true);
    try {
      const goalMin = goal.trim() === '' ? null : Math.max(0, Number(goal));
      if (plan?.id != null) {
        await upsertPlan({
          ...plan,
          name: name.trim() || 'My Digital Detox',
          platforms,
          startDate,
          screenTimeGoalMin: Number.isFinite(goalMin) ? goalMin : null,
          freezeAllowancePerMonth: Math.max(0, freeze),
          strictMode: strict,
        });
        await syncAchievements();
      } else {
        const id = await createActivePlan({
          name: name.trim() || 'My Digital Detox',
          platforms,
          startDate,
          endDate: null,
          screenTimeGoalMin: Number.isFinite(goalMin) ? goalMin : null,
          freezeAllowancePerMonth: Math.max(0, freeze),
          strictMode: strict,
          status: 'active',
          createdAt: new Date().toISOString(),
        });
        setActivePlanId(id);
      }
      onSaved?.();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const valid = platforms.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="plan-name">
          Plan name
        </label>
        <input
          id="plan-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg focus:outline-2 focus:outline-accent"
        />
      </div>

      <div>
        <div className="text-sm font-medium text-fg mb-2">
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
                  'flex items-center gap-1.5 h-9 px-3 rounded-full border text-sm transition-colors',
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
          <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="plan-start">
            Start date
          </label>
          <input
            id="plan-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full h-11 rounded-xl border border-border bg-bg px-3 text-fg focus:outline-2 focus:outline-accent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="plan-goal">
            Screen time goal <span className="text-muted font-normal">(min/day)</span>
          </label>
          <input
            id="plan-goal"
            type="number"
            min={0}
            inputMode="numeric"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="optional"
            className="w-full h-11 rounded-xl border border-border bg-bg px-3 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="plan-freeze">
          Freezes per month
        </label>
        <div className="flex items-center gap-3">
          <input
            id="plan-freeze"
            type="number"
            min={0}
            max={10}
            value={freeze}
            onChange={(e) => setFreeze(Number(e.target.value))}
            className="w-20 h-11 rounded-xl border border-border bg-bg px-3 text-fg focus:outline-2 focus:outline-accent"
          />
          <p className="text-sm text-muted">
            A freeze pauses your streak for a day — for travel, sick days, life.
          </p>
        </div>
      </div>

      <button
        onClick={() => setStrict((s) => !s)}
        aria-pressed={strict}
        className="flex items-start gap-3 rounded-2xl border border-border p-3.5 text-left"
      >
        <span
          className={cx(
            'mt-0.5 h-5 w-9 rounded-full transition-colors relative',
            strict ? 'bg-accent' : 'bg-border'
          )}
        >
          <span
            className={cx(
              'absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all',
              strict ? 'left-[1.15rem]' : 'left-0.5'
            )}
          />
        </span>
        <span>
          <span className="block font-medium text-fg text-sm">Strict mode</span>
          <span className="block text-sm text-muted">
            A missed day breaks the streak. Off by default — we&apos;re forgiving here.
          </span>
        </span>
      </button>

      <div className="flex gap-2">
        <Button variant="ghost" className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button className="flex-1" onClick={save} disabled={!valid || saving}>
          {plan ? 'Save changes' : 'Create plan'}
        </Button>
      </div>
    </div>
  );
}
