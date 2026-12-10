import { Suspense, lazy, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from '../layouts/AppLayout';
import { RouteSkeleton } from './RouteSkeleton';

const HomePage = lazy(() => import('../pages/HomePage'));
const AnalysisPage = lazy(() => import('../pages/AnalysisPage'));
const MarketsPage = lazy(() => import('../pages/MarketsPage'));
const CalendarPage = lazy(() => import('../pages/CalendarPage'));
const ToolsPage = lazy(() => import('../pages/tools/ToolsPage'));
const PositionSizePage = lazy(() => import('../pages/tools/PositionSizePage'));
const PipCalculatorPage = lazy(() => import('../pages/tools/PipCalculatorPage'));
const PropFirmPage = lazy(() => import('../pages/tools/PropFirmPage'));
const JournalPage = lazy(() => import('../pages/JournalPage'));
const StrategyPage = lazy(() => import('../pages/StrategyPage'));
const AlertsPage = lazy(() => import('../pages/AlertsPage'));
const LearnPage = lazy(() => import('../pages/LearnPage'));
const BooksPage = lazy(() => import('../pages/BooksPage'));
const BookReaderPage = lazy(() => import('../pages/BookReaderPage'));
const TrackRecordPage = lazy(() => import('../pages/TrackRecordPage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const LegalPage = lazy(() => import('../pages/LegalPage'));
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
        <Route path="tools" element={<Lazy><ToolsPage /></Lazy>} />
        <Route path="tools/position-size" element={<Lazy><PositionSizePage /></Lazy>} />
        <Route path="tools/pip-calculator" element={<Lazy><PipCalculatorPage /></Lazy>} />
        <Route path="tools/prop-firm" element={<Lazy><PropFirmPage /></Lazy>} />
        <Route path="journal" element={<Lazy><JournalPage /></Lazy>} />
        <Route path="strategy" element={<Lazy><StrategyPage /></Lazy>} />
        <Route path="alerts" element={<Lazy><AlertsPage /></Lazy>} />
        <Route path="learn" element={<Lazy><LearnPage /></Lazy>} />
        <Route path="books" element={<Lazy><BooksPage /></Lazy>} />
        <Route path="books/:slug" element={<Lazy><BookReaderPage /></Lazy>} />
        <Route path="track-record" element={<Lazy><TrackRecordPage /></Lazy>} />
        <Route path="about" element={<Lazy><AboutPage /></Lazy>} />
        <Route path="privacy" element={<Lazy><LegalPage kind="privacy" /></Lazy>} />
        <Route path="terms" element={<Lazy><LegalPage kind="terms" /></Lazy>} />
        <Route path="disclaimer" element={<Lazy><LegalPage kind="disclaimer" /></Lazy>} />
        <Route path="*" element={<Lazy><NotFoundPage /></Lazy>} />
      </Route>
    </Routes>
  );
}
