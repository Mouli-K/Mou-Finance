import { DatabaseClient } from '@/data/database/client';
import type { Transaction, TransactionFilter } from '@/domain/models';
import { optionalString, requiredNumber, requiredString } from '@/data/repositories/helpers';

export interface SaveTransactionInput {
  accountId: string;
  occurredAt: string;
  description: string;
  amountMinor: number;
  direction: Transaction['direction'];
  categoryId: string;
  notes: string;
}

export class TransactionsRepository {
  constructor(private readonly client: DatabaseClient) {}

  async listTransactions(filter: TransactionFilter = {}) {
    const clauses: string[] = [];
    const values: Array<string | number> = [];

    if (filter.accountId) {
      clauses.push('t.account_id = ?');
      values.push(filter.accountId);
    }
    if (filter.categoryId) {
      clauses.push('t.category_id = ?');
      values.push(filter.categoryId);
    }
    if (filter.from) {
      clauses.push('t.occurred_at >= ?');
      values.push(filter.from);
    }
    if (filter.to) {
      clauses.push('t.occurred_at <= ?');
      values.push(filter.to);
    }
    if (filter.search) {
      // Use standard LIKE since we removed FTS5 for web compatibility
      clauses.push('(t.description LIKE ? OR c.name LIKE ?)');
      values.push(`%${filter.search}%`, `%${filter.search}%`);
    }

    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    
    const rows = await this.client.query(
      `
      SELECT
        t.*,
        COALESCE(a.name, cc.nickname) AS account_name,
        c.name AS category_name,
        c.color AS category_color
      FROM transactions t
      LEFT JOIN accounts a ON a.id = t.account_id
      LEFT JOIN credit_cards cc ON cc.id = t.account_id
      INNER JOIN categories c ON c.id = t.category_id
      ${whereClause}
      ORDER BY t.occurred_at DESC, t.created_at DESC
      `,
      values,
    );

    return rows.map<Transaction>((row) => ({
      id: requiredString(row, 'id'),
      accountId: requiredString(row, 'account_id'),
      accountName: requiredString(row, 'account_name'),
      occurredAt: requiredString(row, 'occurred_at'),
      description: requiredString(row, 'description'),
      amountMinor: requiredNumber(row, 'amount_minor'),
      direction: requiredString(row, 'direction') as Transaction['direction'],
      categoryId: requiredString(row, 'category_id'),
      categoryName: requiredString(row, 'category_name'),
      categoryColor: requiredString(row, 'category_color'),
      notes: optionalString(row, 'notes'),
      createdAt: requiredString(row, 'created_at'),
      updatedAt: requiredString(row, 'updated_at'),
    }));
  }

  async findTransaction(id: string) {
    const rows = await this.client.query('SELECT * FROM transactions WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    return {
      id: requiredString(rows[0], 'id'),
      accountId: requiredString(rows[0], 'account_id'),
      amountMinor: requiredNumber(rows[0], 'amount_minor'),
      direction: requiredString(rows[0], 'direction') as Transaction['direction'],
    };
  }

  async createTransaction(input: SaveTransactionInput) {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    await this.client.run(
      `
      INSERT INTO transactions(
        id, account_id, occurred_at, description, amount_minor, direction, category_id, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [id, input.accountId, input.occurredAt, input.description, input.amountMinor, input.direction, input.categoryId, input.notes, now, now],
    );
    return id;
  }

  async updateTransaction(id: string, input: SaveTransactionInput) {
    await this.client.run(
      `
      UPDATE transactions
      SET account_id = ?, occurred_at = ?, description = ?, amount_minor = ?, direction = ?, category_id = ?, notes = ?, updated_at = ?
      WHERE id = ?
      `,
      [input.accountId, input.occurredAt, input.description, input.amountMinor, input.direction, input.categoryId, input.notes, new Date().toISOString(), id],
    );
  }

  async deleteTransaction(id: string) {
    await this.client.run('DELETE FROM transactions WHERE id = ?', [id]);
  }
}
