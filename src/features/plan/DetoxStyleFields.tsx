import { cx } from '@/lib/cx';
import type { DetoxStyle } from '@/types';
import { DETOX_STYLES, WEEKDAY_ORDER, weekdayShort } from '@/lib/planStyle';
import { IconBan, IconCalendar, IconClock } from '@/components/ui/icons';

interface DetoxStyleFieldsProps {
  style: DetoxStyle;
  onStyle: (s: DetoxStyle) => void;
  goal: string;
  onGoal: (v: string) => void;
  allowedDays: number[];
  onAllowedDays: (d: number[]) => void;
  goalId?: string;
}

const STYLE_ICONS: Record<DetoxStyle, typeof IconBan> = {
  quit: IconBan,
  limit: IconClock,
  schedule: IconCalendar,
};

/**
 * Detox-style radio cards + the fields each style needs:
 * limit → required daily minutes; schedule → allowed weekdays.
 */
export function DetoxStyleFields({
  style,
  onStyle,
  goal,
  onGoal,
  allowedDays,
  onAllowedDays,
  goalId = 'detox-goal',
}: DetoxStyleFieldsProps) {
  const toggleDay = (d: number) => {
    onAllowedDays(allowedDays.includes(d) ? allowedDays.filter((x) => x !== d) : [...allowedDays, d]);
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="text-sm font-medium text-fg mb-2">How will your detox work?</div>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Detox style">
          {DETOX_STYLES.map((s) => {
            const Icon = STYLE_ICONS[s.value];
            const on = style === s.value;
            return (
              <button
                key={s.value}
                role="radio"
                aria-checked={on}
                onClick={() => onStyle(s.value)}
                className={cx(
                  'flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition-colors',
                  on ? 'border-accent bg-sage-50 dark:bg-sage-900/40' : 'border-border'
                )}
              >
                <span
                  className={cx(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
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

      {style === 'limit' && (
        <div>
          <label className="block text-sm font-medium text-fg mb-1.5" htmlFor={goalId}>
            Daily limit <span className="text-terra">*</span>{' '}
            <span className="text-muted font-normal">(minutes/day)</span>
          </label>
          <input
            id={goalId}
            type="number"
            min={1}
            inputMode="numeric"
            value={goal}
            onChange={(e) => onGoal(e.target.value)}
            placeholder="e.g. 30"
            className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg tabular-nums placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
          />
          <p className="text-sm text-muted mt-1.5">
            A day under {goal.trim() ? goal.trim() : 'your limit'} minutes counts as clean.
          </p>
        </div>
      )}

      {style === 'quit' && (
        <div>
          <label className="block text-sm text-muted mb-1.5" htmlFor={goalId}>
            Screen time goal <span className="font-normal">(optional, min/day)</span>
          </label>
          <input
            id={goalId}
            type="number"
            min={0}
            inputMode="numeric"
            value={goal}
            onChange={(e) => onGoal(e.target.value)}
            placeholder="optional"
            className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg tabular-nums placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
          />
        </div>
      )}

      {style === 'schedule' && (
        <div>
          <div className="text-sm font-medium text-fg mb-2">
            Social media is allowed on <span className="text-terra">*</span>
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
          <p className="text-sm text-muted mt-2">
            On allowed days your streak is untouched — use social media guilt-free. Every other
            day is a detox day.
          </p>
        </div>
      )}
    </div>
  );
}
