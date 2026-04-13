import type { Account, AccountType, Category, CategoryAlias, CreditCard, DebtPlan, Transaction } from '@/domain/models';

const now = new Date().toISOString();

export const APP_NAME = 'Mou-Finance';
export const APP_DB_NAME = 'mou_finance';
export const APP_DB_VERSION = 1;
export const SESSION_KEY = 'mou-finance-session';

export const doodleAvatars = [
  '/assets/avatars/felix.svg',
  '/assets/avatars/aneka.svg',
  '/assets/avatars/buddy.svg',
  '/assets/avatars/cookie.svg',
];

export const accountTypeLabels: Record<AccountType, string> = {
  bank: 'Bank Account',
  cash: 'Cash',
  wallet: 'Wallet',
  savings: 'Savings',
  investment: 'Investment',
};

export const seededCategories: Category[] = [
  { id: 'cat-food', name: 'Food', kind: 'expense', color: '#f97316', icon: 'utensils-crossed', createdAt: now, updatedAt: now },
  { id: 'cat-travel', name: 'Travel', kind: 'expense', color: '#0284c7', icon: 'plane', createdAt: now, updatedAt: now },
  { id: 'cat-utilities', name: 'Utilities', kind: 'expense', color: '#7c3aed', icon: 'zap', createdAt: now, updatedAt: now },
  { id: 'cat-housing', name: 'Housing', kind: 'expense', color: '#0f766e', icon: 'house', createdAt: now, updatedAt: now },
  { id: 'cat-health', name: 'Health', kind: 'expense', color: '#dc2626', icon: 'heart-pulse', createdAt: now, updatedAt: now },
  { id: 'cat-entertainment', name: 'Entertainment', kind: 'expense', color: '#db2777', icon: 'film', createdAt: now, updatedAt: now },
  { id: 'cat-shopping', name: 'Shopping', kind: 'expense', color: '#4f46e5', icon: 'shopping-bag', createdAt: now, updatedAt: now },
  { id: 'cat-emi', name: 'EMI', kind: 'expense', color: '#6b7280', icon: 'landmark', createdAt: now, updatedAt: now },
  { id: 'cat-salary', name: 'Salary', kind: 'income', color: '#16a34a', icon: 'briefcase-business', createdAt: now, updatedAt: now },
  { id: 'cat-freelance', name: 'Freelance', kind: 'income', color: '#65a30d', icon: 'sparkles', createdAt: now, updatedAt: now },
  { id: 'cat-interest', name: 'Interest', kind: 'income', color: '#ca8a04', icon: 'badge-indian-rupee', createdAt: now, updatedAt: now },
  { id: 'cat-other', name: 'Other', kind: 'expense', color: '#475569', icon: 'shapes', createdAt: now, updatedAt: now },
];

export const seededCategoryAliases: CategoryAlias[] = [
  { id: 'alias-zomato', categoryId: 'cat-food', alias: 'zomato', createdAt: now },
  { id: 'alias-swiggy', categoryId: 'cat-food', alias: 'swiggy', createdAt: now },
  { id: 'alias-uber', categoryId: 'cat-travel', alias: 'uber', createdAt: now },
  { id: 'alias-ola', categoryId: 'cat-travel', alias: 'ola', createdAt: now },
  { id: 'alias-cred', categoryId: 'cat-emi', alias: 'cred', createdAt: now },
  { id: 'alias-amazon', categoryId: 'cat-shopping', alias: 'amazon', createdAt: now },
  { id: 'alias-netflix', categoryId: 'cat-entertainment', alias: 'netflix', createdAt: now },
  { id: 'alias-salary', categoryId: 'cat-salary', alias: 'salary', createdAt: now },
];

export const demoAccounts = (): Account[] => {
  const createdAt = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      name: 'Axis Salary',
      type: 'bank',
      institution: 'Axis Bank',
      balanceMinor: 1524500,
      status: 'active',
      notes: 'Primary income account',
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: crypto.randomUUID(),
      name: 'Rainy Day Savings',
      type: 'savings',
      institution: 'HDFC Bank',
      balanceMinor: 842200,
      status: 'active',
      notes: 'Emergency reserve',
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: crypto.randomUUID(),
      name: 'Daily Wallet',
      type: 'wallet',
      institution: 'UPI Wallet',
      balanceMinor: 12640,
      status: 'active',
      notes: 'Daily micro-spend buffer',
      createdAt,
      updatedAt: createdAt,
    },
  ];
};

export const demoCreditCards = (): CreditCard[] => {
  const createdAt = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      issuer: 'HDFC Bank',
      nickname: 'Regalia Gold',
      lastFour: '1842',
      limitMinor: 4200000,
      balanceMinor: 514200,
      apr: 33.5,
      minimumDueMinor: 28500,
      dueDay: 7,
      status: 'active',
      notes: 'Travel and lounge spends',
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: crypto.randomUUID(),
      issuer: 'ICICI Bank',
      nickname: 'Amazon Pay',
      lastFour: '9021',
      limitMinor: 1800000,
      balanceMinor: 162400,
      apr: 39.2,
      minimumDueMinor: 12400,
      dueDay: 19,
      status: 'active',
      notes: 'Online purchases',
      createdAt,
      updatedAt: createdAt,
    },
  ];
};

export const demoDebts = (): DebtPlan[] => {
  const createdAt = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      counterparty: 'Marcus Chen',
      debtType: 'receivable',
      paymentFrequency: 'monthly',
      amountMinor: 420000,
      outstandingMinor: 420000,
      nextDueOn: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'active',
      notes: 'Consulting advance recovery',
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: crypto.randomUUID(),
      counterparty: 'Home Office EMI',
      debtType: 'payable',
      paymentFrequency: 'monthly',
      amountMinor: 265000,
      outstandingMinor: 192000,
      nextDueOn: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'active',
      notes: 'Workspace fit-out balance',
      createdAt,
      updatedAt: createdAt,
    },
  ];
};

export const demoTransactions = (accounts: Account[]): Array<Omit<Transaction, 'accountName' | 'categoryName' | 'categoryColor'>> => {
  const salaryAccount = accounts[0];
  const walletAccount = accounts[2] ?? accounts[0];
  const createdAt = new Date().toISOString();
  
  const txs: Array<Omit<Transaction, 'accountName' | 'categoryName' | 'categoryColor'>> = [];

  // Generate 6 months of data
  for (let i = 0; i < 6; i++) {
    const monthStart = new Date();
    monthStart.setMonth(monthStart.getMonth() - i);
    
    // Salary
    txs.push({
      id: crypto.randomUUID(),
      accountId: salaryAccount.id,
      occurredAt: new Date(monthStart.getFullYear(), monthStart.getMonth(), 1, 10, 0).toISOString(),
      description: 'Monthly Salary',
      amountMinor: 1200000,
      direction: 'income',
      categoryId: 'cat-salary',
      notes: 'Auto-credited',
      createdAt,
      updatedAt: createdAt,
    });

    // Rent
    txs.push({
      id: crypto.randomUUID(),
      accountId: salaryAccount.id,
      occurredAt: new Date(monthStart.getFullYear(), monthStart.getMonth(), 5, 10, 0).toISOString(),
      description: 'Monthly Rent',
      amountMinor: 280000,
      direction: 'expense',
      categoryId: 'cat-housing',
      notes: 'Apartment rent',
      createdAt,
      updatedAt: createdAt,
    });

    // Utilities
    txs.push({
      id: crypto.randomUUID(),
      accountId: salaryAccount.id,
      occurredAt: new Date(monthStart.getFullYear(), monthStart.getMonth(), 10, 10, 0).toISOString(),
      description: 'Utility Bills',
      amountMinor: 4500 + Math.random() * 2000,
      direction: 'expense',
      categoryId: 'cat-utilities',
      notes: '',
      createdAt,
      updatedAt: createdAt,
    });

    // Food/Swiggy (multiple)
    for (let j = 0; j < 4; j++) {
      txs.push({
        id: crypto.randomUUID(),
        accountId: walletAccount.id,
        occurredAt: new Date(monthStart.getFullYear(), monthStart.getMonth(), 7 + (j * 5), 20, 0).toISOString(),
        description: 'Swiggy/Zomato Dinner',
        amountMinor: 800 + Math.random() * 1500,
        direction: 'expense',
        categoryId: 'cat-food',
        notes: '',
        createdAt,
        updatedAt: createdAt,
      });
    }

    // Shopping
    txs.push({
      id: crypto.randomUUID(),
      accountId: salaryAccount.id,
      occurredAt: new Date(monthStart.getFullYear(), monthStart.getMonth(), 15, 15, 0).toISOString(),
      description: 'Amazon Shopping',
      amountMinor: 2000 + Math.random() * 10000,
      direction: 'expense',
      categoryId: 'cat-shopping',
      notes: '',
      createdAt,
      updatedAt: createdAt,
    });
  }

  return txs;
};

function subDaysIso(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}
