// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { Category, TrackEvent } from "./types";

/**
 * Oftly backup contents, stored in a SQLite database file (see src/backupDb.ts). Categories
 * are referenced by name rather than id so a backup can be restored into any installation.
 * Bump BACKUP_FORMAT when a change would make older versions of Oftly misread the file; an
 * optional column that older readers simply ignore (like categories.icon) needs no bump.
 */
export const BACKUP_FORMAT = 1;
const APP_ID = "Oftly";

/** `icon` is a Lucide icon name or null for a category shown by its emoji. */
export type BackupCategory = { name: string; emoji: string; icon: string | null; isDefault: boolean };
export type BackupEvent = { category: string; occurredAt: number; note: string };
export type Backup = {
  app: typeof APP_ID;
  format: number;
  exportedAt: string;
  categories: BackupCategory[];
  events: BackupEvent[];
};

const MAX_NAME = 40;
const MAX_EMOJI = 16;
/** A Lucide icon name. Names this version doesn't know are kept and shown as the emoji. */
const ICON_NAME = /^[a-z0-9-]{1,40}$/;
const MAX_NOTE = 2000;

export function buildBackup(categories: Category[], events: TrackEvent[], now = Date.now()): Backup {
  return {
    app: APP_ID,
    format: BACKUP_FORMAT,
    exportedAt: new Date(now).toISOString(),
    categories: categories.map(c => ({ name: c.name, emoji: c.emoji, icon: c.icon, isDefault: !!c.isDefault })),
    events: [...events]
      .sort((a, b) => a.occurredAt - b.occurredAt)
      .map(e => ({ category: e.categoryName, occurredAt: e.occurredAt, note: e.note })),
  };
}

class BackupError extends Error {}

function fail(message: string): never {
  throw new BackupError(message);
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Validates backup contents read from a backup file. Throws an Error with a user-facing
 * message if they are not usable. Unknown extra fields are ignored.
 */
export function validateBackup(data: unknown): Backup {
  if (!isObject(data) || data.app !== APP_ID) fail("This file is not a Oftly backup.");
  if (typeof data.format !== "number" || !Number.isInteger(data.format) || data.format < 1) {
    fail("This backup file is damaged (unknown format).");
  }
  if (data.format > BACKUP_FORMAT) {
    fail("This backup was made by a newer version of Oftly. Update the application and try again.");
  }
  if (!Array.isArray(data.categories) || !Array.isArray(data.events)) {
    fail("This backup file is damaged (missing categories or events).");
  }

  const categories: BackupCategory[] = [];
  const seen = new Set<string>();
  data.categories.forEach((raw, i) => {
    if (!isObject(raw) || typeof raw.name !== "string") fail(`Category ${i + 1} in the backup is damaged.`);
    const name = raw.name.trim();
    if (!name || name.length > MAX_NAME) fail(`Category ${i + 1} in the backup has an invalid name.`);
    const key = name.toLowerCase();
    if (seen.has(key)) return; // tolerate duplicates
    seen.add(key);
    const emoji = typeof raw.emoji === "string" && raw.emoji.trim() ? raw.emoji.trim().slice(0, MAX_EMOJI) : "📌";
    // Optional: files written by other programs may leave it out.
    const icon = typeof raw.icon === "string" && ICON_NAME.test(raw.icon) ? raw.icon : null;
    categories.push({ name, emoji, icon, isDefault: raw.isDefault === true });
  });

  const events: BackupEvent[] = data.events.map((raw, i) => {
    if (!isObject(raw)) fail(`Event ${i + 1} in the backup is damaged.`);
    const { category, occurredAt, note } = raw;
    if (typeof category !== "string" || !category.trim() || category.trim().length > MAX_NAME) {
      fail(`Event ${i + 1} in the backup has an invalid category.`);
    }
    if (typeof occurredAt !== "number" || !Number.isFinite(occurredAt) || occurredAt <= 0) {
      fail(`Event ${i + 1} in the backup has an invalid time.`);
    }
    if (note !== undefined && typeof note !== "string") fail(`Event ${i + 1} in the backup has an invalid note.`);
    const name = category.trim();
    // Events may reference a category not listed (e.g. a hand-edited file): create it.
    if (!seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      categories.push({ name, emoji: "📌", icon: null, isDefault: false });
    }
    return { category: name, occurredAt: Math.round(occurredAt), note: (note ?? "").trim().slice(0, MAX_NOTE) };
  });

  return {
    app: APP_ID,
    format: data.format,
    exportedAt: typeof data.exportedAt === "string" ? data.exportedAt : "",
    categories,
    events,
  };
}
