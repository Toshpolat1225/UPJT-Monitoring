import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoadError } from './components/LoadError';
import { AppLayout } from './components/layout/AppLayout';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { EntriesPage } from './pages/EntriesPage';
import { LimitsPage } from './pages/LimitsPage';
import { MasterDataPage } from './pages/MasterDataPage';
import { UsersPage } from './pages/UsersPage';
import { AuditPage } from './pages/AuditPage';
import { DocsPage } from './pages/DocsPage';
import { FleetMonitoringPage } from './pages/FleetMonitoringPage';
import type { AppRole } from './types';

export type ViewKey =
  | 'dashboard'
  | 'entries'
  | 'limits'
  | 'master-data'
  | 'users'
  | 'audit'
  | 'fleet'
  | 'docs';

function AppContent() {
  const { profile, roles, loading, loadError, refresh } = useAuth();
  const [view, setView] = useState<ViewKey>('dashboard');

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
      </div>
    );
  }

  if (loadError) {
    return (
      <main className="grid min-h-screen place-items-center bg-background p-4">
        <LoadError message={loadError} onRetry={() => void refresh()} />
      </main>
    );
  }

  if (!profile) {
    return <AuthPage />;
  }

  const hasAny = (rs: AppRole[]) => rs.some((r) => roles.includes(r));

  const renderView = () => {
    switch (view) {
      case 'dashboard':
        return <DashboardPage />;
      case 'entries':
        return hasAny(['admin', 'gsm', 'operator', 'master']) ? <EntriesPage /> : <DashboardPage />;
      case 'limits':
        return hasAny(['admin', 'gsm', 'operator', 'management']) ? <LimitsPage /> : <DashboardPage />;
      case 'master-data':
        return hasAny(['admin', 'operator']) ? <MasterDataPage /> : <DashboardPage />;
      case 'users':
        return hasAny(['admin']) ? <UsersPage /> : <DashboardPage />;
      case 'audit':
        return hasAny(['admin', 'gsm', 'operator']) ? <AuditPage /> : <DashboardPage />;
      case 'fleet':
        return hasAny(['admin', 'gsm', 'operator', 'master', 'management']) ? <FleetMonitoringPage /> : <DashboardPage />;
      case 'docs':
        return <DocsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <AppLayout currentView={view} onNavigate={setView}>
      {renderView()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
