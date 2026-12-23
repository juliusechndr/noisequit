import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card } from '@/components/ui/Card';
import { db } from '@/db/db';
import { ACHIEVEMENTS } from '@/lib/achievements';
import { syncAchievements } from '@/db/sync';
import { fmtShort } from '@/lib/dates';
import { IconLock } from '@/components/ui/icons';
import { cx } from '@/lib/cx';

export function AchievementsPage() {
  const unlockedRows = useLiveQuery(() => db.achievements.toArray(), []);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    syncAchievements().then((fresh) => {
      if (fresh.length > 0) setPulse(true);
    });
  }, []);

  const unlocked = useMemo(
    () => new Map((unlockedRows ?? []).map((r) => [r.key, r.unlockedAt])),
    [unlockedRows]
  );

  const unlockedCount = unlocked.size;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">Achievements</h1>
        <p className="text-muted text-sm">
          {unlockedCount} / {ACHIEVEMENTS.length} unlocked
          {pulse && <span className="text-accent"> · new badge earned!</span>}
        </p>
      </div>

      <div className="h-2 rounded-full bg-border overflow-hidden">
        <div
          className="h-full rounded-full bg-accent transition-all duration-500"
          style={{ width: `${(unlockedCount / ACHIEVEMENTS.length) * 100}%` }}
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {ACHIEVEMENTS.map((a) => {
          const at = unlocked.get(a.key);
          const isUnlocked = at != null;
          return (
            <Card
              key={a.key}
              className={cx(
                'p-4 flex flex-col items-center gap-2 text-center transition-colors',
                isUnlocked ? 'border-accent/40 bg-sage-50/50 dark:bg-sage-900/25' : 'opacity-80'
              )}
            >
              <span
                className={cx('text-4xl', !isUnlocked && 'grayscale opacity-50')}
                role="img"
                aria-label={a.title}
              >
                {a.emoji}
              </span>
              <div className="flex items-center gap-1.5 font-semibold text-sm">
                {isUnlocked ? a.title : <><IconLock className="w-3.5 h-3.5 text-muted" /> {a.title}</>}
              </div>
              <p className="text-xs text-muted leading-snug">{a.description}</p>
              {isUnlocked && (
                <span className="text-[10px] text-accent font-medium mt-auto">
                  {fmtShort(at.slice(0, 10))}
                </span>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
