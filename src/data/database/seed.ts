import { demoAccounts, demoCreditCards, demoDebts, demoTransactions } from '@/domain/constants';
import type { FinanceRepositories } from '@/data/repositories';

export async function seedDemoData(repositories: FinanceRepositories) {
  const existingAccounts = await repositories.accounts.listAccounts();
  if (existingAccounts.length > 0) {
    return;
  }

  const accounts = demoAccounts();
  for (const account of accounts) {
    await repositories.accounts.createAccount({
      name: account.name,
      type: account.type,
      institution: account.institution,
      balanceMinor: account.balanceMinor,
      status: account.status,
      notes: account.notes,
    });
  }

  const refreshedAccounts = await repositories.accounts.listAccounts();

  for (const card of demoCreditCards()) {
    await repositories.creditCards.createCreditCard({
      issuer: card.issuer,
      nickname: card.nickname,
      lastFour: card.lastFour,
      limitMinor: card.limitMinor,
      balanceMinor: card.balanceMinor,
      apr: card.apr,
      minimumDueMinor: card.minimumDueMinor,
      dueDay: card.dueDay,
      status: card.status,
      notes: card.notes,
    });
  }

  for (const debt of demoDebts()) {
    await repositories.debts.createDebt({
      counterparty: debt.counterparty,
      debtType: debt.debtType,
      paymentFrequency: debt.paymentFrequency,
      amountMinor: debt.amountMinor,
      outstandingMinor: debt.outstandingMinor,
      nextDueOn: debt.nextDueOn,
      status: debt.status,
      notes: debt.notes,
    });
  }

  const seeded = demoTransactions(refreshedAccounts);
  for (const transaction of seeded) {
    await repositories.transactions.createTransaction({
      accountId: transaction.accountId,
      occurredAt: transaction.occurredAt,
      description: transaction.description,
      amountMinor: transaction.amountMinor,
      direction: transaction.direction,
      categoryId: transaction.categoryId,
      notes: transaction.notes,
    });
  }
}
