import { DatabaseClient } from '@/data/database/client';
import type { DebtPlan } from '@/domain/models';
import { optionalString, requiredNumber, requiredString } from '@/data/repositories/helpers';

export interface SaveDebtInput {
  counterparty: string;
  debtType: DebtPlan['debtType'];
  paymentFrequency: DebtPlan['paymentFrequency'];
  amountMinor: number;
  outstandingMinor: number;
  nextDueOn: string;
  status: DebtPlan['status'];
  notes: string;
}

export class DebtsRepository {
  constructor(private readonly client: DatabaseClient) {}

  async listDebts() {
    const rows = await this.client.query('SELECT * FROM debts ORDER BY next_due_on ASC');
    return rows.map<DebtPlan>((row) => ({
      id: requiredString(row, 'id'),
      counterparty: requiredString(row, 'counterparty'),
      debtType: requiredString(row, 'debt_type') as DebtPlan['debtType'],
      paymentFrequency: requiredString(row, 'payment_frequency') as DebtPlan['paymentFrequency'],
      amountMinor: requiredNumber(row, 'amount_minor'),
      outstandingMinor: requiredNumber(row, 'outstanding_minor'),
      nextDueOn: requiredString(row, 'next_due_on'),
      status: requiredString(row, 'status') as DebtPlan['status'],
      notes: optionalString(row, 'notes'),
      createdAt: requiredString(row, 'created_at'),
      updatedAt: requiredString(row, 'updated_at'),
    }));
  }

  async findDebt(id: string) {
    const rows = await this.client.query('SELECT * FROM debts WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    const row = rows[0];
    return {
      id: requiredString(row, 'id'),
      counterparty: requiredString(row, 'counterparty'),
      debtType: requiredString(row, 'debt_type') as DebtPlan['debtType'],
      paymentFrequency: requiredString(row, 'payment_frequency') as DebtPlan['paymentFrequency'],
      amountMinor: requiredNumber(row, 'amount_minor'),
      outstandingMinor: requiredNumber(row, 'outstanding_minor'),
      nextDueOn: requiredString(row, 'next_due_on'),
      status: requiredString(row, 'status') as DebtPlan['status'],
      notes: optionalString(row, 'notes'),
      createdAt: requiredString(row, 'created_at'),
      updatedAt: requiredString(row, 'updated_at'),
    } as DebtPlan;
  }

  async createDebt(input: SaveDebtInput) {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    await this.client.run(
      `
      INSERT INTO debts(
        id, counterparty, debt_type, payment_frequency, amount_minor, outstanding_minor,
        next_due_on, status, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        input.counterparty,
        input.debtType,
        input.paymentFrequency,
        input.amountMinor,
        input.outstandingMinor,
        input.nextDueOn,
        input.status,
        input.notes,
        now,
        now,
      ],
    );
    return id;
  }

  async updateDebt(id: string, input: Partial<SaveDebtInput>) {
    const clauses: string[] = [];
    const values: any[] = [];
    
    if (input.counterparty !== undefined) { clauses.push('counterparty = ?'); values.push(input.counterparty); }
    if (input.debtType !== undefined) { clauses.push('debt_type = ?'); values.push(input.debtType); }
    if (input.paymentFrequency !== undefined) { clauses.push('payment_frequency = ?'); values.push(input.paymentFrequency); }
    if (input.amountMinor !== undefined) { clauses.push('amount_minor = ?'); values.push(input.amountMinor); }
    if (input.outstandingMinor !== undefined) { clauses.push('outstanding_minor = ?'); values.push(input.outstandingMinor); }
    if (input.nextDueOn !== undefined) { clauses.push('next_due_on = ?'); values.push(input.nextDueOn); }
    if (input.status !== undefined) { clauses.push('status = ?'); values.push(input.status); }
    if (input.notes !== undefined) { clauses.push('notes = ?'); values.push(input.notes); }
    
    if (clauses.length === 0) return;
    
    clauses.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(id);

    await this.client.run(
      `UPDATE debts SET ${clauses.join(', ')} WHERE id = ?`,
      values,
    );
  }
}
