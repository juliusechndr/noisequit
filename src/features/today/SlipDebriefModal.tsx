import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cx } from '@/lib/cx';
import { TRIGGER_OPTIONS, triggerLabel } from '@/lib/behavior';
import { addSlipDebrief, updateSlipDebrief } from '@/db/repo/behavior';
import type { SlipDebrief } from '@/types';

interface SlipDebriefModalProps {
  open: boolean;
  onClose: () => void;
  planId: number;
  date: string;
  existing?: SlipDebrief | undefined;
}

/**
 * Three-question slip debrief: trigger → what was missing → the one fix.
 * A slip improves the setup; it does not reset worth.
 */
export function SlipDebriefModal({ open, onClose, planId, date, existing }: SlipDebriefModalProps) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit slip debrief' : 'Debrief this slip'}>
      <DebriefForm planId={planId} date={date} existing={existing} onClose={onClose} />
    </Modal>
  );
}

function DebriefForm({
  planId,
  date,
  existing,
  onClose,
}: {
  planId: number;
  date: string;
  existing?: SlipDebrief | undefined;
  onClose: () => void;
}) {
  const presetTrigger = existing
    ? (TRIGGER_OPTIONS.find((t) => t.label === existing.trigger)?.value ?? null)
    : null;
  const [trigger, setTrigger] = useState<string | null>(presetTrigger);
  const [customTrigger, setCustomTrigger] = useState(
    existing && !presetTrigger ? existing.trigger : ''
  );
  const [missing, setMissing] = useState(existing?.missing ?? '');
  const [fix, setFix] = useState(existing?.fix ?? '');
  const [saving, setSaving] = useState(false);

  const chosenTrigger =
    customTrigger.trim() ||
    (trigger ? triggerLabel(trigger) : existing?.trigger ?? '');

  const save = async () => {
    if (!chosenTrigger.trim() || !fix.trim()) return;
    setSaving(true);
    try {
      const input = {
        planId,
        date,
        trigger: chosenTrigger.trim(),
        missing: missing.trim(),
        fix: fix.trim(),
      };
      if (existing?.id != null) await updateSlipDebrief(existing.id, input);
      else await addSlipDebrief(input);
    } finally {
      setSaving(false);
      onClose();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Sixty seconds. A slip is information about your setup — not a verdict on you. Extract the
        information, then move on.
      </p>

      <div>
        <div className="text-sm font-medium text-fg mb-2">
          1 · What triggered it? <span className="text-terra">*</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {TRIGGER_OPTIONS.map((t) => (
            <button
              key={t.value}
              onClick={() => {
                setTrigger(t.value);
                setCustomTrigger('');
              }}
              aria-pressed={trigger === t.value && !customTrigger}
              className={cx(
                'h-9 px-3 rounded-full border text-sm transition-colors',
                trigger === t.value && !customTrigger
                  ? 'border-terra bg-terra/10 text-terra font-medium'
                  : 'border-border text-muted hover:border-terra/50 hover:text-fg'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          value={customTrigger}
          onChange={(e) => setCustomTrigger(e.target.value)}
          placeholder="Or describe it in your own words…"
          aria-label="Custom trigger"
          className="mt-2 w-full h-10 rounded-xl border border-border bg-bg px-3 text-sm text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="debrief-missing">
          2 · What was missing?
        </label>
        <textarea
          id="debrief-missing"
          rows={2}
          value={missing}
          onChange={(e) => setMissing(e.target.value)}
          placeholder="e.g. I never set the OS limit for TikTok; the replacement list had nothing for evenings."
          className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-fg mb-1.5" htmlFor="debrief-fix">
          3 · The one fix to add <span className="text-terra">*</span>
        </label>
        <textarea
          id="debrief-fix"
          rows={2}
          value={fix}
          onChange={(e) => setFix(e.target.value)}
          placeholder="e.g. Set a 20-min OS limit tonight. Phone charges in the kitchen from today."
          className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent resize-none"
        />
      </div>

      <div className="flex gap-2">
        <Button variant="ghost" className="flex-1" onClick={onClose}>
          Later
        </Button>
        <Button className="flex-1" onClick={save} disabled={!chosenTrigger.trim() || !fix.trim() || saving}>
          Save debrief
        </Button>
      </div>
    </div>
  );
}
