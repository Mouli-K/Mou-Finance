import { DatabaseClient } from '@/data/database/client';
import type { CreditCard } from '@/domain/models';
import { optionalString, requiredNumber, requiredString } from '@/data/repositories/helpers';

export interface SaveCreditCardInput {
  issuer: string;
  nickname: string;
  lastFour: string;
  limitMinor: number;
  balanceMinor: number;
  apr: number;
  minimumDueMinor: number;
  dueDay: number;
  status: CreditCard['status'];
  notes: string;
}

export class CreditCardsRepository {
  constructor(private readonly client: DatabaseClient) {}

  async listCreditCards() {
    const rows = await this.client.query('SELECT * FROM credit_cards ORDER BY created_at ASC');
    return rows.map<CreditCard>(mapCreditCard);
  }

  async findCreditCard(id: string) {
    const rows = await this.client.query('SELECT * FROM credit_cards WHERE id = ?', [id]);
    return rows.length > 0 ? mapCreditCard(rows[0]) : null;
  }

  async createCreditCard(input: SaveCreditCardInput) {
    const now = new Date().toISOString();
    await this.client.run(
      `
      INSERT INTO credit_cards(
        id, issuer, nickname, last_four, limit_minor, balance_minor, apr,
        minimum_due_minor, due_day, status, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        crypto.randomUUID(),
        input.issuer,
        input.nickname,
        input.lastFour,
        input.limitMinor,
        input.balanceMinor,
        input.apr,
        input.minimumDueMinor,
        input.dueDay,
        input.status,
        input.notes,
        now,
        now,
      ],
    );
  }

  async updateCreditCard(id: string, input: SaveCreditCardInput) {
    await this.client.run(
      `
      UPDATE credit_cards
      SET issuer = ?, nickname = ?, last_four = ?, limit_minor = ?, balance_minor = ?, apr = ?,
          minimum_due_minor = ?, due_day = ?, status = ?, notes = ?, updated_at = ?
      WHERE id = ?
      `,
      [
        input.issuer,
        input.nickname,
        input.lastFour,
        input.limitMinor,
        input.balanceMinor,
        input.apr,
        input.minimumDueMinor,
        input.dueDay,
        input.status,
        input.notes,
        new Date().toISOString(),
        id,
      ],
    );
  }

  async adjustBalance(id: string, deltaMinor: number) {
    await this.client.run(
      'UPDATE credit_cards SET balance_minor = balance_minor + ?, updated_at = ? WHERE id = ?',
      [deltaMinor, new Date().toISOString(), id],
    );
  }
}

function mapCreditCard(row: any): CreditCard {
  return {
    id: requiredString(row, 'id'),
    issuer: requiredString(row, 'issuer'),
    nickname: requiredString(row, 'nickname'),
    lastFour: requiredString(row, 'last_four'),
    limitMinor: requiredNumber(row, 'limit_minor'),
    balanceMinor: requiredNumber(row, 'balance_minor'),
    apr: requiredNumber(row, 'apr'),
    minimumDueMinor: requiredNumber(row, 'minimum_due_minor'),
    dueDay: requiredNumber(row, 'due_day'),
    status: requiredString(row, 'status') as CreditCard['status'],
    notes: optionalString(row, 'notes'),
    createdAt: requiredString(row, 'created_at'),
    updatedAt: requiredString(row, 'updated_at'),
  };
}
