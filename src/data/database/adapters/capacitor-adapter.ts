import type { DatabaseAdapter, SqlRow, SqlValue } from '@/data/database/client';
import { getGlobalConnection } from '@/sqlite-init';
import { APP_DB_NAME } from '@/domain/constants';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite } from '@capacitor-community/sqlite';

export class CapacitorDatabaseAdapter implements DatabaseAdapter {
  private transactionDepth = 0;

  async open() {
    console.log('Adapter: Using globally initialized connection.');
  }

  async close() {
    await this.persistIfWeb();
  }

  async execute(statements: string) {
    const db = getGlobalConnection();
    await db.execute(statements);
    await this.persistIfWeb();
  }

  async executeSet(statements: { statement: string; values?: SqlValue[] }[]) {
    const db = getGlobalConnection();
    await db.executeSet(statements as any);
    await this.persistIfWeb();
  }

  async query<T extends SqlRow = SqlRow>(statement: string, values: SqlValue[] = []) {
    const db = getGlobalConnection();
    const result = await db.query(statement, values);
    return (result.values ?? []) as T[];
  }

  async run(statement: string, values: SqlValue[] = []) {
    const db = getGlobalConnection();
    await db.run(statement, values);
    await this.persistIfWeb();
  }

  async transaction<T>(callback: () => Promise<T>) {
    const db = getGlobalConnection();
    
    if (this.transactionDepth > 0) {
      this.transactionDepth++;
      console.log(`Adapter: Nested Transaction (depth: ${this.transactionDepth})`);
      return await callback();
    }

    this.transactionDepth = 1;
    console.log('Adapter: Transaction BEGIN');
    
    let needsCommit = false;
    try {
      const status = await db.isTransactionActive();
      if (!status.result) {
        try {
          await db.execute('BEGIN TRANSACTION;');
          needsCommit = true;
        } catch (e: any) {
          if (e.message?.includes('within a transaction')) {
            console.warn('Adapter: Caught nested transaction error, continuing without new BEGIN.');
          } else {
            throw e;
          }
        }
      } else {
        console.warn('Adapter: Driver reports transaction already active, skipping BEGIN.');
      }
      
      const result = await callback();
      
      if (needsCommit) {
        await db.execute('COMMIT;');
        console.log('Adapter: Transaction COMMIT');
        await this.persistIfWeb(true); 
      }
      
      return result;
    } catch (error) {
      console.error('Adapter: Transaction FAILED', error);
      
      if (needsCommit) {
        try {
          const status = await db.isTransactionActive();
          if (status.result) {
            await db.execute('ROLLBACK;');
            console.log('Adapter: Transaction ROLLBACK complete.');
          }
        } catch (rollbackError) {
          console.warn('Adapter: Rollback attempt failed', rollbackError);
        }
      }
      
      throw error;
    } finally {
      this.transactionDepth = 0;
    }
  }

  private async persistIfWeb(force = false) {
    // NEVER persist while inside a transaction, as it can close the transaction on Web
    if (!force && this.transactionDepth > 0) return;

    if (Capacitor.getPlatform() === 'web') {
      try {
        await CapacitorSQLite.saveToStore({ database: APP_DB_NAME });
      } catch (e) {
        console.warn('Adapter: Persist failed', e);
      }
    }
  }
}
