import { addMonths, endOfMonth, format, parseISO, startOfMonth, subMonths } from 'date-fns';

import type { Account, CreditCard, DateRange, DebtPlan, FinanceSummary, ReportPoint, ReportSummary, Transaction } from '@/domain/models';

export function computeFinanceSummary(accounts: Account[], transactions: Transaction[], creditCards: CreditCard[], debts: DebtPlan[]): FinanceSummary {
  const assetsMinor = accounts.filter((account) => account.status === 'active').reduce((sum, account) => sum + account.balanceMinor, 0);
  const creditMinor = creditCards.filter((card) => card.status === 'active').reduce((sum, card) => sum + card.balanceMinor, 0);
  const debtMinor = debts.filter((debt) => debt.status !== 'closed' && debt.debtType === 'payable').reduce((sum, debt) => sum + debt.outstandingMinor, 0);
  
  // Totals for the SPECIFIC transactions provided (usually already filtered by range)
  const incomeMinor = transactions.filter((transaction) => transaction.direction === 'income').reduce((sum, transaction) => sum + transaction.amountMinor, 0);
  const expenseMinor = transactions.filter((transaction) => transaction.direction === 'expense').reduce((sum, transaction) => sum + transaction.amountMinor, 0);

  return {
    assetsMinor,
    creditMinor,
    debtMinor,
    netWorthMinor: assetsMinor - creditMinor - debtMinor,
    incomeMinor,
    expenseMinor,
  };
}

export function buildReportSummary(
  accounts: Account[],
  transactions: Transaction[],
  creditCards: CreditCard[],
  debts: DebtPlan[],
  range: DateRange,
): ReportSummary {
  const rangeTransactions = filterTransactionsByRange(transactions, range);
  const totals = computeFinanceSummary(accounts, rangeTransactions, creditCards, debts);

  return {
    spendingByCategory: buildSpendingByCategory(rangeTransactions),
    incomeVsExpense: buildIncomeExpenseTrend(rangeTransactions, range),
    balance: buildBalanceSeries(accounts, transactions, range), // Focus on liquid balance trajectory
    totals,
  };
}

export function defaultReportRange(months = 6): DateRange {
  const to = new Date();
  const from = startOfMonth(subMonths(to, months - 1));
  return {
    from: from.toISOString(),
    to: endOfMonth(to).toISOString(),
  };
}

function filterTransactionsByRange(transactions: Transaction[], range: DateRange) {
  const from = parseISO(range.from).getTime();
  const to = parseISO(range.to).getTime();

  return transactions.filter((transaction) => {
    const stamp = parseISO(transaction.occurredAt).getTime();
    return stamp >= from && stamp <= to;
  });
}

function buildSpendingByCategory(transactions: Transaction[]): ReportPoint[] {
  const aggregate = new Map<string, number>();

  for (const transaction of transactions) {
    if (transaction.direction !== 'expense') {
      continue;
    }
    const label = transaction.categoryName || 'Other';
    aggregate.set(label, (aggregate.get(label) ?? 0) + transaction.amountMinor);
  }

  return [...aggregate.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((left, right) => right.value - left.value);
}

function buildIncomeExpenseTrend(transactions: Transaction[], range: DateRange): ReportPoint[] {
  const buckets = enumerateMonths(range);
  return buckets.map((bucket) => {
    const income = transactions
      .filter((transaction) => transaction.direction === 'income' && transaction.occurredAt.startsWith(bucket.key))
      .reduce((sum, transaction) => sum + transaction.amountMinor, 0);

    const expense = transactions
      .filter((transaction) => transaction.direction === 'expense' && transaction.occurredAt.startsWith(bucket.key))
      .reduce((sum, transaction) => sum + transaction.amountMinor, 0);

    return {
      label: bucket.label,
      value: income - expense,
      income,
      expense,
    };
  });
}

function buildBalanceSeries(
  accounts: Account[],
  transactions: Transaction[],
  range: DateRange,
): ReportPoint[] {
  // 1. Get current assets across liquid accounts only (Bank/Cash/Wallet)
  const activeAccounts = accounts.filter((account) => account.status === 'active');
  const accountIds = new Set(activeAccounts.map(a => a.id));
  const currentAssets = activeAccounts.reduce((sum, account) => sum + account.balanceMinor, 0);
  
  const buckets = enumerateMonths(range);

  return buckets.map((bucket) => {
    const bucketEnd = bucket.end.getTime();
    
    // 2. Calculate delta by reversing only transactions that affected these specific accounts
    const deltaAfterBucket = transactions.reduce((sum, transaction) => {
      // If transaction happened before or during this month, don't reverse it
      if (parseISO(transaction.occurredAt).getTime() <= bucketEnd) {
        return sum;
      }
      
      // IMPORTANT: Only reverse if the transaction belonged to one of the bank accounts
      // Credit card transactions should NOT be reversed from liquid assets
      if (!accountIds.has(transaction.accountId)) {
        return sum;
      }

      // Reverse effect: Subtract income, Add back expenses
      return sum + (transaction.direction === 'income' ? transaction.amountMinor : -transaction.amountMinor);
    }, 0);

    const balanceAtBucket = currentAssets - deltaAfterBucket;

    return {
      label: bucket.label,
      value: balanceAtBucket,
    };
  });
}

function enumerateMonths(range: DateRange) {
  const buckets: Array<{ key: string; label: string; end: Date }> = [];
  let cursor = startOfMonth(parseISO(range.from));
  const end = parseISO(range.to).getTime();

  // Safety limit to prevent infinite loops (10 years max)
  let iterations = 0;
  while (cursor.getTime() <= end && iterations < 120) {
    buckets.push({
      key: format(cursor, 'yyyy-MM'),
      label: format(cursor, 'MMM'),
      end: endOfMonth(cursor),
    });
    cursor = addMonths(cursor, 1);
    iterations++;
  }

  return buckets;
}
