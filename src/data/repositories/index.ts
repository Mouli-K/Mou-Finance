import { DatabaseClient } from '@/data/database/client';
import { AccountsRepository } from '@/data/repositories/accounts-repository';
import { CategoriesRepository } from '@/data/repositories/categories-repository';
import { CreditCardsRepository } from '@/data/repositories/credit-cards-repository';
import { DebtsRepository } from '@/data/repositories/debts-repository';
import { ProfileRepository } from '@/data/repositories/profile-repository';
import { TransactionsRepository } from '@/data/repositories/transactions-repository';

export function createRepositories(client: DatabaseClient) {
  const accounts = new AccountsRepository(client);
  const categories = new CategoriesRepository(client);
  return {
    profile: new ProfileRepository(client),
    accounts,
    categories,
    transactions: new TransactionsRepository(client),
    creditCards: new CreditCardsRepository(client),
    debts: new DebtsRepository(client),
  };
}

export type FinanceRepositories = ReturnType<typeof createRepositories>;
