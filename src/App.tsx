import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { TodayPage } from '@/features/today/TodayPage';
import { PlanPage } from '@/features/plan/PlanPage';
import { ReviewPage } from '@/features/review/ReviewPage';
import { useSettings } from '@/store/settings';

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
          <Route index element={<TodayPage />} />
          <Route path="plan" element={<PlanPage />} />
          <Route path="review" element={<ReviewPage />} />
          {/* legacy v1.x paths land on Today; nothing is lost, data is archived */}
          <Route path="*" element={<TodayPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
