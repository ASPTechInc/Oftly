// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import * as SQLite from "expo-sqlite";
import { Backup, BACKUP_FORMAT, validateBackup } from "./backup";

/**
 * Backup files: a standalone SQLite database (see docs/BACKUP_FORMAT.md). It has its
 * simple tables, not a copy of the application's database, so the application's schema can change freely
 * and categories stay referenced by name.
 */

const SCHEMA = `
  CREATE TABLE meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE categories (name TEXT NOT NULL, emoji TEXT NOT NULL, isDefault INTEGER NOT NULL, icon TEXT);
  CREATE TABLE events (category TEXT NOT NULL, occurredAt INTEGER NOT NULL, note TEXT NOT NULL);
`;
const TABLES = ["meta", "categories", "events"];

/** Every SQLite database file starts with these 16 bytes ("SQLite format 3" and a zero byte). */
const SQLITE_HEADER = "SQLite format 3\0";

export function isSqliteFile(bytes: Uint8Array) {
  if (bytes.length < SQLITE_HEADER.length) return false;
  for (let i = 0; i < SQLITE_HEADER.length; i++) {
    if (bytes[i] !== SQLITE_HEADER.charCodeAt(i)) return false;
  }
  return true;
}

/** Writes backup contents into a new in-memory database and returns the database file's bytes. */
export async function buildBackupDatabase(backup: Backup): Promise<Uint8Array> {
  const db = await SQLite.openDatabaseAsync(":memory:");
  try {
    await db.execAsync(SCHEMA);
    await db.withTransactionAsync(async () => {
      for (const [key, value] of [
        ["app", backup.app],
        ["format", String(BACKUP_FORMAT)],
        ["exportedAt", backup.exportedAt],
      ]) {
        await db.runAsync("INSERT INTO meta (key, value) VALUES (?, ?)", key, value);
      }
      for (const c of backup.categories) {
        await db.runAsync(
          "INSERT INTO categories (name, emoji, isDefault, icon) VALUES (?, ?, ?, ?)",
          c.name,
          c.emoji,
          c.isDefault ? 1 : 0,
          c.icon,
        );
      }
      const insert = await db.prepareAsync("INSERT INTO events (category, occurredAt, note) VALUES (?, ?, ?)");
      try {
        for (const e of backup.events) await insert.executeAsync(e.category, e.occurredAt, e.note);
      } finally {
        await insert.finalizeAsync();
      }
    });
    return await db.serializeAsync();
  } finally {
    await db.closeAsync();
  }
}

/**
 * Reads and validates a backup file. Throws an Error with a user-facing message if it
 * is not a usable Oftly backup. The file is opened in memory and only read, never written.
 */
export async function readBackupDatabase(bytes: Uint8Array): Promise<Backup> {
  if (!isSqliteFile(bytes)) throw new Error("This file is not a Oftly backup.");
  let data: Record<string, unknown>;
  let db: SQLite.SQLiteDatabase | null = null;
  try {
    db = await SQLite.deserializeDatabaseAsync(bytes);
    // Only read real tables: a view or trigger in a file from elsewhere could run other SQL.
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('meta', 'categories', 'events')",
    );
    if (tables.length !== TABLES.length) throw new Error("This file is not a Oftly backup.");

    const meta = new Map(
      (await db.getAllAsync<{ key: string; value: string }>("SELECT key, value FROM meta")).map(r => [r.key, r.value]),
    );
    const format = Number(meta.get("format"));
    // The icon column is optional: files written by other programs may leave it out.
    const hasIcon = (await db.getAllAsync<{ name: string }>("PRAGMA table_info(categories)")).some(
      c => c.name === "icon",
    );
    data = {
      app: meta.get("app"),
      format: meta.has("format") && Number.isFinite(format) ? format : meta.get("format"),
      exportedAt: meta.get("exportedAt"),
      categories: (
        await db.getAllAsync<{ name: unknown; emoji: unknown; icon: unknown; isDefault: unknown }>(
          `SELECT name, emoji, ${hasIcon ? "icon" : "NULL AS icon"}, isDefault FROM categories ORDER BY rowid`,
        )
      ).map(c => ({ name: c.name, emoji: c.emoji, icon: c.icon, isDefault: c.isDefault === 1 })),
      events: (
        await db.getAllAsync<{ category: unknown; occurredAt: unknown; note: unknown }>(
          "SELECT category, occurredAt, note FROM events ORDER BY rowid",
        )
      ).map(e => ({ category: e.category, occurredAt: e.occurredAt, note: e.note ?? undefined })),
    };
  } catch (e) {
    if (e instanceof Error && e.message === "This file is not a Oftly backup.") throw e;
    throw new Error("This backup file is damaged and could not be read.");
  } finally {
    await db?.closeAsync().catch(() => {});
  }
  return validateBackup(data);
}
