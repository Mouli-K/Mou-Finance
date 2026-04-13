import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';
import { defineCustomElements as jeepSqliteLoader } from 'jeep-sqlite/loader';
import { APP_DB_NAME, APP_DB_VERSION } from '@/domain/constants';

export const sqliteConnection = new SQLiteConnection(CapacitorSQLite);
let globalConnection: SQLiteDBConnection | null = null;

export async function initializeSQLite(): Promise<void> {
  const platform = Capacitor.getPlatform();
  console.log(`[SQLITE-INIT] Starting on ${platform}...`);

  if (platform === 'web') {
    // DIAGNOSTICS: Check if WASM is actually served as binary
    try {
      const wasmCheck = await fetch('/assets/sql-wasm.wasm');
      const text = await wasmCheck.text();
      console.log('[SQLITE-INIT] WASM Fetch Status:', wasmCheck.status);
      console.log('[SQLITE-INIT] WASM Content-Type:', wasmCheck.headers.get('content-type'));
      if (text.includes('<!doctype html>')) {
        console.error('[SQLITE-INIT] CRITICAL: Server returned HTML instead of WASM binary!');
      }
    } catch (e) {
      console.warn('[SQLITE-INIT] WASM pre-fetch check failed', e);
    }

    jeepSqliteLoader(window);
    await customElements.whenDefined('jeep-sqlite');

    let jeepEl = document.querySelector('jeep-sqlite');
    if (!jeepEl) {
      jeepEl = document.createElement('jeep-sqlite');
      document.body.appendChild(jeepEl);
    }
    
    await customElements.whenDefined('jeep-sqlite');
    
    // jeep-sqlite expects the FOLDER path, not the file path
    console.log('[SQLITE-INIT] Setting wasmPath to /assets');
    (jeepEl as any).wasmPath = '/assets';

    console.log('[SQLITE-INIT] Initializing CapacitorSQLite Web Store...');
    await CapacitorSQLite.initWebStore();
  }

  console.log('[SQLITE-INIT] Creating connection...');
  globalConnection = await sqliteConnection.createConnection(
    APP_DB_NAME,
    false,
    'no-encryption',
    APP_DB_VERSION,
    false
  );

  console.log('[SQLITE-INIT] Opening connection...');
  try {
    await globalConnection.open();
    console.log('[SQLITE-INIT] SQLite is READY.');
  } catch (e) {
    console.error('[SQLITE-INIT] connection.open() failed!', e);
    throw e;
  }
}

export function getGlobalConnection() {
  if (!globalConnection) {
    throw new Error('SQLite not initialized. Call initializeSQLite first.');
  }
  return globalConnection;
}
