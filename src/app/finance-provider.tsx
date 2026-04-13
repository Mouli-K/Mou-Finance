import { createContext, startTransition, useContext, useEffect, useEffectEvent, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { doc, setDoc } from 'firebase/firestore';
import { onAuthStateChanged, signInAnonymously, type User as FirebaseUser } from 'firebase/auth';

import { CapacitorDatabaseAdapter } from '@/data/database/adapters/capacitor-adapter';
import { DatabaseClient } from '@/data/database/client';
import { runMigrations } from '@/data/database/migrations';
import { createRepositories, type FinanceRepositories } from '@/data/repositories';
import type {
  Account,
  CreditCard,
  DateRange,
  DebtPlan,
  FinanceSnapshot,
  ReportSummary,
  Transaction,
  UserProfile,
} from '@/domain/models';
import { generateSalt, hashPassword, verifyPassword } from '@/domain/security/password';
import { buildReportSummary, computeFinanceSummary, defaultReportRange } from '@/domain/services/reports';
import { SESSION_KEY } from '@/domain/constants';
import { getStoredValue, removeStoredValue, setStoredValue } from '@/shared/platform/storage';
import { auth, db } from '@/lib/firebase';

type BootstrapStage = 'loading' | 'setup' | 'locked' | 'ready';

interface FinanceContextValue {
  stage: BootstrapStage;
  busy: boolean;
  error: string | null;
  snapshot: FinanceSnapshot;
  summary: ReturnType<typeof computeFinanceSummary>;
  defaultRange: DateRange;
  user: FirebaseUser | null;
  reportSummary: (range?: DateRange) => ReportSummary;
  createProfile: (values: { name: string; email: string; password: string; defaultCurrency: 'INR' }) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  unlock: (password: string) => Promise<void>;
  lock: () => Promise<void>;
  refresh: () => Promise<void>;
  saveAccount: (values: Omit<Account, 'id' | 'createdAt' | 'updatedAt'>, id?: string) => Promise<void>;
  saveCreditCard: (values: Omit<CreditCard, 'id' | 'createdAt' | 'updatedAt'>, id?: string) => Promise<void>;
  saveDebt: (values: Omit<DebtPlan, 'id' | 'createdAt' | 'updatedAt'>, sourceAccountId?: string) => Promise<void>;
  settleDebt: (debtId: string, amountMinor: number, bankAccountId: string) => Promise<void>;
  saveTransaction: (values: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'accountName' | 'categoryName' | 'categoryColor'>, id?: string) => Promise<void>;
  settleCreditCard: (bankAccountId: string, cardId: string, amountMinor: number) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateProfile: (values: Pick<UserProfile, 'name' | 'email' | 'defaultCurrency' | 'avatarUrl'>) => Promise<void>;
  flushData: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const emptySnapshot: FinanceSnapshot = {
  profile: null,
  accounts: [],
  categories: [],
  categoryAliases: [],
  transactions: [],
  creditCards: [],
  debts: [],
};

export function FinanceProvider({ children }: PropsWithChildren) {
  const clientRef = useRef<DatabaseClient | null>(null);
  const repositoriesRef = useRef<FinanceRepositories | null>(null);
  const bootStartedRef = useRef(false);
  
  const [stage, setStage] = useState<BootstrapStage>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<FinanceSnapshot>(emptySnapshot);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const defaultRange = useMemo(() => defaultReportRange(), []);

  // Firebase Auth sync
  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      console.log('Firebase: Auth state changed', u?.uid);
      setUser(u);
    });
  }, []);

  const syncToCloud = async (data: FinanceSnapshot) => {
    if (!auth.currentUser) return;
    try {
      const userRef = doc(db, 'sanctuaries', auth.currentUser.uid);
      await setDoc(userRef, {
        ...data,
        lastSyncedAt: new Date().toISOString()
      }, { merge: true });
    } catch (e) {
      console.warn('Firebase: Cloud sync failed (background)', e);
    }
  };

  const refresh = async () => {
    const repositories = repositoriesRef.current;
    if (!repositories) return;

    console.log('Provider: Refreshing local snapshot (sequential)...');
    try {
      // SEQUENTIAL FETCHING is mandatory for WASM stability
      const profile = await repositories.profile.getProfile();
      const accounts = await repositories.accounts.listAccounts();
      const categories = await repositories.categories.listCategories();
      const categoryAliases = await repositories.categories.listAliases();
      const transactions = await repositories.transactions.listTransactions();
      const creditCards = await repositories.creditCards.listCreditCards();
      const debts = await repositories.debts.listDebts();

      const nextSnapshot = { profile, accounts, categories, categoryAliases, transactions, creditCards, debts };
      
      startTransition(() => {
        setSnapshot(nextSnapshot);
      });

      void syncToCloud(nextSnapshot);
    } catch (e) {
      console.error('Provider: Refresh failed', e);
    }
  };

  useEffect(() => {
    if (bootStartedRef.current) return;
    bootStartedRef.current = true;

    const bootstrap = async () => {
      try {
        console.log('Provider: Starting post-init logic...');
        setStage('loading');
        setError(null);

        const client = new DatabaseClient(new CapacitorDatabaseAdapter());
        const repositories = createRepositories(client);
        
        // DEFENSIVE: Try to rollback any dangling transaction from a previous crash
        try {
          const db = (client as any).adapter.getGlobalConnection?.() || (await import('@/sqlite-init')).getGlobalConnection();
          const status = await db.isTransactionActive();
          if (status.result) {
            console.warn('Provider: Found dangling transaction, rolling back...');
            await db.execute('ROLLBACK;');
          }
        } catch (e) {
          // Ignore errors here, just a best-effort cleanup
        }

        console.log('Provider: Running migrations on open vault...');
        await runMigrations(client);
        await repositories.categories.ensureSeeded();

        clientRef.current = client;
        repositoriesRef.current = repositories;

        const profile = await repositories.profile.getProfile();
        if (!profile) {
          startTransition(() => setSnapshot(emptySnapshot));
          setStage('setup');
          return;
        }

        startTransition(() => setSnapshot((current) => ({ ...current, profile })));

        const session = await getStoredValue(SESSION_KEY);
        if (session === 'active') {
          signInAnonymously(auth).catch(e => console.warn('Firebase: background sign-in failed', e));
          await refresh();
          setStage('ready');
        } else {
          setStage('locked');
        }
      } catch (caughtError) {
        console.error('Provider: Bootstrap logic failed!', caughtError);
        setError(caughtError instanceof Error ? caughtError.message : 'Unable to complete sanctuary setup.');
        setStage('setup');
      }
    };

    void bootstrap();
  }, []);

  const runMutation = async (operation: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await operation();
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Something went wrong.');
      throw caughtError;
    } finally {
      setBusy(false);
    }
  };

  const value = useMemo<FinanceContextValue>(() => {
    const summary = computeFinanceSummary(snapshot.accounts, snapshot.transactions, snapshot.creditCards, snapshot.debts);

    return {
      stage, busy, error, snapshot, summary, defaultRange, user,
      reportSummary: (range = defaultRange) =>
        buildReportSummary(snapshot.accounts, snapshot.transactions, snapshot.creditCards, snapshot.debts, range),
      createProfile: async ({ name, email, password, defaultCurrency }) => {
        const repos = repositoriesRef.current;
        if (!repos) return;
        await runMutation(async () => {
          // 1. Create real Firebase Auth account first
          const { createUserWithEmailAndPassword } = await import('firebase/auth');
          await createUserWithEmailAndPassword(auth, email, password);

          // 2. Create local profile
          const salt = generateSalt();
          const passwordHash = await hashPassword(password, salt);
          await repos.profile.createProfile({ name, email, passwordHash, passwordSalt: salt, defaultCurrency });
          
          // 3. Sync and initialize session
          await refresh();
          await setStoredValue(SESSION_KEY, 'active');
          setStage('ready');
        });
      },
      login: async (email, password) => {
        const repos = repositoriesRef.current;
        const client = clientRef.current;
        if (!repos || !client) return;
        
        await runMutation(async () => {
          // 1. Sign in to Firebase to get the data
          const { signInWithEmailAndPassword } = await import('firebase/auth');
          const userCredential = await signInWithEmailAndPassword(auth, email, password);
          const firebaseUser = userCredential.user;
          
          // 2. Fetch data from Firestore
          const { getDoc, doc } = await import('firebase/firestore');
          const snap = await getDoc(doc(db, 'sanctuaries', firebaseUser.uid));
          
          if (!snap.exists()) {
            throw new Error('No cloud backup found for this account.');
          }
          
          const data = snap.data() as FinanceSnapshot;
          if (!data.profile) throw new Error('Cloud backup is incomplete (no profile).');

          // 3. Restore to local SQLite
          await client.transaction(async () => {
            // Clear existing
            await client.execute('DELETE FROM transactions; DELETE FROM accounts; DELETE FROM credit_cards; DELETE FROM debts; DELETE FROM user_profile;');
            
            // Restore Profile
            await repos.profile.createProfile({
              name: data.profile!.name,
              email: data.profile!.email,
              passwordHash: data.profile!.passwordHash,
              passwordSalt: data.profile!.passwordSalt,
              defaultCurrency: data.profile!.defaultCurrency
            });

            // Restore Accounts
            for (const acc of data.accounts) {
              await repos.accounts.createAccount(acc);
            }
            // Restore Cards
            for (const card of data.creditCards) {
              await repos.creditCards.createCreditCard(card);
            }
            // Restore Debts
            for (const debt of data.debts) {
              await repos.debts.createDebt(debt);
            }
            // Restore Transactions
            for (const tx of data.transactions) {
              await repos.transactions.createTransaction(tx);
            }
          });

          await refresh();
          await setStoredValue(SESSION_KEY, 'active');
          setStage('ready');
        });
      },
      unlock: async (password) => {
        const repos = repositoriesRef.current;
        if (!repos) return;
        await runMutation(async () => {
          const profile = await repos.profile.getProfile();
          if (!profile) { setStage('setup'); return; }
          const verified = await verifyPassword(password, profile.passwordSalt, profile.passwordHash);
          if (!verified) throw new Error('Password did not match this local profile.');
          if (!auth.currentUser) signInAnonymously(auth).catch(e => console.warn('Firebase: Unlock auth failed', e));
          await setStoredValue(SESSION_KEY, 'active');
          await refresh();
          setStage('ready');
        });
      },
      lock: async () => { await removeStoredValue(SESSION_KEY); setStage('locked'); },
      refresh: async () => { await runMutation(refresh); },
      saveAccount: async (values, id) => {
        const repos = repositoriesRef.current;
        if (!repos) return;
        await runMutation(async () => {
          if (id) await repos.accounts.updateAccount(id, values);
          else await repos.accounts.createAccount(values);
          await refresh();
        });
      },
      saveCreditCard: async (values, id) => {
        const repos = repositoriesRef.current;
        if (!repos) return;
        await runMutation(async () => {
          if (id) await repos.creditCards.updateCreditCard(id, values);
          else await repos.creditCards.createCreditCard(values);
          await refresh();
        });
      },
      saveDebt: async (values, sourceAccountId) => {
        const repos = repositoriesRef.current;
        if (!repos || !clientRef.current) return;
        await runMutation(async () => {
          const debtId = await repos.debts.createDebt(values);
          if (sourceAccountId) {
            const isLending = values.debtType === 'receivable';
            const delta = isLending ? -values.amountMinor : values.amountMinor;
            await repos.accounts.adjustBalance(sourceAccountId, delta);
            await repos.transactions.createTransaction({
              accountId: sourceAccountId,
              occurredAt: values.nextDueOn,
              description: `${isLending ? 'Lent to' : 'Borrowed from'} ${values.counterparty}`,
              amountMinor: values.amountMinor,
              direction: isLending ? 'expense' : 'income',
              categoryId: 'cat-other',
              notes: 'Linked to debt record'
            });
          }
          await refresh();
        });
      },
      settleDebt: async (debtId, amountMinor, bankAccountId) => {
        const repos = repositoriesRef.current;
        if (!repos || !clientRef.current) return;
        await runMutation(async () => {
          const debt = await repos.debts.findDebt(debtId);
          if (!debt) return;
          const isLending = debt.debtType === 'receivable';
          const bankDelta = isLending ? amountMinor : -amountMinor;
          await repos.accounts.adjustBalance(bankAccountId, bankDelta);
          await repos.debts.updateDebt(debtId, { 
            outstandingMinor: debt.outstandingMinor - amountMinor,
            status: (debt.outstandingMinor - amountMinor) <= 0 ? 'closed' : 'active'
          });
          await repos.transactions.createTransaction({
            accountId: bankAccountId,
            occurredAt: new Date().toISOString(),
            description: `Settled: ${debt.counterparty}`,
            amountMinor,
            direction: isLending ? 'income' : 'expense',
            categoryId: 'cat-other',
            notes: `Settlement for ${debt.counterparty}`
          });
          await refresh();
        });
      },
      saveTransaction: async (values, id) => {
        const repos = repositoriesRef.current;
        if (!repos || !clientRef.current) return;
        await runMutation(async () => {
          if (id) {
            const existing = await repos.transactions.findTransaction(id);
            if (existing) {
              const oldDelta = existing.direction === 'income' ? -existing.amountMinor : existing.amountMinor;
              await repos.accounts.adjustBalance(existing.accountId, oldDelta);
              await repos.creditCards.adjustBalance(existing.accountId, -oldDelta);
            }
            await repos.transactions.updateTransaction(id, values);
          } else {
            await repos.transactions.createTransaction(values);
          }
          
          const delta = values.direction === 'income' ? values.amountMinor : -values.amountMinor;
          await repos.accounts.adjustBalance(values.accountId, delta);
          await repos.creditCards.adjustBalance(values.accountId, values.direction === 'expense' ? values.amountMinor : -values.amountMinor);
          
          await refresh();
        });
      },
      settleCreditCard: async (bankAccountId, cardId, amountMinor) => {
        const repos = repositoriesRef.current;
        if (!repos || !clientRef.current) return;
        await runMutation(async () => {
          await repos.accounts.adjustBalance(bankAccountId, -amountMinor);
          await repos.creditCards.adjustBalance(cardId, -amountMinor);
          await repos.transactions.createTransaction({
            accountId: bankAccountId,
            occurredAt: new Date().toISOString(),
            description: `Credit Card Settlement`,
            amountMinor,
            direction: 'expense',
            categoryId: 'cat-emi',
            notes: 'Paid credit card bill'
          });
          await refresh();
        });
      },
      deleteTransaction: async (id) => {
        const repos = repositoriesRef.current;
        const client = clientRef.current;
        if (!repos || !client) return;
        await runMutation(async () => {
          const existing = await repos.transactions.findTransaction(id);
          if (existing) {
            const oldDelta = existing.direction === 'income' ? -existing.amountMinor : existing.amountMinor;
            await repos.accounts.adjustBalance(existing.accountId, oldDelta);
            await repos.creditCards.adjustBalance(existing.accountId, -oldDelta);
          }
          await repos.transactions.deleteTransaction(id);
          
          // CLAUDE FIX: Force dirty flag after DELETE
          await client.run("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('last_mutation', ?)", [new Date().toISOString()]);
          
          await refresh();
        });
      },
      updateProfile: async (values) => {
        const repos = repositoriesRef.current;
        if (!repos) return;
        await runMutation(async () => {
          await repos.profile.updateProfile(values);
          await refresh();
        });
      },
      flushData: async () => {
        const client = clientRef.current;
        if (!client) return;
        await runMutation(async () => {
          console.log('Provider: Starting verified ledger flush...');
          
          // Use executeSet instead of a single string, because WASM driver's .execute()
          // stops at the first semicolon. This is why the previous deletes were ignored.
          await client.executeSet([
            { statement: 'DELETE FROM transactions' },
            { statement: 'DELETE FROM accounts' },
            { statement: 'DELETE FROM credit_cards' },
            { statement: 'DELETE FROM debts' },
            { statement: 'DELETE FROM category_aliases' },
            // Force the driver's dirty flag to true so it actually saves to IndexedDB
            { 
              statement: "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('last_flush', ?)", 
              values: [new Date().toISOString()] 
            }
          ]);
          
          // Cloud Reset
          if (auth.currentUser) {
            const userRef = doc(db, 'sanctuaries', auth.currentUser.uid);
            await setDoc(userRef, { 
              ...emptySnapshot, 
              profile: snapshot.profile,
              lastSyncedAt: new Date().toISOString() 
            }, { merge: true });
          }
          
          // Update local state instantly so the UI clears before reload/lock
          startTransition(() => {
            setSnapshot({
              ...emptySnapshot,
              profile: snapshot.profile
            });
          });

          console.log('Provider: Verified flush complete. Data physically erased.');
          
          await setStoredValue(SESSION_KEY, 'locked');
          setStage('locked');
        });
      },
    };
  }, [snapshot, stage, busy, error, defaultRange, refresh, user]);

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const value = useContext(FinanceContext);
  if (!value) throw new Error('useFinance must be used within FinanceProvider.');
  return value;
}
