import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cx } from '@/lib/cx';
import type { CheckIn, CheckInStatus, Plan } from '@/types';
import { relativeDay } from '@/lib/dates';
import { upsertCheckIn, bumpCraving } from '@/db/repo/checkins';
import { syncAchievements } from '@/db/sync';
import type { AchievementDef } from '@/lib/achievements';
import { planStyle } from '@/lib/planStyle';
import { IconLeaf, IconLeafFall, IconSnowflake } from '@/components/ui/icons';

interface CheckInModalProps {
  open: boolean;
  onClose: () => void;
  plan: Plan;
  date: string;
  existing?: CheckIn | undefined;
  presetStatus?: CheckInStatus;
  onSaved?: (freshBadges: AchievementDef[]) => void;
}

interface StatusOption {
  value: CheckInStatus;
  Icon: typeof IconLeaf;
  iconClass: string;
  title: string;
  blurb: string;
  selected: string;
}

function statusOptions(plan: Plan): StatusOption[] {
  const style = planStyle(plan);
  const successTitle =
    style === 'limit'
      ? `Under my limit${plan.screenTimeGoalMin != null ? ` (${plan.screenTimeGoalMin} min)` : ''}`
      : style === 'schedule'
        ? 'Respected the schedule'
        : 'Clean day';
  const successBlurb =
    style === 'limit'
      ? 'I stayed within my daily minutes today.'
      : style === 'schedule'
        ? 'A detox day, kept clean.'
        : 'I stayed off my feeds today.';
  return [
    {
      value: 'success',
      Icon: IconLeaf,
      iconClass: 'text-accent',
      title: successTitle,
      blurb: successBlurb,
      selected: 'border-accent bg-sage-50 dark:bg-sage-900/40',
    },
    {
      value: 'slip',
      Icon: IconLeafFall,
      iconClass: 'text-terra',
      title: 'I slipped',
      blurb: 'Slips are data, not failure. The comeback counts.',
      selected: 'border-terra bg-terra/10',
    },
    {
      value: 'freeze',
      Icon: IconSnowflake,
      iconClass: 'text-muted',
      title: 'Use a freeze',
      blurb: 'Pause your streak without breaking it.',
      selected: 'border-muted/60 bg-muted/10',
    },
  ];
}

export function CheckInModal({
  open,
  onClose,
  plan,
  date,
  existing,
  presetStatus,
  onSaved,
}: CheckInModalProps) {
  // unmounting the form when closed resets its state for the next open
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={`Check in — ${relativeDay(date)}`}>
      <CheckInForm
        plan={plan}
        date={date}
        existing={existing}
        presetStatus={presetStatus}
        onClose={onClose}
        onSaved={onSaved}
      />
    </Modal>
  );
}

function CheckInForm({
  plan,
  date,
  existing,
  presetStatus,
  onClose,
  onSaved,
}: Omit<CheckInModalProps, 'open' | 'onClose'> & { onClose: () => void }) {
  const [status, setStatus] = useState<CheckInStatus>(
    presetStatus ?? existing?.status ?? 'success'
  );
  const [cravings, setCravings] = useState(existing?.cravingsResisted ?? 0);
  const [note, setNote] = useState(existing?.note ?? '');
  const [saving, setSaving] = useState(false);

  const planId = plan.id;
  const save = async () => {
    if (planId == null || !status) return;
    setSaving(true);
    try {
      await upsertCheckIn({
        planId,
        date,
        status,
        cravingsResisted: cravings,
        note: note.trim() || undefined,
      });
      const fresh = await syncAchievements();
      onSaved?.(fresh);
    } finally {
      setSaving(false);
      onClose();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        {statusOptions(plan).map((o) => (
          <button
            key={o.value}
            onClick={() => setStatus(o.value)}
            aria-pressed={status === o.value}
            className={cx(
              'flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition-colors',
              status === o.value ? o.selected : 'border-border'
            )}
          >
            <o.Icon className={cx('w-6 h-6 shrink-0', o.iconClass)} />
            <span>
              <span className="block font-medium text-fg">{o.title}</span>
              <span className="block text-sm text-muted">{o.blurb}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-fg">Cravings resisted</label>
        <div className="flex items-center gap-3">
          <Button
            variant="surface"
            size="sm"
            aria-label="Fewer cravings"
            onClick={() => setCravings((c) => Math.max(0, c - 1))}
          >
            −
          </Button>
          <span className="w-6 text-center font-semibold text-fg tabular-nums">{cravings}</span>
          <Button variant="surface" size="sm" aria-label="More cravings" onClick={() => setCravings((c) => c + 1)}>
            +
          </Button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="checkin-note">
          Note <span className="text-muted font-normal">(optional)</span>
        </label>
        <textarea
          id="checkin-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="How did today go?"
          className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent resize-none"
        />
      </div>

      <div className="flex gap-2">
        <Button variant="ghost" className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button className="flex-1" onClick={save} disabled={saving || !status}>
          {existing?.status ? 'Update day' : 'Save check-in'}
        </Button>
      </div>
      {existing?.status == null && (
        <button
          className="self-start text-sm text-muted hover:text-fg underline underline-offset-2"
          onClick={async () => {
            if (planId == null) return;
            const n = await bumpCraving(planId, date);
            setCravings(n);
          }}
        >
          Actually, I just resisted a craving (+1)
        </button>
      )}
    </div>
  );
}
