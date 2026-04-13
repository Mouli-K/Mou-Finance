import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';

import type { DatabaseAdapter, SqlRow, SqlValue } from '@/data/database/client';

export class SqlJsDatabaseAdapter implements DatabaseAdapter {
  private SQL: SqlJsStatic | null = null;
  private db: Database | null = null;

  async open() {
    if (!this.SQL) {
      this.SQL = await initSqlJs({
        locateFile: () => new URL('../../../../public/assets/sql-wasm.wasm', import.meta.url).toString(),
      });
    }
    this.db = new this.SQL.Database();
  }

  async close() {
    this.db?.close();
    this.db = null;
  }

  async execute(statements: string) {
    this.ensureDb().exec(statements);
  }

  async query<T extends SqlRow = SqlRow>(statement: string, values: SqlValue[] = []) {
    const rows = this.ensureDb().exec(statement, values);
    if (rows.length === 0) {
      return [] as T[];
    }

    return rows[0].values.map((valueRow) => {
      return rows[0].columns.reduce<SqlRow>((accumulator, column, index) => {
        accumulator[column] = (valueRow[index] as SqlValue) ?? null;
        return accumulator;
      }, {}) as T;
    });
  }

  async run(statement: string, values: SqlValue[] = []) {
    this.ensureDb().run(statement, values);
  }

  async transaction<T>(callback: () => Promise<T>) {
    const db = this.ensureDb();
    db.run('BEGIN');

    try {
      const result = await callback();
      db.run('COMMIT');
      return result;
    } catch (error) {
      db.run('ROLLBACK');
      throw error;
    }
  }

  private ensureDb() {
    if (!this.db) {
      throw new Error('SQL.js database is not ready.');
    }

    return this.db;
  }
}
