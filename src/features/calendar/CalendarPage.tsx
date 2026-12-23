import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { db } from '@/db/db';
import { useSettings } from '@/store/settings';
import {
  addDays,
  addMonths,
  fmtHuman,
  fmtMinutes,
  monthStart,
  monthTitle,
  parseDate,
  relativeDay,
  todayStr,
  weekdayOf,
} from '@/lib/dates';
import { isAllowedDayForPlan } from '@/lib/planStyle';
import type { CheckIn, JournalEntry, Plan, ScreenLog } from '@/types';
import { CheckInModal } from '@/features/checkin/CheckInModal';
import { CelebrationModal } from '@/features/achievements/CelebrationModal';
import type { AchievementDef } from '@/lib/achievements';
import {
  IconCalendar,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconJournal,
  IconLeafFall,
  IconSnowflake,
  BatteryIcon,
  MoodFaceIcon,
} from '@/components/ui/icons';
import { cx } from '@/lib/cx';

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarPage() {
  const navigate = useNavigate();
  const today = todayStr();
  const activePlanId = useSettings((s) => s.activePlanId);

  const plan = useLiveQuery(() => (activePlanId ? db.plans.get(activePlanId) : undefined), [
    activePlanId,
  ]);
  const checkins = useLiveQuery(
    () => (activePlanId ? db.checkins.where('planId').equals(activePlanId).toArray() : []),
    [activePlanId]
  );
  const screenLogs = useLiveQuery(() => db.screenLogs.toArray(), []);
  const journals = useLiveQuery(() => db.journals.toArray(), []);

  const now = parseDate(today);
  const [cursor, setCursor] = useState<[number, number]>([now.getFullYear(), now.getMonth()]);
  const [selected, setSelected] = useState<string | null>(null);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [badges, setBadges] = useState<AchievementDef[]>([]);

  const checkinByDate = useMemo(() => {
    const m = new Map<string, CheckIn>();
    for (const c of checkins ?? []) m.set(c.date, c);
    return m;
  }, [checkins]);
  const logByDate = useMemo(() => {
    const m = new Map<string, ScreenLog>();
    for (const l of screenLogs ?? []) m.set(l.date, l);
    return m;
  }, [screenLogs]);
  const journalByDate = useMemo(() => {
    const m = new Map<string, JournalEntry>();
    for (const j of journals ?? []) m.set(j.date, j);
    return m;
  }, [journals]);

  const cells = useMemo(() => {
    const [y, mo] = cursor;
    const first = monthStart(y, mo);
    const offset = (weekdayOf(first) + 6) % 7; // Monday-first
    const start = addDays(first, -offset);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [cursor]);

  const shiftMonth = (delta: number) => setCursor((c) => addMonths(c[0], c[1], delta));
  const goToday = () => {
    const n = parseDate(today);
    setCursor([n.getFullYear(), n.getMonth()]);
  };

  if (!plan) {
    return (
      <div className="flex flex-col items-center gap-4 pt-16 text-center">
        <IconCalendar className="w-10 h-10 text-accent" />
        <div>
          <h1 className="text-xl font-bold">No active detox</h1>
          <p className="text-muted text-sm mt-1">Create a plan first — then your days live here.</p>
        </div>
        <Link to="/" className="text-accent underline underline-offset-2 text-sm">
          Go home →
        </Link>
      </div>
    );
  }

  const selectedCheckin = selected ? checkinByDate.get(selected) : undefined;
  const selectedLog = selected ? logByDate.get(selected) : undefined;
  const selectedJournal = selected ? journalByDate.get(selected) : undefined;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{monthTitle(cursor[0], cursor[1])}</h1>
        <div className="flex items-center gap-1">
          <Button variant="surface" size="sm" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
            <IconChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="surface" size="sm" onClick={goToday} disabled={cursor[0] === now.getFullYear() && cursor[1] === now.getMonth()}>
            Today
          </Button>
          <Button variant="surface" size="sm" aria-label="Next month" onClick={() => shiftMonth(1)}>
            <IconChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-7 gap-1.5 mb-2" aria-hidden="true">
          {WEEKDAY_HEADERS.map((h) => (
            <div key={h} className="text-center text-[11px] font-medium text-muted py-1">
              {h}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5" role="grid" aria-label="Detox calendar">
          {cells.map((date) => {
            const inMonth = date.slice(0, 7) === `${cursor[0]}-${String(cursor[1] + 1).padStart(2, '0')}`;
            const future = date > today;
            const beforeStart = date < plan.startDate;
            const status = checkinByDate.get(date)?.status ?? null;
            const allowed = isAllowedDayForPlan(plan, date) && !status;
            const isToday = date === today;
            const hasLog = logByDate.has(date);
            const hasJournal = journalByDate.has(date);
            const filled = status === 'success' || status === 'slip';

            return (
              <button
                key={date}
                role="gridcell"
                aria-label={`${fmtHuman(date)}${status ? `, ${status}` : ''}${allowed ? ', allowed day' : ''}`}
                onClick={() => setSelected(date)}
                className={cx(
                  'relative aspect-square rounded-xl border flex flex-col items-center justify-center transition-all hover:scale-[1.04] active:scale-[0.97]',
                  !inMonth && 'opacity-35',
                  future && 'text-muted/60',
                  status === 'success' && 'bg-accent border-accent text-on-accent',
                  status === 'slip' && 'bg-terra border-terra text-[#3B2317]',
                  status === 'freeze' && 'bg-muted/20 border-dashed border-muted/50 text-muted',
                  !status && allowed && 'border-2 border-dashed border-accent/60 bg-sage-50 dark:bg-sage-900/30 text-accent',
                  !status && !allowed && 'bg-card border-border text-fg',
                  future && !status && 'bg-transparent',
                  beforeStart && !status && 'opacity-50',
                  isToday && 'ring-2 ring-accent ring-offset-2 ring-offset-bg'
                )}
              >
                <span className="text-sm font-medium tabular-nums leading-none">
                  {Number(date.slice(8, 10))}
                </span>
                {status === 'success' && <IconCheck className="absolute top-1 right-1 w-3 h-3 opacity-80" />}
                {status === 'slip' && <IconLeafFall className="absolute top-1 right-1 w-3 h-3 opacity-80" />}
                {status === 'freeze' && <IconSnowflake className="absolute top-1 right-1 w-3 h-3 opacity-70" />}
                {(hasLog || hasJournal) && (
                  <span className="absolute bottom-1 flex gap-1">
                    {hasLog && (
                      <i className={cx('h-1 w-1 rounded-full inline-block', filled ? 'bg-white/85' : 'bg-accent')} title="Screen time logged" />
                    )}
                    {hasJournal && (
                      <i className={cx('h-1 w-1 rounded-full inline-block', filled ? 'bg-white/85' : 'bg-terra')} title="Journal written" />
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-4 text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-[3px] bg-accent inline-block" /> clean
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-[3px] bg-terra inline-block" /> slip
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-[3px] bg-muted/40 border border-dashed border-muted/60 inline-block" /> freeze
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-[3px] border-2 border-dashed border-accent/60 inline-block" /> allowed day
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-1.5 w-1.5 rounded-full bg-accent inline-block" /> screen time
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-1.5 w-1.5 rounded-full bg-terra inline-block" /> journal
          </span>
        </div>
        <p className="text-xs text-muted mt-3">Tap any day to view, check in, or backfill it.</p>
      </Card>

      {selected && (
        <DaySheet
          plan={plan}
          date={selected}
          today={today}
          checkin={selectedCheckin}
          screenLog={selectedLog}
          journal={selectedJournal}
          onClose={() => setSelected(null)}
          onEditCheckin={() => setCheckInOpen(true)}
          onOpenLog={() => navigate(`/log?date=${selected}`)}
          onOpenJournal={() => navigate(`/journal?date=${selected}`)}
        />
      )}

      {selected && plan.id != null && (
        <CheckInModal
          open={checkInOpen}
          onClose={() => setCheckInOpen(false)}
          plan={plan}
          date={selected}
          existing={selectedCheckin}
          onSaved={(fresh) => {
            if (fresh.length > 0) setBadges(fresh);
          }}
        />
      )}
      <CelebrationModal badges={badges} onClose={() => setBadges([])} />
    </div>
  );
}

interface DaySheetProps {
  plan: Plan;
  date: string;
  today: string;
  checkin?: CheckIn | undefined;
  screenLog?: ScreenLog | undefined;
  journal?: JournalEntry | undefined;
  onClose: () => void;
  onEditCheckin: () => void;
  onOpenLog: () => void;
  onOpenJournal: () => void;
}

function DaySheet({
  plan,
  date,
  today,
  checkin,
  screenLog,
  journal,
  onClose,
  onEditCheckin,
  onOpenLog,
  onOpenJournal,
}: DaySheetProps) {
  const future = date > today;
  const beforeStart = date < plan.startDate;
  const allowed = isAllowedDayForPlan(plan, date);
  const editable = !future && !beforeStart && !allowed;
  const status = checkin?.status ?? null;

  return (
    <Modal open onClose={onClose} title={`${relativeDay(date)} · ${fmtHuman(date).split(', ')[1] ?? ''}`}>
      <div className="flex flex-col gap-4">
        {/* check-in status */}
        <div className="flex items-start gap-3 rounded-2xl border border-border p-4">
          {allowed ? (
            <>
              <IconCalendar className="w-6 h-6 text-accent shrink-0" />
              <div>
                <div className="font-medium">Allowed day</div>
                <p className="text-sm text-muted">
                  Social media is on the schedule today — no check-in needed, and your streak is
                  untouched.
                </p>
              </div>
            </>
          ) : future ? (
            <>
              <IconCalendar className="w-6 h-6 text-muted shrink-0" />
              <div>
                <div className="font-medium">A day yet to come</div>
                <p className="text-sm text-muted">Check-ins open when the day arrives.</p>
              </div>
            </>
          ) : beforeStart ? (
            <>
              <IconCalendar className="w-6 h-6 text-muted shrink-0" />
              <div>
                <div className="font-medium">Before your plan started</div>
                <p className="text-sm text-muted">This plan began on {fmtHuman(plan.startDate)}.</p>
              </div>
            </>
          ) : status ? (
            <>
              {status === 'success' && <IconCheck className="w-6 h-6 text-accent shrink-0" />}
              {status === 'slip' && <IconLeafFall className="w-6 h-6 text-terra shrink-0" />}
              {status === 'freeze' && <IconSnowflake className="w-6 h-6 text-muted shrink-0" />}
              <div className="min-w-0">
                <div className="font-medium">
                  {status === 'success'
                    ? 'Clean day'
                    : status === 'slip'
                      ? 'Slip day — tomorrow was fresh'
                      : 'Frozen — streak was safe'}
                </div>
                {checkin && checkin.cravingsResisted > 0 && (
                  <div className="text-sm text-muted">
                    {checkin.cravingsResisted} craving{checkin.cravingsResisted === 1 ? '' : 's'} resisted
                  </div>
                )}
                {checkin?.note && <p className="text-sm text-muted mt-1 whitespace-pre-wrap">{checkin.note}</p>}
              </div>
            </>
          ) : (
            <>
              <IconCalendar className="w-6 h-6 text-muted shrink-0" />
              <div>
                <div className="font-medium">Not checked in yet</div>
                <p className="text-sm text-muted">How did this day go?</p>
              </div>
            </>
          )}
        </div>

        {editable && (
          <Button className="h-11" onClick={onEditCheckin}>
            {status ? 'Edit check-in' : 'Check in this day'}
          </Button>
        )}

        {/* screen time */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border p-4">
          <div className="flex items-center gap-3 min-w-0">
            <IconClock className="w-5 h-5 text-accent shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-medium">Screen time</div>
              <div className="text-sm text-muted truncate">
                {screenLog ? fmtMinutes(screenLog.totalMinutes) : 'Not logged'}
              </div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onOpenLog}>
            {screenLog ? 'Open' : 'Log'}
          </Button>
        </div>

        {/* journal */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border p-4">
          <div className="flex items-center gap-3 min-w-0">
            <IconJournal className="w-5 h-5 text-accent shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-medium">Journal</div>
              {journal ? (
                <div className="flex items-center gap-1.5 text-sm text-muted">
                  <MoodFaceIcon level={journal.mood} className="w-4 h-4 shrink-0" />
                  <BatteryIcon level={journal.energy} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{journal.note || 'Entry written'}</span>
                </div>
              ) : (
                <div className="text-sm text-muted">Nothing written</div>
              )}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onOpenJournal}>
            {journal ? 'Open' : 'Write'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
