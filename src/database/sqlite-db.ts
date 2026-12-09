import * as SQLite from "expo-sqlite";

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase | null> {
  if (dbInstance) return dbInstance;

  const db = await SQLite.openDatabaseAsync("secretbox_vault.db");
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS vault_items (
      id TEXT PRIMARY KEY NOT NULL,
      item_type TEXT NOT NULL,
      encrypted_payload TEXT NOT NULL,
      nonce TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vault_attachments (
      id TEXT PRIMARY KEY NOT NULL,
      item_id TEXT NOT NULL,
      encrypted_file_path TEXT NOT NULL,
      encrypted_file_size INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vault_settings (
      id INTEGER PRIMARY KEY NOT NULL,
      kdf_salt TEXT NOT NULL,
      kdf_algorithm TEXT NOT NULL,
      kdf_parameters TEXT NOT NULL,
      encrypted_key_check TEXT NOT NULL,
      settings_payload TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS security_events (
      id TEXT PRIMARY KEY NOT NULL,
      event_type TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
  dbInstance = db;
  return db;
}
