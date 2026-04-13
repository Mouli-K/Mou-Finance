import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';

import { FinanceProvider, useFinance } from '@/app/finance-provider';
import { AccountsScreen } from '@/features/accounts/accounts-screen';
import { AuthGate } from '@/features/auth/auth-gate';
import { MobileShell } from '@/features/layout/mobile-shell';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { TransactionsScreen } from '@/features/transactions/transactions-screen';

const ReportsScreen = lazy(() =>
  import('@/features/reports/reports-screen').then((module) => ({
    default: module.ReportsScreen,
  })),
);

function App() {
  return (
    <FinanceProvider>
      <HashRouter>
        <AppContent />
      </HashRouter>
    </FinanceProvider>
  );
}

function AppContent() {
  const { stage } = useFinance();

  if (stage === 'loading') {
    return <LoadingSanctuary />;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <AuthGate>
            <MobileShell />
          </AuthGate>
        }
      >
        <Route index element={<Navigate to="/accounts" replace />} />
        <Route path="accounts" element={<AccountsScreen />} />
        <Route path="transactions" element={<TransactionsScreen />} />
        <Route
          path="reports"
          element={
            <Suspense fallback={<LoadingSanctuary />}>
              <ReportsScreen />
            </Suspense>
          }
        />
        <Route path="profile" element={<ProfileScreen />} />
      </Route>
    </Routes>
  );
}

function LoadingSanctuary() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-6 text-center">
      <div className="max-w-xs animate-pulse">
        <div className="mx-auto h-16 w-16 rounded-3xl bg-primary/10" />
        <h1 className="mt-6 font-headline text-xl font-extrabold text-on-surface">Preparing your local sanctuary</h1>
        <p className="mt-2 text-sm leading-6 text-on-surface-variant">Opening the SQLite vault, loading your profile, and restoring cached state.</p>
      </div>
    </div>
  );
}

export default App;
