import { lazy, Suspense, useEffect, useState, useRef } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { motion, AnimatePresence } from 'motion/react';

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
  const location = useLocation();
  const [showExitToast, setShowExitToast] = useState(false);
  const lastBackPress = useRef(0);

  useEffect(() => {
    const handler = CapApp.addListener('backButton', () => {
      const now = Date.now();
      if (now - lastBackPress.current < 2000) {
        CapApp.exitApp();
      } else {
        lastBackPress.current = now;
        setShowExitToast(true);
        setTimeout(() => setShowExitToast(false), 2000);
      }
    });

    return () => {
      handler.then(h => h.remove());
    };
  }, []);

  if (stage === 'loading') {
    return <LoadingSanctuary />;
  }

  return (
    <>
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

      <AnimatePresence>
        {showExitToast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 left-1/2 z-[9999] -translate-x-1/2 rounded-2xl bg-on-surface/90 px-6 py-3 text-sm font-bold text-surface shadow-2xl backdrop-blur-md"
          >
            Press back again to close the app
          </motion.div>
        )}
      </AnimatePresence>
    </>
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
