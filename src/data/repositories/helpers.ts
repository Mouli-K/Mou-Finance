import type { SqlRow } from '@/data/database/client';

export function requiredString(row: SqlRow, key: string) {
  const value = row[key];
  if (typeof value !== 'string') {
    throw new Error(`Expected string for ${key}.`);
  }
  return value;
}

export function optionalString(row: SqlRow, key: string) {
  const value = row[key];
  return typeof value === 'string' ? value : '';
}

export function requiredNumber(row: SqlRow, key: string) {
  const value = row[key];
  if (typeof value !== 'number') {
    throw new Error(`Expected number for ${key}.`);
  }
  return value;
}
