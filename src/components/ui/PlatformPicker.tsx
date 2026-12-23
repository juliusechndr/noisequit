import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Button } from '@/components/ui/Button';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { cx } from '@/lib/cx';
import { QUICK_PLATFORMS, detectPlatform } from '@/lib/platforms';
import { listCustomPlatforms, upsertCustomPlatform } from '@/db/repo/customPlatforms';
import { IconPlus, IconCheck } from '@/components/ui/icons';

interface PlatformPickerProps {
  selected: string[];
  onChange: (next: string[]) => void;
  inputId?: string;
}

/**
 * Quick-pick brand chips (real brand icons) + a custom adder that accepts a
 * name ("insta") or a profile link ("tiktok.com/@you"), with a live preview
 * of what will be added. Custom platforms persist for reuse across plans.
 */
export function PlatformPicker({ selected, onChange, inputId = 'platform-custom' }: PlatformPickerProps) {
  const customs = useLiveQuery(() => listCustomPlatforms(), []);
  const [input, setInput] = useState('');
  const [adding, setAdding] = useState(false);

  const resolution = useMemo(() => (input.trim() ? detectPlatform(input) : null), [input]);
  const alreadyAdded = resolution
    ? selected.some((s) => s.toLowerCase() === resolution.name.toLowerCase())
    : false;

  const toggle = (name: string) => {
    onChange(selected.includes(name) ? selected.filter((s) => s !== name) : [...selected, name]);
  };

  const addCustom = async () => {
    if (!resolution) return;
    setAdding(true);
    try {
      await upsertCustomPlatform({
        name: resolution.name,
        slug: resolution.slug,
        color: resolution.color,
        sourceInput: input.trim(),
      });
      if (!alreadyAdded) onChange([...selected, resolution.name]);
      setInput('');
    } finally {
      setAdding(false);
    }
  };

  const customChips = (customs ?? []).filter((c) => !QUICK_PLATFORMS.some((q) => q.name === c.name));

  const chip = (name: string) => {
    const on = selected.includes(name);
    return (
      <button
        key={name}
        onClick={() => toggle(name)}
        aria-pressed={on}
        className={cx(
          'flex items-center gap-1.5 h-9 px-3 rounded-full border text-sm transition-colors',
          on
            ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent font-medium'
            : 'border-border text-muted hover:border-accent/40 hover:text-fg'
        )}
      >
        <PlatformIcon name={name} size={15} />
        {name}
        {on && <IconCheck className="w-3.5 h-3.5" />}
      </button>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {QUICK_PLATFORMS.map((p) => chip(p.name))}
        {customChips.map((c) => chip(c.name))}
      </div>

      <div className="mt-3">
        <label className="block text-sm text-muted mb-1.5" htmlFor={inputId}>
          Add another platform
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void addCustom();
              }
            }}
            placeholder="Name or link — insta, bsky.app/profile/you…"
            className="flex-1 min-w-0 h-10 rounded-xl border border-border bg-bg px-3 text-sm text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
          />
          <Button size="sm" className="h-10 shrink-0 px-3" onClick={addCustom} disabled={!resolution || alreadyAdded || adding}>
            <IconPlus className="w-4 h-4" />
            {alreadyAdded ? 'Added' : 'Add'}
          </Button>
        </div>

        {resolution && (
          <div className="flex items-center gap-2 mt-2 text-sm" role="status">
            <PlatformIcon name={resolution.name} size={20} />
            {resolution.source === 'link' && (
              <span className="text-muted">
                Detected <span className="font-medium text-fg">{resolution.name}</span> from that link
              </span>
            )}
            {resolution.source === 'alias' && (
              <span className="text-muted">
                Detected <span className="font-medium text-fg">{resolution.name}</span>
              </span>
            )}
            {resolution.source === 'fallback' && (
              <span className="text-muted">
                Add as custom platform <span className="font-medium text-fg">“{resolution.name}”</span>
              </span>
            )}
            {alreadyAdded && <span className="text-accent text-xs font-medium">· already in your plan</span>}
          </div>
        )}
        <p className="text-xs text-muted/80 mt-1.5">
          We recognize 24 platforms by name or link. Anything else becomes a custom platform.
        </p>
      </div>
    </div>
  );
}
