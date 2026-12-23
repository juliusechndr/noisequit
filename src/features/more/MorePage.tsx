import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { cx } from '@/lib/cx';
import { db } from '@/db/db';
import { listPlans, setPlanStatus } from '@/db/repo/plans';
import { useSettings, type ThemeMode } from '@/store/settings';
import { PlanModal } from '@/features/plan/PlanModal';
import { exportBackup, parseBackup, importBackup, resetEverything } from '@/lib/backup';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { styleSummary } from '@/lib/planStyle';
import { fmtHuman } from '@/lib/dates';
import { syncAchievements } from '@/db/sync';
import {
  IconSun,
  IconMoon,
  IconMonitor,
  IconDownload,
  IconUpload,
  IconTrash,
  IconEdit,
  IconPlus,
} from '@/components/ui/icons';

const THEMES: { mode: ThemeMode; label: string; Icon: typeof IconSun }[] = [
  { mode: 'light', label: 'Light', Icon: IconSun },
  { mode: 'dark', label: 'Dark', Icon: IconMoon },
  { mode: 'system', label: 'Auto', Icon: IconMonitor },
];

export function MorePage() {
  const displayName = useSettings((s) => s.displayName);
  const setDisplayName = useSettings((s) => s.setDisplayName);
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const activePlanId = useSettings((s) => s.activePlanId);
  const setActivePlanId = useSettings((s) => s.setActivePlanId);

  const plans = useLiveQuery(() => listPlans(), []);
  const activePlan = plans?.find((p) => p.id === activePlanId) ?? plans?.find((p) => p.status === 'active');

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<number | undefined>(undefined);
  const [importMsg, setImportMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const openNewPlan = () => {
    setEditingPlan(undefined);
    setPlanModalOpen(true);
  };
  const openEditPlan = (id: number) => {
    setEditingPlan(id);
    setPlanModalOpen(true);
  };

  const handleImport = async (file: File) => {
    try {
      const backup = await parseBackup(file);
      const ok = window.confirm(
        `Restore backup from ${fmtHuman(backup.exportedAt.slice(0, 10))}? This replaces ALL current data.`
      );
      if (!ok) return;
      const counts = await importBackup(backup);
      const restoredPlan = await listPlans();
      const active = restoredPlan.find((p) => p.status === 'active');
      if (active?.id != null) setActivePlanId(active.id);
      setImportMsg(
        `Restored ${counts.checkins} check-ins, ${counts.screenLogs} screen logs, ${counts.journals} journal entries, ${counts.achievements} badges${counts.customPlatforms > 0 ? `, ${counts.customPlatforms} custom platforms` : ''}.`
      );
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : 'Import failed.');
    }
  };

  const handleReset = async () => {
    const ok = window.confirm(
      'Delete ALL data (plans, check-ins, logs, journal, badges) and start over? This cannot be undone.'
    );
    if (!ok) return;
    await resetEverything();
    window.location.reload();
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">More</h1>

      {/* profile */}
      <Card className="p-4">
        <CardTitle>Profile</CardTitle>
        <label className="block text-sm text-muted mt-3 mb-1.5" htmlFor="mp-name">
          Display name
        </label>
        <input
          id="mp-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Your name"
          className="w-full h-11 rounded-xl border border-border bg-bg px-3.5 text-fg placeholder:text-muted/70 focus:outline-2 focus:outline-accent"
        />
      </Card>

      {/* appearance */}
      <Card className="p-4">
        <CardTitle>Appearance</CardTitle>
        <div className="grid grid-cols-3 gap-2 mt-3">
          {THEMES.map(({ mode, label, Icon }) => (
            <button
              key={mode}
              onClick={() => setTheme(mode)}
              aria-pressed={theme === mode}
              className={cx(
                'flex flex-col items-center gap-1.5 rounded-xl border-2 py-3 text-sm transition-colors',
                theme === mode ? 'border-accent bg-sage-50 dark:bg-sage-900/40 text-accent' : 'border-border text-muted'
              )}
            >
              <Icon className="w-5 h-5" />
              {label}
            </button>
          ))}
        </div>
      </Card>

      {/* plans */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <CardTitle>Detox plans</CardTitle>
          <Button variant="ghost" size="sm" onClick={openNewPlan}>
            <IconPlus className="w-4 h-4" /> New
          </Button>
        </div>

        {activePlan && (
          <div className="mt-3 rounded-2xl border border-accent/40 bg-sage-50/50 dark:bg-sage-900/25 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{activePlan.name}</span>
              <button
                onClick={() => activePlan.id != null && openEditPlan(activePlan.id)}
                aria-label={`Edit ${activePlan.name}`}
                className="p-2 rounded-lg text-muted hover:text-accent"
              >
                <IconEdit className="w-4 h-4" />
              </button>
            </div>
            <div className="text-sm text-muted mt-1">
              Since {fmtHuman(activePlan.startDate)} · {styleSummary(activePlan)}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {activePlan.platforms.map((p) => (
                <span key={p} className="flex items-center gap-1.5 text-xs rounded-full bg-card border border-border text-muted px-2 py-0.5">
                  <PlatformIcon name={p} size={12} /> {p}
                </span>
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <Button
                variant="surface"
                size="sm"
                onClick={async () => {
                  if (activePlan.id == null) return;
                  await setPlanStatus(activePlan.id, 'completed');
                  setActivePlanId(null);
                  await syncAchievements();
                }}
              >
                Complete detox
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  if (activePlan.id == null) return;
                  await setPlanStatus(activePlan.id, 'archived');
                  setActivePlanId(null);
                }}
              >
                Archive
              </Button>
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-col gap-2">
          {plans
            ?.filter((p) => p.id !== activePlan?.id)
            .map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border p-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{p.name}</div>
                  <div className="text-xs text-muted">
                    {p.status === 'completed' ? 'Completed' : 'Archived'} · since{' '}
                    {fmtHuman(p.startDate)}
                  </div>
                </div>
                {p.status !== 'completed' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      if (p.id == null) return;
                      const currentActive = await db.plans.where('status').equals('active').first();
                      if (currentActive?.id != null)
                        await setPlanStatus(currentActive.id, 'archived');
                      await setPlanStatus(p.id, 'active');
                      setActivePlanId(p.id);
                    }}
                  >
                    Make active
                  </Button>
                )}
              </div>
            ))}
        </div>
      </Card>

      {/* data */}
      <Card className="p-4">
        <CardTitle>Your data</CardTitle>
        <p className="text-sm text-muted mt-2">
          Everything lives on this device — nothing is sent anywhere. Keep a backup file to move
          between devices.
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <Button variant="surface" size="sm" onClick={exportBackup}>
            <IconDownload className="w-4 h-4" /> Export backup
          </Button>
          <Button variant="surface" size="sm" onClick={() => fileRef.current?.click()}>
            <IconUpload className="w-4 h-4" /> Import backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImport(f);
              e.target.value = '';
            }}
          />
        </div>
        {importMsg && <p className="text-sm text-accent mt-2">{importMsg}</p>}
        <div className="mt-4 pt-4 border-t border-border">
          <Button variant="danger" size="sm" onClick={handleReset}>
            <IconTrash className="w-4 h-4" /> Delete everything
          </Button>
        </div>
      </Card>

      {/* about */}
      <Card className="p-4">
        <CardTitle>About</CardTitle>
        <p className="text-sm text-muted mt-2">
          FallenAverage v0.2.0 — a calm, offline-first social media detox tracker. Install it as
          an app from your browser menu (Install / Add to Home Screen) for the full experience.
        </p>
      </Card>

      {plans != null && (
        <PlanModal
          open={planModalOpen}
          onClose={() => setPlanModalOpen(false)}
          plan={plans.find((p) => p.id === editingPlan)}
        />
      )}
    </div>
  );
}
