import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cx } from '@/lib/cx';
import { REPLACEMENT_PRESETS, TRIGGER_OPTIONS } from '@/lib/behavior';
import { addUrgeEvent } from '@/db/repo/behavior';
import type { TriggerKind } from '@/types';
import { IconCheck, IconTimer, IconWave } from '@/components/ui/icons';

interface UrgeModalProps {
  open: boolean;
  onClose: () => void;
  planId: number | null;
  onUsedAnyway?: () => void;
}

const SURF_SECONDS = 90;

/**
 * In-the-moment urge tool: ride out a 90-second timer, pick a pre-committed
 * replacement behaviour, tag the trigger (one tap). Replaces journaling.
 */
export function UrgeModal({ open, onClose, planId, onUsedAnyway }: UrgeModalProps) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title="Ride out this urge">
      <UrgeForm planId={planId} onClose={onClose} onUsedAnyway={onUsedAnyway} />
    </Modal>
  );
}

function UrgeForm({
  planId,
  onClose,
  onUsedAnyway,
}: {
  planId: number | null;
  onClose: () => void;
  onUsedAnyway?: () => void;
}) {
  const [phase, setPhase] = useState<'surf' | 'log'>('surf');
  const [secondsLeft, setSecondsLeft] = useState(SURF_SECONDS);
  const [replacement, setReplacement] = useState<string | null>(null);
  const [customReplacement, setCustomReplacement] = useState('');
  const [trigger, setTrigger] = useState<TriggerKind | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (phase !== 'surf') return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          setPhase('log');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const chosenReplacement = customReplacement.trim() || replacement || '';

  const finish = async (outcome: 'rode_out' | 'used_anyway') => {
    setSaving(true);
    try {
      await addUrgeEvent({
        planId,
        trigger: trigger ?? 'other',
        replacement: chosenReplacement || 'None chosen',
        outcome,
      });
      if (outcome === 'used_anyway') onUsedAnyway?.();
    } finally {
      setSaving(false);
      onClose();
    }
  };

  if (phase === 'surf') {
    const pct = Math.round(((SURF_SECONDS - secondsLeft) / SURF_SECONDS) * 100);
    return (
      <div className="flex flex-col items-center gap-4 py-2 text-center">
        <IconWave className="w-8 h-8 text-accent" />
        <p className="text-sm text-muted max-w-xs">
          Urges peak and pass in about 90 seconds. Stay with this timer — put the phone face-down
          and breathe. You do not have to act on the feeling.
        </p>
        <div className="text-5xl font-bold tabular-nums text-fg" aria-live="polite">
          {secondsLeft}
          <span className="text-lg text-muted font-normal">s</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-border overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-accent rounded-full transition-all duration-1000" style={{ width: `${pct}%` }} />
        </div>
        <Button className="w-full" onClick={() => setPhase('log')}>
          <IconTimer className="w-4 h-4" /> Timer done / skip to logging
        </Button>
        <button onClick={onClose} className="text-sm text-muted hover:text-fg underline underline-offset-2">
          Close — I&apos;ll handle this urge myself
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Now pick the replacement you actually did (or will do), and what triggered this.
      </p>

      <div>
        <div className="text-sm font-medium text-fg mb-2">Replacement behaviour</div>
        <div className="flex flex-wrap gap-2">
          {REPLACEMENT_PRESETS.map((r) => (
            <button
              key={r}
              onClick={() => {
                setReplacement(replacement === r ? null : r);
                setCustomReplacement('');
              }}
              aria-pressed={replacement === r && !customReplacement}
              className={cx(
                'flex items-center gap-1.5 h-9 px-3 rounded-full border text-sm transition-colors',
                replacement === r && !customReplacement
                  ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
                  : 'border-border text-muted hover:border-accent/40 hover:text-fg'
              )}
            >
              {replacement === r && !customReplacement && <IconCheck className="w-3.5 h-3.5" />}
              {r}
            </button>
          ))}
        </div>
        <input
          value={customReplacement}
          onChange={(e) => setCustomReplacement(e.target.value)}
          placeholder="Something else…"
          aria-label="Custom replacement"
          className="mt-2 w-full h-10 rounded-xl border border-border bg-bg px-3 text-sm text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
        />
      </div>

      <div>
        <div className="text-sm font-medium text-fg mb-2">
          What triggered it? <span className="text-terra">*</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {TRIGGER_OPTIONS.map((t) => (
            <button
              key={t.value}
              onClick={() => setTrigger(t.value)}
              aria-pressed={trigger === t.value}
              className={cx(
                'h-9 px-3 rounded-full border text-sm transition-colors',
                trigger === t.value
                  ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
                  : 'border-border text-muted hover:border-accent/40 hover:text-fg'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Button onClick={() => finish('rode_out')} disabled={!trigger || saving}>
          Rode it out — logged
        </Button>
        <Button variant="surface" onClick={() => finish('used_anyway')} disabled={!trigger || saving}>
          I used anyway — log it honestly
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
