export type SqlValue = string | number | null;
export type SqlRow = Record<string, SqlValue>;

export interface SqlStatement {
  statement: string;
  values?: SqlValue[];
}

export interface DatabaseAdapter {
  open(): Promise<void>;
  close(): Promise<void>;
  execute(statements: string): Promise<void>;
  executeSet(statements: SqlStatement[]): Promise<void>;
  query<T extends SqlRow = SqlRow>(statement: string, values?: SqlValue[]): Promise<T[]>;
  run(statement: string, values?: SqlValue[]): Promise<void>;
  transaction<T>(callback: () => Promise<T>): Promise<T>;
}

export class DatabaseClient {
  constructor(private readonly adapter: DatabaseAdapter) {}

  open() {
    return this.adapter.open();
  }

  close() {
    return this.adapter.close();
  }

  execute(statements: string) {
    return this.adapter.execute(statements);
  }

  executeSet(statements: SqlStatement[]) {
    return this.adapter.executeSet(statements);
  }

  query<T extends SqlRow = SqlRow>(statement: string, values?: SqlValue[]) {
    return this.adapter.query<T>(statement, values);
  }

  run(statement: string, values?: SqlValue[]) {
    return this.adapter.run(statement, values);
  }

  transaction<T>(callback: () => Promise<T>) {
    return this.adapter.transaction(callback);
  }
}
