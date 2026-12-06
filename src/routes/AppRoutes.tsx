import { Suspense, lazy, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from '../layouts/AppLayout';
import { RouteSkeleton } from './RouteSkeleton';

const HomePage = lazy(() => import('../pages/HomePage'));
const AnalysisPage = lazy(() => import('../pages/AnalysisPage'));
const MarketsPage = lazy(() => import('../pages/MarketsPage'));
const CalendarPage = lazy(() => import('../pages/CalendarPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteSkeleton />}>{children}</Suspense>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Lazy><HomePage /></Lazy>} />
        <Route path="analysis/:pair" element={<Lazy><AnalysisPage /></Lazy>} />
        <Route path="analysis/:pair/:section" element={<Lazy><AnalysisPage /></Lazy>} />
        <Route path="markets" element={<Lazy><MarketsPage /></Lazy>} />
        <Route path="calendar" element={<Lazy><CalendarPage /></Lazy>} />
        <Route path="*" element={<Lazy><NotFoundPage /></Lazy>} />
      </Route>
    </Routes>
  );
}
