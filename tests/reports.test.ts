import { describe, expect, it } from 'vitest';

import { buildReportSummary } from '@/domain/services/reports';
import type { Account, CreditCard, DebtPlan, Transaction } from '@/domain/models';

describe('report summary', () => {
  it('builds spending, trend, and net worth data', () => {
    const now = new Date('2026-04-12T12:00:00.000Z');
    const account: Account = {
      id: 'acc-1',
      name: 'Primary',
      type: 'bank',
      institution: 'Axis',
      balanceMinor: 300_000,
      status: 'active',
      notes: '',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    const card: CreditCard = {
      id: 'card-1',
      issuer: 'HDFC',
      nickname: 'Regalia',
      lastFour: '1842',
      limitMinor: 500_000,
      balanceMinor: 50_000,
      apr: 30,
      minimumDueMinor: 5_000,
      dueDay: 7,
      status: 'active',
      notes: '',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    const debt: DebtPlan = {
      id: 'debt-1',
      counterparty: 'Vendor',
      debtType: 'payable',
      paymentFrequency: 'monthly',
      amountMinor: 80_000,
      outstandingMinor: 60_000,
      nextDueOn: now.toISOString(),
      status: 'active',
      notes: '',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    const transactions: Transaction[] = [
      {
        id: 'tx-1',
        accountId: 'acc-1',
        accountName: 'Primary',
        occurredAt: '2026-04-11T10:00:00.000Z',
        description: 'Salary',
        amountMinor: 100_000,
        direction: 'income',
        categoryId: 'cat-salary',
        categoryName: 'Salary',
        categoryColor: '#16a34a',
        notes: '',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'tx-2',
        accountId: 'acc-1',
        accountName: 'Primary',
        occurredAt: '2026-04-10T10:00:00.000Z',
        description: 'Groceries',
        amountMinor: 20_000,
        direction: 'expense',
        categoryId: 'cat-food',
        categoryName: 'Food',
        categoryColor: '#f97316',
        notes: '',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ];

    const summary = buildReportSummary([account], transactions, [card], [debt], {
      from: '2026-01-01T00:00:00.000Z',
      to: '2026-04-30T23:59:59.999Z',
    });

    expect(summary.spendingByCategory[0].label).toBe('Food');
    expect(summary.incomeVsExpense.length).toBeGreaterThanOrEqual(4);
    expect(summary.totals.netWorthMinor).toBe(190_000);
  });
});
