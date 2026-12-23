import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cx } from '@/lib/cx';
import { fmtHuman, relativeDay, todayStr } from '@/lib/dates';
import { upsertJournal, deleteJournal, listJournalEntries } from '@/db/repo/journals';
import { syncAchievements } from '@/db/sync';
import type { AchievementDef } from '@/lib/achievements';
import type { JournalEntry } from '@/types';
import { CelebrationModal } from '@/features/achievements/CelebrationModal';
import { IconJournal, IconPlus, IconTrash, MoodFaceIcon, BatteryIcon } from '@/components/ui/icons';

const MOOD_LABELS = ['Awful', 'Low', 'Okay', 'Good', 'Great'];
const ENERGY_LABELS = ['Drained', 'Tired', 'Steady', 'Good', 'Buzzing'];
const MOOD_ICONS: ReactNode[] = [1, 2, 3, 4, 5].map((l) => (
  <MoodFaceIcon key={l} level={l} className="w-7 h-7" />
));
const ENERGY_ICONS: ReactNode[] = [1, 2, 3, 4, 5].map((l) => (
  <BatteryIcon key={l} level={l} className="w-8 h-6" />
));

interface Draft {
  date: string;
  mood: number;
  energy: number;
  note: string;
  tags: string;
}

const emptyDraft = (): Draft => ({ date: todayStr(), mood: 3, energy: 3, note: '', tags: '' });

export function JournalPage() {
  const [searchParams] = useSearchParams();
  const presetRaw = searchParams.get('date');
  const presetDate =
    presetRaw && /^\d{4}-\d{2}-\d{2}$/.test(presetRaw) && presetRaw <= todayStr() ? presetRaw : null;

  const entries = useLiveQuery(() => listJournalEntries(90), []);
  const [open, setOpen] = useState(!!presetDate);
  const [draft, setDraft] = useState<Draft>(() =>
    presetDate ? { ...emptyDraft(), date: presetDate } : emptyDraft()
  );
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [badges, setBadges] = useState<AchievementDef[]>([]);

  const startNew = () => {
    setEditing(null);
    setDraft(emptyDraft());
    setOpen(true);
  };

  const startEdit = (e: JournalEntry) => {
    setEditing(e);
    setDraft({
      date: e.date,
      mood: e.mood,
      energy: e.energy,
      note: e.note,
      tags: e.tags.join(', '),
    });
    setOpen(true);
  };

  const save = async () => {
    await upsertJournal({
      date: draft.date,
      mood: draft.mood,
      energy: draft.energy,
      note: draft.note.trim(),
      tags: draft.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    });
    const fresh = await syncAchievements();
    if (fresh.length > 0) setBadges(fresh);
    setOpen(false);
  };

  const remove = async (id?: number) => {
    if (id == null) return;
    if (!window.confirm('Delete this journal entry?')) return;
    await deleteJournal(id);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Journal</h1>
        <Button size="sm" onClick={startNew}>
          <IconPlus className="w-4 h-4" /> New entry
        </Button>
      </div>

      {entries == null || entries.length === 0 ? (
        <Card className="p-8 text-center">
          <IconJournal className="w-10 h-10 mx-auto text-accent" />
          <p className="text-muted mt-3 text-sm">
            Nothing here yet. A sentence a day is plenty — future you will love reading it back.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {entries.map((e) => (
            <Card key={e.id} className="p-4">
              <button className="w-full text-left" onClick={() => startEdit(e)}>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="text-sm font-medium text-fg">{relativeDay(e.date)}</span>
                  <span className="flex items-center gap-2" aria-hidden="true">
                    <span title={`Mood: ${MOOD_LABELS[e.mood - 1]}`}>
                      <MoodFaceIcon level={e.mood} className="w-6 h-6 text-accent" />
                    </span>
                    <span title={`Energy: ${ENERGY_LABELS[e.energy - 1]}`}>
                      <BatteryIcon level={e.energy} className="w-7 h-5 text-terra" />
                    </span>
                  </span>
                </div>
                {e.note && <p className="text-sm text-muted whitespace-pre-wrap">{e.note}</p>}
                {e.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {e.tags.map((t) => (
                      <span
                        key={t}
                        className="text-xs rounded-full bg-sage-50 dark:bg-sage-900/40 text-muted px-2 py-0.5"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </button>
              <button
                onClick={() => remove(e.id)}
                aria-label={`Delete entry from ${fmtHuman(e.date)}`}
                className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-terra"
              >
                <IconTrash className="w-3.5 h-3.5" /> Delete
              </button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit entry' : 'New entry'}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="j-date">
              Date
            </label>
            <input
              id="j-date"
              type="date"
              max={todayStr()}
              value={draft.date}
              onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value || todayStr() }))}
              className="w-full h-11 rounded-xl border border-border bg-bg px-3 text-fg focus:outline-2 focus:outline-accent"
            />
          </div>

          <Scale
            label="Mood"
            icons={MOOD_ICONS}
            labels={MOOD_LABELS}
            value={draft.mood}
            onChange={(mood) => setDraft((d) => ({ ...d, mood }))}
          />
          <Scale
            label="Energy"
            icons={ENERGY_ICONS}
            labels={ENERGY_LABELS}
            value={draft.energy}
            onChange={(energy) => setDraft((d) => ({ ...d, energy }))}
          />

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="j-note">
              Note
            </label>
            <textarea
              id="j-note"
              rows={4}
              value={draft.note}
              onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
              placeholder="How did today feel? What was hard, what helped?"
              className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="j-tags">
              Tags <span className="text-muted font-normal">(comma separated)</span>
            </label>
            <input
              id="j-tags"
              value={draft.tags}
              onChange={(e) => setDraft((d) => ({ ...d, tags: e.target.value }))}
              placeholder="bored, evening, walked"
              className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
            />
          </div>

          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={save}>
              Save entry
            </Button>
          </div>
        </div>
      </Modal>

      <CelebrationModal badges={badges} onClose={() => setBadges([])} />
    </div>
  );
}

function Scale({
  label,
  icons,
  labels,
  value,
  onChange,
}: {
  label: string;
  icons: ReactNode[];
  labels: string[];
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <div className="grid grid-cols-5 gap-2">
        {icons.map((iconNode, i) => {
          const v = i + 1;
          return (
            <button
              key={v}
              onClick={() => onChange(v)}
              aria-pressed={value === v}
              aria-label={`${label}: ${labels[i]}`}
              className={cx(
                'flex flex-col items-center gap-1 rounded-xl border-2 py-2 transition-colors',
                value === v ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent' : 'border-border text-muted'
              )}
            >
              {iconNode}
              <span className="text-[10px]">{labels[i]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
