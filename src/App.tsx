import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { type ReactElement, Suspense, lazy } from 'react';
import { useTheme } from '@hooks/useTheme';
import { HomePage } from '@pages/HomePage';
import { ReloadPrompt } from '@components/ReloadPrompt';
import styles from './App.module.css';

/**
 * Routes are code-split with React.lazy so heavy dependencies load on demand:
 * the map adapter only downloads on the dashboard/trip screens, uPlot only on
 * trip detail. Home stays eager for an instant first paint.
 *
 * HashRouter keeps deep links working after a hard refresh on GitHub Pages,
 * which serves a single static index.html without server-side rewrites.
 */
const DashboardPage = lazy(() =>
  import('@pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const NavigatePage = lazy(() =>
  import('@pages/NavigatePage').then((m) => ({ default: m.NavigatePage })),
);
const SettingsPage = lazy(() =>
  import('@pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const HistoryPage = lazy(() =>
  import('@pages/HistoryPage').then((m) => ({ default: m.HistoryPage })),
);
const TripDetailPage = lazy(() =>
  import('@pages/TripDetailPage').then((m) => ({ default: m.TripDetailPage })),
);

function Loading(): ReactElement {
  return <div className={styles.loading}>Loading…</div>;
}

export function App(): ReactElement {
  useTheme();
  return (
    <HashRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/navigate" element={<NavigatePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/trip/:id" element={<TripDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <ReloadPrompt />
    </HashRouter>
  );
}
