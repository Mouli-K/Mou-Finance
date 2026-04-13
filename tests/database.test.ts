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

describe('database migrations', () => {
  it('creates the expected tables and indexes', async () => {
    const db = await createTestDatabase();
    disposables.push(db.close);

    const tables = await db.client.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type IN ('table','index') AND name LIKE 'idx_%' OR name IN ('accounts', 'transactions', 'credit_cards', 'debts', 'transaction_search')",
    );

    const names = tables.map((entry) => entry.name);
    expect(names).toContain('accounts');
    expect(names).toContain('transactions');
    expect(names).toContain('credit_cards');
    expect(names).toContain('debts');
    expect(names).toContain('transaction_search');
    expect(names).toContain('idx_transactions_account_date');
    expect(names).toContain('idx_credit_cards_status_due_day');
    expect(names).toContain('idx_debts_next_due_status');
  });
});
