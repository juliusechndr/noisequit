import { useMemo } from 'react';
import type { CheckIn } from '@/types';
import { addDays, parseDate, todayStr } from '@/lib/dates';
import { isAllowedWeekday } from '@/lib/streak';
import { cx } from '@/lib/cx';

interface StreakCalendarProps {
  checkins: CheckIn[];
  weeks?: number;
  today?: string;
  /** 'schedule' style weekdays — rendered as dashed cells when no status */
  allowedDays?: number[];
}

/**
 * GitHub-style heatmap: columns = weeks, rows = Mon..Sun.
 * Green = clean day, terracotta = slip, slate = freeze.
 */
export function StreakCalendar({ checkins, weeks = 16, today, allowedDays }: StreakCalendarProps) {
  const { cols, monthLabels } = useMemo(() => {
    const t = today ?? todayStr();
    // start on the Monday `weeks` back
    const dow = (parseDate(t).getDay() + 6) % 7; // 0 = Mon
    const thisMonday = addDays(t, -dow);
    const start = addDays(thisMonday, -(weeks - 1) * 7);

    const byDate = new Map<string, string>();
    for (const c of checkins) {
      if (c.status) byDate.set(c.date, c.status);
    }

    const cols: { date: string; status: string | null; future: boolean }[][] = [];
    const monthLabels: { index: number; label: string }[] = [];
    let lastMonth = -1;
    for (let w = 0; w < weeks; w++) {
      const col: { date: string; status: string | null; future: boolean }[] = [];
      for (let d = 0; d < 7; d++) {
        const date = addDays(start, w * 7 + d);
        col.push({ date, status: byDate.get(date) ?? null, future: date > t });
        const m = Number(date.slice(5, 7)) - 1;
        if (d === 0 && m !== lastMonth) {
          monthLabels.push({
            index: w,
            label: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m],
          });
          lastMonth = m;
        }
      }
      cols.push(col);
    }
    return { cols, monthLabels };
  }, [checkins, weeks, today]);

  const cellColor = (status: string | null, future: boolean, date: string) => {
    if (future) return 'bg-transparent border border-border/40';
    if (status === 'success') return 'bg-accent';
    if (status === 'slip') return 'bg-terra';
    if (status === 'freeze') return 'bg-muted/50';
    if (isAllowedWeekday(date, allowedDays)) return 'border border-dashed border-accent/70 bg-sage-50 dark:bg-sage-900/30';
    return 'bg-border/50';
  };

  return (
    <div className="overflow-x-auto pb-1">
      <div className="min-w-max">
        <div className="flex gap-[3px] mb-1">
          {cols.map((col, i) => {
            const label = monthLabels.find((m) => m.index === i);
            return (
              <span key={i} className="w-3.5 text-[9px] text-muted whitespace-nowrap">
                {label ? label.label : ''}
              </span>
            );
          })}
        </div>
        <div className="flex gap-[3px]">
          {cols.map((col, i) => (
            <div key={i} className="flex flex-col gap-[3px]">
              {col.map((cell) => (
                <div
                  key={cell.date}
                  title={cell.date}
                  className={cx('h-3.5 w-3.5 rounded-[3px]', cellColor(cell.status, cell.future, cell.date))}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 mt-2 text-[11px] text-muted">
          <span className="flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-[2px] bg-accent inline-block" /> clean
          </span>
          <span className="flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-[2px] bg-terra inline-block" /> slip
          </span>
          <span className="flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-[2px] bg-muted/50 inline-block" /> freeze
          </span>
          {allowedDays && allowedDays.length > 0 && (
            <span className="flex items-center gap-1">
              <i className="h-2.5 w-2.5 rounded-[2px] border border-dashed border-accent/70 bg-sage-50 dark:bg-sage-900/30 inline-block" /> allowed
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
