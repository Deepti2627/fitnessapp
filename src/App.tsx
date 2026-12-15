import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AppShell } from '@/components/layout/AppShell';
import { PageSkeleton } from '@/components/ui/Feedback';
import { Toaster } from '@/components/ui/Toast';
import { CelebrationLayer } from '@/components/ui/Celebration';
import { StepCounterSync } from '@/features/steps/StepCounter';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useAppStore } from '@/store/useAppStore';

const Landing = lazy(() => import('@/pages/Landing'));
const Onboarding = lazy(() => import('@/pages/Onboarding'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Workouts = lazy(() => import('@/pages/Workouts'));
const WorkoutDetail = lazy(() => import('@/pages/WorkoutDetail'));
const Exercises = lazy(() => import('@/pages/Exercises'));
const WorkoutPlayer = lazy(() => import('@/pages/WorkoutPlayer'));
const Nutrition = lazy(() => import('@/pages/Nutrition'));
const Progress = lazy(() => import('@/pages/Progress'));
const Challenges = lazy(() => import('@/pages/Challenges'));
const Coach = lazy(() => import('@/pages/Coach'));
const Profile = lazy(() => import('@/pages/Profile'));
const Settings = lazy(() => import('@/pages/Settings'));
const NotFound = lazy(() => import('@/pages/NotFound'));

function RequireProfile({ children }: { children: ReactNode }) {
  const hasProfile = useAppStore((s) => !!s.profile);
  return hasProfile ? <>{children}</> : <Navigate to="/" replace />;
}

const FullPageFallback = () => <div className="mx-auto max-w-5xl p-8"><PageSkeleton /></div>;

export default function App() {
  const reducedMotion = useAppStore((s) => s.settings.reducedMotion);
  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <ErrorBoundary>
        <Suspense fallback={<FullPageFallback />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/workout-player" element={<RequireProfile><WorkoutPlayer /></RequireProfile>} />
            <Route element={<RequireProfile><AppShell /></RequireProfile>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/workouts" element={<Workouts />} />
              <Route path="/workouts/:id" element={<WorkoutDetail />} />
              <Route path="/exercises" element={<Exercises />} />
              <Route path="/nutrition" element={<Nutrition />} />
              <Route path="/progress" element={<Progress />} />
              <Route path="/challenges" element={<Challenges />} />
              <Route path="/coach" element={<Coach />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <Toaster />
      <CelebrationLayer />
      <StepCounterSync />
    </MotionConfig>
  );
}
