import { NavLink, Outlet } from 'react-router';
import { cx } from '@/lib/cx';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { computeStreaks } from '@/lib/streak';
import { planAllowedDays, planStyle } from '@/lib/planStyle';
import { useSettings } from '@/store/settings';
import {
  IconHome,
  IconCalendar,
  IconJournal,
  IconStats,
  IconMore,
  IconLogo,
  IconFlame,
  IconSun,
  IconMoon,
} from '@/components/ui/icons';

const NAV = [
  { to: '/', label: 'Home', Icon: IconHome },
  { to: '/calendar', label: 'Calendar', Icon: IconCalendar },
  { to: '/journal', label: 'Journal', Icon: IconJournal },
  { to: '/stats', label: 'Stats', Icon: IconStats },
  { to: '/more', label: 'More', Icon: IconMore },
];

function useHeaderStreak() {
  const activePlanId = useSettings((s) => s.activePlanId);
  const plan = useLiveQuery(() => (activePlanId ? db.plans.get(activePlanId) : undefined), [
    activePlanId,
  ]);
  const checkins = useLiveQuery(
    () => (activePlanId ? db.checkins.where('planId').equals(activePlanId).toArray() : []),
    [activePlanId]
  );
  if (!plan || !checkins) return null;
  return computeStreaks(checkins, {
    startDate: plan.startDate,
    strict: plan.strictMode,
    allowedDays: planStyle(plan) === 'schedule' ? planAllowedDays(plan) : undefined,
  }).current;
}

function ThemeToggle() {
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
      className="p-2.5 rounded-xl text-muted hover:text-fg hover:bg-sage-50 dark:hover:bg-sage-900/40"
    >
      {theme === 'dark' ? <IconSun className="w-5 h-5" /> : <IconMoon className="w-5 h-5" />}
    </button>
  );
}

function BottomNav() {
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/90 backdrop-blur"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-5">
        {NAV.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cx(
                'flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors',
                isActive ? 'text-accent' : 'text-muted'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cx('w-6 h-6', isActive && 'scale-110')} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function Sidebar() {
  const streak = useHeaderStreak();
  return (
    <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-64 flex-col border-r border-border bg-card p-4">
      <div className="flex items-center gap-2.5 px-2 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-on-accent">
          <IconLogo className="w-5 h-5" />
        </span>
        <div className="leading-tight">
          <div className="font-semibold text-fg">FallenAverage</div>
          <div className="text-[11px] text-muted">Social media detox</div>
        </div>
      </div>

      <nav className="mt-4 flex flex-col gap-1">
        {NAV.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cx(
                'flex items-center gap-3 rounded-xl px-3 h-11 text-[15px] font-medium transition-colors',
                isActive
                  ? 'bg-sage-50 dark:bg-sage-900/40 text-accent'
                  : 'text-muted hover:text-fg hover:bg-sage-50/60 dark:hover:bg-sage-900/25'
              )
            }
          >
            <Icon className="w-5 h-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex items-center justify-between px-2">
        {streak != null && streak > 0 ? (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-accent">
            <IconFlame className="w-4 h-4" />
            {streak}-day streak
          </span>
        ) : (
          <span />
        )}
        <ThemeToggle />
      </div>
    </aside>
  );
}

export function AppShell() {
  const displayName = useSettings((s) => s.displayName);
  const streak = useHeaderStreak();

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <Sidebar />

      <div className="md:pl-64">
        <header className="sticky top-0 z-30 bg-bg/90 backdrop-blur border-b border-border/60 md:hidden">
          <div className="flex items-center justify-between px-4 h-14">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-on-accent">
                <IconLogo className="w-4 h-4" />
              </span>
              <span className="font-semibold">{displayName || 'FallenAverage'}</span>
            </div>
            {streak != null && streak > 0 ? (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-accent bg-sage-50 dark:bg-sage-900/40 rounded-full px-3 py-1">
                <IconFlame className="w-4 h-4" />
                {streak}
              </span>
            ) : (
              <ThemeToggle />
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-28 md:pb-12 md:pt-8">
          <Outlet />
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
