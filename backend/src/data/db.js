import fs from "node:fs";
import path from "node:path";
import sqlite3 from "sqlite3";
import { open } from "sqlite";

let dbPromise;

const ensureDbDirectory = (dbPath) => {
  const directory = path.dirname(dbPath);
  fs.mkdirSync(directory, { recursive: true });
};

const ensureColumn = async (db, tableName, columnName, definition) => {
  const columns = await db.all(`PRAGMA table_info(${tableName})`);
  const exists = columns.some((column) => column.name === columnName);
  if (!exists) {
    await db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition};`);
  }
};

export const getDb = async () => {
  if (!dbPromise) {
    const configuredPath = process.env.SQLITE_PATH || "./data/findit.db";
    const dbPath = path.resolve(configuredPath);
    ensureDbDirectory(dbPath);

    dbPromise = open({
      filename: dbPath,
      driver: sqlite3.Database,
    }).then(async (db) => {
      await db.exec("PRAGMA foreign_keys = ON;");

      // --- Schema version migration ---
      const { user_version: version } = await db.get("PRAGMA user_version;");

      await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          display_name TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
      `);

      await db.exec(`
        CREATE TABLE IF NOT EXISTS items (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          location TEXT NOT NULL,
          category TEXT NOT NULL,
          status TEXT NOT NULL,
          image_url TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          created_by TEXT,
          FOREIGN KEY(created_by) REFERENCES users(id)
        );
      `);

      // Migration v1: Recreate conversations & messages with correct schema
      if (version < 1) {
        console.log("[db] Running migration v1: recreating conversations & messages tables...");
        await db.exec("DROP TABLE IF EXISTS messages;");
        await db.exec("DROP TABLE IF EXISTS conversations;");
      }

      await db.exec(`
        CREATE TABLE IF NOT EXISTS conversations (
          id TEXT PRIMARY KEY,
          item_id TEXT NOT NULL,
          item_title TEXT NOT NULL,
          other_user TEXT NOT NULL DEFAULT '',
          owner_user_id TEXT,
          requester_user_id TEXT,
          last_message TEXT NOT NULL DEFAULT '',
          updated_at TEXT NOT NULL,
          unread INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'active',
          FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE,
          FOREIGN KEY(owner_user_id) REFERENCES users(id),
          FOREIGN KEY(requester_user_id) REFERENCES users(id)
        );
      `);

      await db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_conv_item_requester ON conversations (item_id, requester_user_id);`);

      await db.exec(`
        CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          conversation_id TEXT NOT NULL,
          text TEXT NOT NULL,
          sender TEXT NOT NULL,
          sender_user_id TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
          FOREIGN KEY(sender_user_id) REFERENCES users(id)
        );
      `);

      await ensureColumn(db, "items", "created_by", "TEXT");

      // Set schema version to latest
      if (version < 1) {
        await db.exec("PRAGMA user_version = 1;");
        console.log("[db] Migration v1 complete.");
      }

      return db;
    });
  }

  return dbPromise;
};
