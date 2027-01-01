// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import * as SQLite from "expo-sqlite";
import { Category, TrackEvent } from "./types";

let database: SQLite.SQLiteDatabase | null = null;

/** Setting recording that the starter categories were added, so deleted ones stay deleted. */
const DEFAULTS_SEEDED_KEY = "defaultCategoriesSeeded";

/**
 * Starter categories: name, the emoji they were first seeded with and their icon. A null icon
 * means the category is shown by its emoji, because no Lucide icon depicts it as clearly.
 */
const DEFAULT_CATEGORIES: readonly (readonly [name: string, emoji: string, icon: string | null])[] = [
  ["Coughing", "😷", null],
  ["Hiccups", "🫧", "repeat"],
  ["Nose blowing", "👃", null],
  ["Sneezing", "🤧", null],
];

/** Shape of a stored icon name: a Lucide name such as "heart-pulse". */
const ICON_NAME = /^[a-z0-9-]{1,40}$/;

/**
 * Gives starter categories their icon if they have none yet: development databases from before
 * icons and backups without icons. Only categories still named and decorated as seeded change.
 */
async function addDefaultIcons(conn: SQLite.SQLiteDatabase) {
  for (const [name, emoji, icon] of DEFAULT_CATEGORIES) {
    if (icon === null) continue;
    await conn.runAsync(
      "UPDATE categories SET icon = ? WHERE icon IS NULL AND name = ? AND emoji = ?",
      icon,
      name,
      emoji,
    );
  }
}

export async function initDatabase() {
  database = await SQLite.openDatabaseAsync("oftly.db");
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      emoji TEXT NOT NULL DEFAULT '📌',
      icon TEXT,
      isDefault INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      categoryId INTEGER NOT NULL,
      occurredAt INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      FOREIGN KEY(categoryId) REFERENCES categories(id)
    );
    CREATE INDEX IF NOT EXISTS idx_events_occurredAt ON events(occurredAt);
    CREATE INDEX IF NOT EXISTS idx_events_category ON events(categoryId, occurredAt);
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  // Databases created by development builds from before category icons lack the icon column.
  const columns = await database.getAllAsync<{ name: string }>("PRAGMA table_info(categories)");
  if (!columns.some(c => c.name === "icon")) {
    await database.execAsync("ALTER TABLE categories ADD COLUMN icon TEXT");
  }

  // Add the starter categories once, on first launch. They can be deleted like any other
  // category, so they must not be recreated on later starts.
  const conn = database;
  const seeded = await conn.getFirstAsync("SELECT 1 FROM settings WHERE key = ?", DEFAULTS_SEEDED_KEY);
  await conn.withTransactionAsync(async () => {
    if (!seeded) {
      for (const [name, emoji, icon] of DEFAULT_CATEGORIES) {
        await conn.runAsync(
          "INSERT OR IGNORE INTO categories (name, emoji, icon, isDefault) VALUES (?, ?, ?, 1)",
          name,
          emoji,
          icon,
        );
      }
      await conn.runAsync("INSERT OR REPLACE INTO settings (key, value) VALUES (?, '1')", DEFAULTS_SEEDED_KEY);
    }
    await addDefaultIcons(conn);
  });
  return database;
}

function db() {
  if (!database) throw new Error("Database has not been initialised.");
  return database;
}

/** Reads an application setting or null if it has never been set. Settings are not part of backups. */
export async function getSetting(key: string): Promise<string | null> {
  const row = await db().getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = ?", key);
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  await db().runAsync(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value,
  );
}

export async function getCategories(): Promise<Category[]> {
  return db().getAllAsync<Category>("SELECT * FROM categories ORDER BY name COLLATE NOCASE");
}

/** Adds a custom category with a Lucide icon name (see CATEGORY_ICONS) or null for emoji only. */
export async function addCategory(name: string, icon: string | null, emoji = "📌") {
  const clean = name.trim();
  if (!clean) throw new Error("Enter a category name.");
  const existing = await db().getFirstAsync<{ id: number }>(
    "SELECT id FROM categories WHERE name = ? COLLATE NOCASE",
    clean,
  );
  if (existing) throw new Error(`"${clean}" already exists.`);
  await db().runAsync(
    "INSERT INTO categories (name, emoji, icon, isDefault) VALUES (?, ?, ?, 0)",
    clean,
    emoji.trim() || "📌",
    icon !== null && ICON_NAME.test(icon) ? icon : null,
  );
}

/** Inserts an event and returns its id (used for undo). */
export async function addEvent(categoryId: number, occurredAt: number, note: string) {
  const result = await db().runAsync(
    "INSERT INTO events (categoryId, occurredAt, note) VALUES (?, ?, ?)",
    categoryId,
    occurredAt,
    note.trim(),
  );
  return result.lastInsertRowId;
}

export async function getEvents(): Promise<TrackEvent[]> {
  return db().getAllAsync<TrackEvent>(`
    SELECT events.id, events.categoryId, categories.name AS categoryName,
           categories.emoji, categories.icon, events.occurredAt, events.note
    FROM events
    JOIN categories ON categories.id = events.categoryId
    ORDER BY events.occurredAt DESC, events.id DESC
  `);
}

export async function deleteEvent(id: number) {
  await db().runAsync("DELETE FROM events WHERE id = ?", id);
}

export async function updateEvent(id: number, categoryId: number, occurredAt: number, note: string) {
  await db().runAsync(
    "UPDATE events SET categoryId = ?, occurredAt = ?, note = ? WHERE id = ?",
    categoryId,
    occurredAt,
    note.trim(),
    id,
  );
}

/** Deletes a category (starter or custom) and all of its events. */
export async function deleteCategory(id: number) {
  const conn = db();
  await conn.withTransactionAsync(async () => {
    await conn.runAsync("DELETE FROM events WHERE categoryId = ?", id);
    await conn.runAsync("DELETE FROM categories WHERE id = ?", id);
  });
}

export type ImportMode = "merge" | "replace";
export type ImportResult = { categoriesAdded: number; eventsAdded: number; eventsSkipped: number };

/**
 * Restores a parsed backup in a single transaction.
 * - "merge" keeps existing data and adds anything new; events identical to an existing
 *   one (same category, time and note) are skipped, so importing twice is harmless.
 * - "replace" first deletes all events and categories, so the result matches the backup.
 */
export async function importBackup(
  backup: {
    categories: { name: string; emoji: string; icon?: string | null; isDefault?: boolean }[];
    events: { category: string; occurredAt: number; note: string }[];
  },
  mode: ImportMode,
): Promise<ImportResult> {
  const conn = db();
  const result: ImportResult = { categoriesAdded: 0, eventsAdded: 0, eventsSkipped: 0 };
  await conn.withTransactionAsync(async () => {
    if (mode === "replace") {
      await conn.runAsync("DELETE FROM events");
      await conn.runAsync("DELETE FROM categories");
    }

    const idByName = new Map<string, number>();
    for (const c of await conn.getAllAsync<{ id: number; name: string }>("SELECT id, name FROM categories")) {
      idByName.set(c.name.toLowerCase(), c.id);
    }
    for (const c of backup.categories) {
      if (idByName.has(c.name.toLowerCase())) continue;
      const r = await conn.runAsync(
        "INSERT INTO categories (name, emoji, icon, isDefault) VALUES (?, ?, ?, ?)",
        c.name,
        c.emoji || "📌",
        c.icon && ICON_NAME.test(c.icon) ? c.icon : null,
        c.isDefault ? 1 : 0,
      );
      idByName.set(c.name.toLowerCase(), r.lastInsertRowId);
      result.categoriesAdded++;
    }
    // Backups without icons (e.g. written by other programs): give restored starter categories theirs.
    await addDefaultIcons(conn);

    const existing = new Set<string>();
    for (const e of await conn.getAllAsync<{ categoryId: number; occurredAt: number; note: string }>(
      "SELECT categoryId, occurredAt, note FROM events",
    )) {
      existing.add(`${e.categoryId}|${e.occurredAt}|${e.note}`);
    }
    const insert = await conn.prepareAsync("INSERT INTO events (categoryId, occurredAt, note) VALUES (?, ?, ?)");
    try {
      for (const e of backup.events) {
        const categoryId = idByName.get(e.category.toLowerCase());
        const note = e.note.trim();
        const key = `${categoryId}|${e.occurredAt}|${note}`;
        if (categoryId === undefined || existing.has(key)) {
          result.eventsSkipped++;
          continue;
        }
        await insert.executeAsync(categoryId, e.occurredAt, note);
        existing.add(key);
        result.eventsAdded++;
      }
    } finally {
      await insert.finalizeAsync();
    }
  });
  return result;
}
