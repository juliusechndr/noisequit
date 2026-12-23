import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { HomePage } from '@/features/home/HomePage';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import { JournalPage } from '@/features/journal/JournalPage';
import { MorePage } from '@/features/more/MorePage';
import { useSettings } from '@/store/settings';
import { lazy, Suspense } from 'react';

// chart-heavy pages are lazy-loaded to keep the first paint fast
const ScreenTimePage = lazy(() =>
  import('@/features/screentime/ScreenTimePage').then((m) => ({ default: m.ScreenTimePage }))
);
const StatsPage = lazy(() =>
  import('@/features/stats/StatsPage').then((m) => ({ default: m.StatsPage }))
);
const AchievementsPage = lazy(() =>
  import('@/features/achievements/AchievementsPage').then((m) => ({
    default: m.AchievementsPage,
  }))
);

function PageFallback() {
  return (
    <div className="flex justify-center pt-16">
      <span className="h-8 w-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
    </div>
  );
}

function useTheme() {
  const theme = useSettings((s) => s.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

export function App() {
  const onboarded = useSettings((s) => s.onboarded);
  useTheme();

  if (!onboarded) {
    return <OnboardingPage />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route
            path="log"
            element={
              <Suspense fallback={<PageFallback />}>
                <ScreenTimePage />
              </Suspense>
            }
          />
          <Route path="journal" element={<JournalPage />} />
          <Route
            path="stats"
            element={
              <Suspense fallback={<PageFallback />}>
                <StatsPage />
              </Suspense>
            }
          />
          <Route
            path="achievements"
            element={
              <Suspense fallback={<PageFallback />}>
                <AchievementsPage />
              </Suspense>
            }
          />
          <Route path="more" element={<MorePage />} />
          <Route path="*" element={<HomePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
