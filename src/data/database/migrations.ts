import { DatabaseClient } from '@/data/database/client';
import { schemaStatements } from '@/data/database/schema';

export async function runMigrations(client: DatabaseClient) {
  console.log('Migrations: Starting surgical application...');
  
  // Split statements by semicolon and filter out empty ones
  const statements = schemaStatements
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0);

  for (const statement of statements) {
    try {
      // For large schemas, executing one by one is much safer for WASM memory
      await client.execute(statement + ';');
    } catch (e) {
      console.error('Migrations: Failed on statement:', statement, e);
      throw e;
    }
  }
  
  console.log('Migrations: Successfully applied all steps.');
}
