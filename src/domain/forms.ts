import { z } from 'zod';

export const profileSchema = z.object({
  name: z.string().min(2, 'Name should be at least 2 characters.'),
  email: z.email('Enter a valid email address.'),
  password: z.string().min(6, 'Password should be at least 6 characters.'),
  defaultCurrency: z.literal('INR'),
});

export const unlockSchema = z.object({
  password: z.string().min(6, 'Password should be at least 6 characters.'),
});

export const accountSchema = z.object({
  name: z.string().min(2, 'Add an account name.'),
  type: z.enum(['bank', 'cash', 'wallet', 'savings', 'investment']),
  institution: z.string().min(2, 'Add an institution or label.'),
  balanceMajor: z.coerce.number().min(0, 'Balance cannot be negative.'),
  status: z.enum(['active', 'archived']),
  notes: z.string().max(160).default(''),
});

export const creditCardSchema = z.object({
  issuer: z.string().min(2, 'Add the card issuer.'),
  nickname: z.string().min(2, 'Add a nickname.'),
  lastFour: z.string().regex(/^\d{4}$/, 'Use exactly 4 digits.'),
  limitMajor: z.coerce.number().min(0, 'Limit cannot be negative.'),
  balanceMajor: z.coerce.number().min(0, 'Balance cannot be negative.'),
  apr: z.coerce.number().min(0, 'APR cannot be negative.').max(100, 'APR should be under 100.'),
  minimumDueMajor: z.coerce.number().min(0, 'Minimum due cannot be negative.'),
  dueDay: z.coerce.number().int().min(1).max(31),
  status: z.enum(['active', 'archived']),
  notes: z.string().max(160).default(''),
});

export const debtSchema = z.object({
  counterparty: z.string().min(2, 'Add a counterparty.'),
  debtType: z.enum(['payable', 'receivable']),
  paymentFrequency: z.enum(['weekly', 'biweekly', 'monthly', 'quarterly']),
  amountMajor: z.coerce.number().min(0.01, 'Amount should be greater than zero.'),
  outstandingMajor: z.coerce.number().min(0, 'Outstanding cannot be negative.'),
  nextDueOn: z.string().min(4, 'Select a due date.'),
  status: z.enum(['active', 'paused', 'closed']),
  notes: z.string().max(160).default(''),
});

export const transactionSchema = z.object({
  accountId: z.string().min(1, 'Choose an account.'),
  occurredAt: z.string().min(4, 'Choose a date.'),
  description: z.string().min(2, 'Add a description.'),
  amountMajor: z.coerce.number().positive('Amount should be greater than zero.'),
  direction: z.enum(['expense', 'income']),
  categoryId: z.string().min(1, 'Choose a category.'),
  notes: z.string().max(160).default(''),
});

export type ProfileFormInput = z.input<typeof profileSchema>;
export type ProfileFormValues = z.output<typeof profileSchema>;
export type UnlockFormInput = z.input<typeof unlockSchema>;
export type UnlockFormValues = z.output<typeof unlockSchema>;
export type AccountFormInput = z.input<typeof accountSchema>;
export type AccountFormValues = z.output<typeof accountSchema>;
export type CreditCardFormInput = z.input<typeof creditCardSchema>;
export type CreditCardFormValues = z.output<typeof creditCardSchema>;
export type DebtFormInput = z.input<typeof debtSchema>;
export type DebtFormValues = z.output<typeof debtSchema>;
export type TransactionFormInput = z.input<typeof transactionSchema>;
export type TransactionFormValues = z.output<typeof transactionSchema>;
