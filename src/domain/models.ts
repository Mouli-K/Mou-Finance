export type CurrencyCode = 'INR';

export type AccountType = 'bank' | 'cash' | 'wallet' | 'savings' | 'investment';
export type EntityStatus = 'active' | 'archived';
export type TransactionDirection = 'expense' | 'income';
export type CategoryKind = TransactionDirection;
export type DebtType = 'payable' | 'receivable';
export type DebtStatus = 'active' | 'paused' | 'closed';
export type PaymentFrequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly';

export interface UserProfile {
  id: 'primary';
  name: string;
  email: string;
  avatarUrl?: string;
  passwordHash: string;
  passwordSalt: string;
  defaultCurrency: CurrencyCode;
  createdAt: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  institution: string;
  balanceMinor: number;
  status: EntityStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryAlias {
  id: string;
  categoryId: string;
  alias: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  accountName: string;
  occurredAt: string;
  description: string;
  amountMinor: number;
  direction: TransactionDirection;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreditCard {
  id: string;
  issuer: string;
  nickname: string;
  lastFour: string;
  limitMinor: number;
  balanceMinor: number;
  apr: number;
  minimumDueMinor: number;
  dueDay: number;
  status: EntityStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DebtPlan {
  id: string;
  counterparty: string;
  debtType: DebtType;
  paymentFrequency: PaymentFrequency;
  amountMinor: number;
  outstandingMinor: number;
  nextDueOn: string;
  status: DebtStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionFilter {
  search?: string;
  accountId?: string;
  categoryId?: string;
  from?: string;
  to?: string;
}

export interface DateRange {
  from: string;
  to: string;
}

export interface ReportPoint {
  label: string;
  value: number;
  income?: number;
  expense?: number;
  netWorth?: number;
}

export interface ReportSummary {
  spendingByCategory: ReportPoint[];
  incomeVsExpense: ReportPoint[];
  balance: ReportPoint[];
  totals: {
    assetsMinor: number;
    creditMinor: number;
    debtMinor: number;
    netWorthMinor: number;
    incomeMinor: number;
    expenseMinor: number;
  };
}

export interface FinanceSnapshot {
  profile: UserProfile | null;
  accounts: Account[];
  categories: Category[];
  categoryAliases: CategoryAlias[];
  transactions: Transaction[];
  creditCards: CreditCard[];
  debts: DebtPlan[];
}

export interface PhaseScenarioResult {
  name: string;
  status: 'passed' | 'failed';
  durationMs: number;
  thresholdMs?: number;
  error?: string;
  details?: Record<string, unknown>;
}

export interface PhaseTestReport {
  phase: 'phase-1' | 'phase-2' | 'phase-3';
  generatedAt: string;
  environment: {
    runtime: string;
    platform: string;
    mode: string;
  };
  dataset: {
    accounts: number;
    transactions: number;
    creditCards: number;
    debts: number;
    categories: number;
  };
  thresholds: Record<string, number>;
  metrics: Record<string, number>;
  scenarios: PhaseScenarioResult[];
  errorRate: number;
  issues: Array<{
    area: string;
    message: string;
    thresholdMs?: number;
    actualMs?: number;
  }>;
  passed: boolean;
}

export interface FinanceSummary {
  assetsMinor: number;
  creditMinor: number;
  debtMinor: number;
  netWorthMinor: number;
  incomeMinor: number;
  expenseMinor: number;
}
