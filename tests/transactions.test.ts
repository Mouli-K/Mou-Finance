import { afterEach, describe, expect, it } from 'vitest';

import { createTestDatabase } from '@/tests/test-db';

const disposables: Array<() => Promise<void>> = [];

afterEach(async () => {
  while (disposables.length > 0) {
    const dispose = disposables.pop();
    if (dispose) {
      await dispose();
    }
  }
});

describe('transaction repository', () => {
  it('updates account balances on create, update, and delete', async () => {
    const db = await createTestDatabase();
    disposables.push(db.close);

    await db.repositories.accounts.createAccount({
      name: 'Primary',
      type: 'bank',
      institution: 'Axis Bank',
      balanceMinor: 100_000,
      status: 'active',
      notes: '',
    });

    const account = (await db.repositories.accounts.listAccounts())[0];
    const expenseCategory = (await db.repositories.categories.listCategories()).find((category) => category.kind === 'expense');
    const incomeCategory = (await db.repositories.categories.listCategories()).find((category) => category.kind === 'income');

    await db.repositories.transactions.createTransaction({
      accountId: account.id,
      occurredAt: new Date().toISOString(),
      description: 'Groceries',
      amountMinor: 5_000,
      direction: 'expense',
      categoryId: expenseCategory!.id,
      notes: '',
    });

    let refreshedAccount = (await db.repositories.accounts.listAccounts())[0];
    expect(refreshedAccount.balanceMinor).toBe(95_000);

    const transaction = (await db.repositories.transactions.listTransactions())[0];
    await db.repositories.transactions.updateTransaction(transaction.id, {
      accountId: account.id,
      occurredAt: transaction.occurredAt,
      description: 'Salary credit',
      amountMinor: 25_000,
      direction: 'income',
      categoryId: incomeCategory!.id,
      notes: '',
    });

    refreshedAccount = (await db.repositories.accounts.listAccounts())[0];
    expect(refreshedAccount.balanceMinor).toBe(125_000);

    const updatedTransaction = (await db.repositories.transactions.listTransactions())[0];
    await db.repositories.transactions.deleteTransaction(updatedTransaction.id);

    refreshedAccount = (await db.repositories.accounts.listAccounts())[0];
    expect(refreshedAccount.balanceMinor).toBe(100_000);
  });
});
