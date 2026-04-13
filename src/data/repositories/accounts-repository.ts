import { DatabaseClient } from '@/data/database/client';
import type { Account } from '@/domain/models';
import { optionalString, requiredNumber, requiredString } from '@/data/repositories/helpers';

export interface SaveAccountInput {
  name: string;
  type: Account['type'];
  institution: string;
  balanceMinor: number;
  status: Account['status'];
  notes: string;
}

export class AccountsRepository {
  constructor(private readonly client: DatabaseClient) {}

  async listAccounts() {
    const rows = await this.client.query('SELECT * FROM accounts ORDER BY created_at ASC');
    return rows.map<Account>(mapAccount);
  }

  async findAccount(id: string) {
    const rows = await this.client.query('SELECT * FROM accounts WHERE id = ?', [id]);
    return rows.length > 0 ? mapAccount(rows[0]) : null;
  }

  async createAccount(input: SaveAccountInput) {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    await this.client.run(
      `
      INSERT INTO accounts(id, name, type, institution, balance_minor, status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [id, input.name, input.type, input.institution, input.balanceMinor, input.status, input.notes, now, now],
    );
    return id;
  }

  async updateAccount(id: string, input: SaveAccountInput) {
    await this.client.run(
      `
      UPDATE accounts
      SET name = ?, type = ?, institution = ?, balance_minor = ?, status = ?, notes = ?, updated_at = ?
      WHERE id = ?
      `,
      [input.name, input.type, input.institution, input.balanceMinor, input.status, input.notes, new Date().toISOString(), id],
    );
  }

  async archiveAccount(id: string) {
    await this.client.run('UPDATE accounts SET status = ?, updated_at = ? WHERE id = ?', ['archived', new Date().toISOString(), id]);
  }

  async adjustBalance(id: string, deltaMinor: number) {
    await this.client.run(
      'UPDATE accounts SET balance_minor = balance_minor + ?, updated_at = ? WHERE id = ?',
      [deltaMinor, new Date().toISOString(), id],
    );
  }
}

function mapAccount(row: any): Account {
  return {
    id: requiredString(row, 'id'),
    name: requiredString(row, 'name'),
    type: requiredString(row, 'type') as Account['type'],
    institution: requiredString(row, 'institution'),
    balanceMinor: requiredNumber(row, 'balance_minor'),
    status: requiredString(row, 'status') as Account['status'],
    notes: optionalString(row, 'notes'),
    createdAt: requiredString(row, 'created_at'),
    updatedAt: requiredString(row, 'updated_at'),
  };
}
