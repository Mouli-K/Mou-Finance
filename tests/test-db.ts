import { DatabaseClient } from '@/data/database/client';
import { SqlJsDatabaseAdapter } from '@/data/database/adapters/sqljs-adapter';
import { runMigrations } from '@/data/database/migrations';
import { createRepositories } from '@/data/repositories';

export async function createTestDatabase() {
  const client = new DatabaseClient(new SqlJsDatabaseAdapter());
  await client.open();
  await runMigrations(client);
  const repositories = createRepositories(client);
  await repositories.categories.ensureSeeded();

  return {
    client,
    repositories,
    async close() {
      await client.close();
    },
  };
}
