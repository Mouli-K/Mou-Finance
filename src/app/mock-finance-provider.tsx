import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';
import {
  demoAccounts,
  demoCreditCards,
  demoDebts,
  demoTransactions,
  doodleAvatars,
  seededCategories,
  seededCategoryAliases,
} from '@/domain/constants';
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
import { buildReportSummary, computeFinanceSummary, defaultReportRange } from '@/domain/services/reports';

type BootstrapStage = 'loading' | 'setup' | 'locked' | 'ready';

interface FinanceContextValue {
  stage: BootstrapStage;
  busy: boolean;
  error: string | null;
  snapshot: FinanceSnapshot;
  summary: ReturnType<typeof computeFinanceSummary>;
  defaultRange: DateRange;
  reportSummary: (range?: DateRange) => ReportSummary;
  createProfile: (values: { name: string; email: string; password: string; defaultCurrency: 'INR' }) => Promise<void>;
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
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const initialAccounts = demoAccounts();
const initialCreditCards = demoCreditCards();
const initialDebts = demoDebts();
const rawTransactions = demoTransactions(initialAccounts);

const initialTransactions: Transaction[] = rawTransactions.map((t) => {
  const account = initialAccounts.find((a) => a.id === t.accountId);
  const category = seededCategories.find((c) => c.id === t.categoryId);
  return {
    ...t,
    accountName: account?.name ?? 'Unknown',
    categoryName: category?.name ?? 'Other',
    categoryColor: category?.color ?? '#cccccc',
  } as Transaction;
});

const initialSnapshot: FinanceSnapshot = {
  profile: {
    id: 'primary',
    name: 'Mouli',
    email: 'mouli@example.com',
    avatarUrl: doodleAvatars[0],
    passwordHash: '',
    passwordSalt: '',
    defaultCurrency: 'INR',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  accounts: initialAccounts,
  categories: seededCategories,
  categoryAliases: seededCategoryAliases,
  transactions: initialTransactions,
  creditCards: initialCreditCards,
  debts: initialDebts,
};

export function MockFinanceProvider({ children }: PropsWithChildren) {
  const [snapshot, setSnapshot] = useState<FinanceSnapshot>(initialSnapshot);
  const defaultRange = useMemo(() => defaultReportRange(), []);

  const value = useMemo<FinanceContextValue>(() => {
    const summary = computeFinanceSummary(snapshot.accounts, snapshot.transactions, snapshot.creditCards, snapshot.debts);

    return {
      stage: 'ready',
      busy: false,
      error: null,
      snapshot,
      summary,
      defaultRange,
      reportSummary: (range = defaultRange) =>
        buildReportSummary(snapshot.accounts, snapshot.transactions, snapshot.creditCards, snapshot.debts, range),
      createProfile: async () => {},
      unlock: async () => {},
      lock: async () => {},
      refresh: async () => {},
      saveAccount: async (values, id) => {
        const now = new Date().toISOString();
        if (id) {
          setSnapshot((current) => ({
            ...current,
            accounts: current.accounts.map((a) => (a.id === id ? { ...a, ...values, updatedAt: now } : a)),
          }));
        } else {
          const newAccount: Account = {
            ...values,
            id: crypto.randomUUID(),
            createdAt: now,
            updatedAt: now,
          };
          setSnapshot((current) => ({
            ...current,
            accounts: [...current.accounts, newAccount],
          }));
        }
      },
      saveCreditCard: async (values, id) => {
        const now = new Date().toISOString();
        if (id) {
          setSnapshot((current) => ({
            ...current,
            creditCards: current.creditCards.map((c) => (c.id === id ? { ...c, ...values, updatedAt: now } : c)),
          }));
        } else {
          const newCard: CreditCard = {
            ...values,
            id: crypto.randomUUID(),
            createdAt: now,
            updatedAt: now,
          };
          setSnapshot((current) => ({
            ...current,
            creditCards: [...current.creditCards, newCard],
          }));
        }
      },
      saveDebt: async (values, sourceAccountId) => {
        const now = new Date().toISOString();
        const debtId = crypto.randomUUID();
        const newDebt: DebtPlan = {
          ...values,
          id: debtId,
          createdAt: now,
          updatedAt: now,
        };

        setSnapshot((current) => {
          let nextAccounts = [...current.accounts];
          let nextTransactions = [...current.transactions];

          if (sourceAccountId) {
            const account = current.accounts.find(a => a.id === sourceAccountId);
            if (account) {
              const isLending = values.debtType === 'receivable';
              const delta = isLending ? -values.amountMinor : values.amountMinor;
              nextAccounts = nextAccounts.map(a => a.id === sourceAccountId ? { ...a, balanceMinor: a.balanceMinor + delta } : a);
              const linkingTransaction: Transaction = {
                id: crypto.randomUUID(),
                accountId: sourceAccountId,
                accountName: account.name,
                occurredAt: values.nextDueOn,
                description: `${isLending ? 'Lent to' : 'Borrowed from'} ${values.counterparty}`,
                amountMinor: values.amountMinor,
                direction: isLending ? 'expense' : 'income',
                categoryId: 'cat-other',
                categoryName: 'Debt/Loan',
                categoryColor: '#475569',
                notes: `Linked to debt record`,
                createdAt: now,
                updatedAt: now,
              };
              nextTransactions = [linkingTransaction, ...nextTransactions];
            }
          }

          return {
            ...current,
            debts: [...current.debts, newDebt],
            accounts: nextAccounts,
            transactions: nextTransactions
          };
        });
      },
      settleDebt: async (debtId, amountMinor, bankAccountId) => {
        const now = new Date().toISOString();
        setSnapshot(current => {
          const debt = current.debts.find(d => d.id === debtId);
          const account = current.accounts.find(a => a.id === bankAccountId);
          if (!debt || !account) return current;
          const isLending = debt.debtType === 'receivable';
          const bankDelta = isLending ? amountMinor : -amountMinor;
          const settlementTransaction: Transaction = {
            id: crypto.randomUUID(),
            accountId: bankAccountId,
            accountName: account.name,
            occurredAt: now,
            description: `Settled: ${debt.counterparty}`,
            amountMinor,
            direction: isLending ? 'income' : 'expense',
            categoryId: 'cat-other',
            categoryName: 'Debt Settle',
            categoryColor: '#475569',
            notes: `Settlement for ${debt.counterparty}`,
            createdAt: now,
            updatedAt: now,
          };
          const nextOutstanding = debt.outstandingMinor - amountMinor;
          return {
            ...current,
            accounts: current.accounts.map(a => a.id === bankAccountId ? { ...a, balanceMinor: a.balanceMinor + bankDelta } : a),
            debts: current.debts.map(d => d.id === debtId ? { 
              ...d, 
              outstandingMinor: nextOutstanding, 
              status: nextOutstanding <= 0 ? 'closed' : 'active',
              updatedAt: now 
            } : d),
            transactions: [settlementTransaction, ...current.transactions]
          };
        });
      },
      saveTransaction: async (values, id) => {
        const now = new Date().toISOString();
        const account = snapshot.accounts.find((a) => a.id === values.accountId);
        const card = snapshot.creditCards.find((c) => c.id === values.accountId);
        const category = snapshot.categories.find((c) => c.id === values.categoryId);
        const name = account?.name ?? card?.nickname ?? 'Unknown';
        const decorated = {
          ...values,
          accountName: name,
          categoryName: category?.name ?? 'Other',
          categoryColor: category?.color ?? '#cccccc',
        };
        setSnapshot((current) => {
          let nextAccounts = [...current.accounts];
          let nextCards = [...current.creditCards];
          const amount = values.amountMinor;
          if (!id) {
            if (account) {
              const delta = values.direction === 'income' ? amount : -amount;
              nextAccounts = nextAccounts.map(a => a.id === account.id ? { ...a, balanceMinor: a.balanceMinor + delta } : a);
            } else if (card) {
              const delta = values.direction === 'expense' ? amount : -amount;
              nextCards = nextCards.map(c => c.id === card.id ? { ...c, balanceMinor: c.balanceMinor + delta } : c);
            }
          }
          if (id) {
            return {
              ...current,
              transactions: current.transactions.map((t) => (t.id === id ? { ...t, ...decorated, updatedAt: now } : t)),
              accounts: nextAccounts,
              creditCards: nextCards
            };
          } else {
            const newTransaction: Transaction = {
              ...decorated,
              id: crypto.randomUUID(),
              createdAt: now,
              updatedAt: now,
            } as Transaction;
            return {
              ...current,
              transactions: [newTransaction, ...current.transactions],
              accounts: nextAccounts,
              creditCards: nextCards
            };
          }
        });
      },
      settleCreditCard: async (bankAccountId, cardId, amountMinor) => {
        const now = new Date().toISOString();
        const account = snapshot.accounts.find(a => a.id === bankAccountId);
        const card = snapshot.creditCards.find(c => c.id === cardId);
        if (!account || !card) return;
        const settlementTransaction: Transaction = {
          id: crypto.randomUUID(),
          accountId: bankAccountId,
          accountName: account.name,
          occurredAt: now,
          description: `Settled ${card.nickname} bill`,
          amountMinor,
          direction: 'expense',
          categoryId: 'cat-emi',
          categoryName: 'EMI',
          categoryColor: '#6b7280',
          notes: `Paid from ${account.name}`,
          createdAt: now,
          updatedAt: now,
        };
        setSnapshot(current => ({
          ...current,
          accounts: current.accounts.map(a => a.id === bankAccountId ? { ...a, balanceMinor: a.balanceMinor - amountMinor } : a),
          creditCards: current.creditCards.map(c => c.id === cardId ? { ...c, balanceMinor: c.balanceMinor - amountMinor } : c),
          transactions: [settlementTransaction, ...current.transactions]
        }));
      },
      deleteTransaction: async (id) => {
        setSnapshot((current) => ({
          ...current,
          transactions: current.transactions.filter((t) => t.id !== id),
        }));
      },
      updateProfile: async (values) => {
        setSnapshot((current) => ({
          ...current,
          profile: current.profile ? { ...current.profile, ...values, updatedAt: new Date().toISOString() } : null,
        }));
      },
    };
  }, [defaultRange, snapshot]);

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const value = useContext(FinanceContext);
  if (!value) {
    throw new Error('useFinance must be used within FinanceProvider.');
  }
  return value;
}
