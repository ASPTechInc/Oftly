// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import * as SQLite from "expo-sqlite";
import { Backup, BACKUP_FORMAT } from "../backup";
import { buildBackupDatabase, isSqliteFile, readBackupDatabase } from "../backupDb";

jest.mock("expo-sqlite", () => require("../../test/fakeSqlite"));

const backup: Backup = {
  app: "Oftly",
  format: BACKUP_FORMAT,
  exportedAt: "2026-12-10T09:30:00.000Z",
  categories: [
    { name: "Sneezing", emoji: "🤧", icon: "wind", isDefault: true },
    { name: "Headaches", emoji: "🤕", icon: null, isDefault: false },
  ],
  events: [
    { category: "Sneezing", occurredAt: 1765358400000, note: "dusty room" },
    { category: "Headaches", occurredAt: 1765362000000, note: "" },
  ],
};

/** Builds a database file from SQL, to test files written by other programs. */
async function databaseFrom(sql: string) {
  const db = await SQLite.openDatabaseAsync(":memory:");
  await db.execAsync(sql);
  const bytes = await db.serializeAsync();
  await db.closeAsync();
  return bytes;
}

const VALID_TABLES = `
  CREATE TABLE meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE categories (name TEXT NOT NULL, emoji TEXT NOT NULL, isDefault INTEGER NOT NULL);
  CREATE TABLE events (category TEXT NOT NULL, occurredAt INTEGER NOT NULL, note TEXT NOT NULL);
`;

it("writes a SQLite database file that reads back unchanged", async () => {
  const bytes = await buildBackupDatabase(backup);
  expect(isSqliteFile(bytes)).toBe(true);
  await expect(readBackupDatabase(bytes)).resolves.toEqual(backup);
});

it("writes the backup format number, not the one passed in", async () => {
  const bytes = await buildBackupDatabase({ ...backup, format: 99 });
  expect((await readBackupDatabase(bytes)).format).toBe(BACKUP_FORMAT);
});

it("writes an empty backup", async () => {
  const empty = { ...backup, categories: [], events: [] };
  await expect(readBackupDatabase(await buildBackupDatabase(empty))).resolves.toEqual(empty);
});

it("recognises SQLite files by their header", () => {
  expect(isSqliteFile(new TextEncoder().encode("SQLite format 3\0rest"))).toBe(true);
  expect(isSqliteFile(new TextEncoder().encode("SQLite format 3"))).toBe(false);
  expect(isSqliteFile(new TextEncoder().encode('{"app":"Oftly"}'))).toBe(false);
});

describe("rejects files that are not usable backups", () => {
  it.each([
    ["not a SQLite file", async () => new TextEncoder().encode("hello"), /not a Oftly backup/],
    ["another application's database", () => databaseFrom("CREATE TABLE notes (text TEXT);"), /not a Oftly backup/],
    [
      "a view in place of a table",
      () =>
        databaseFrom(`
        CREATE TABLE meta (key TEXT, value TEXT);
        CREATE TABLE categories (name TEXT, emoji TEXT, isDefault INTEGER);
        CREATE VIEW events AS SELECT 'x' AS category, 1 AS occurredAt, '' AS note;
      `),
      /not a Oftly backup/,
    ],
    [
      "the wrong application",
      () => databaseFrom(VALID_TABLES + "INSERT INTO meta VALUES ('app', 'Other'), ('format', '1');"),
      /not a Oftly backup/,
    ],
    [
      "a newer format",
      () => databaseFrom(VALID_TABLES + "INSERT INTO meta VALUES ('app', 'Oftly'), ('format', '99');"),
      /newer version of Oftly/,
    ],
    [
      "a damaged event",
      () =>
        databaseFrom(
          VALID_TABLES +
            `
        INSERT INTO meta VALUES ('app', 'Oftly'), ('format', '1');
        INSERT INTO events VALUES ('Sneezing', -5, '');
      `,
        ),
      /Event 1 in the backup has an invalid time/,
    ],
    [
      "a truncated file",
      async () => (await buildBackupDatabase(backup)).slice(0, 200),
      /damaged and could not be read/,
    ],
  ])("%s", async (_label, make, message) => {
    await expect(readBackupDatabase(await make())).rejects.toThrow(message);
  });
});

it("creates categories for events that refer to unlisted ones", async () => {
  const bytes = await databaseFrom(
    VALID_TABLES +
      `
    INSERT INTO meta VALUES ('app', 'Oftly'), ('format', '1');
    INSERT INTO events VALUES ('Yawning', 1765358400000, '  tired  ');
  `,
  );
  const result = await readBackupDatabase(bytes);
  expect(result.categories).toEqual([{ name: "Yawning", emoji: "📌", icon: null, isDefault: false }]);
  expect(result.events).toEqual([{ category: "Yawning", occurredAt: 1765358400000, note: "tired" }]);
  expect(result.exportedAt).toBe("");
});

describe("docs/backup-format.schema.sql", () => {
  const fs = process.getBuiltinModule("node:fs") as { readFileSync(file: string, encoding: "utf8"): string };
  const schemaSql = () => fs.readFileSync(`${process.cwd()}/docs/backup-format.schema.sql`, "utf8");

  /** The CREATE TABLE statements in a database file, for comparing layouts. */
  async function tablesOf(bytes: Uint8Array) {
    const db = await SQLite.deserializeDatabaseAsync(bytes);
    try {
      return await db.getAllAsync<{ sql: string }>("SELECT sql FROM sqlite_master WHERE type = 'table' ORDER BY name");
    } finally {
      await db.closeAsync();
    }
  }

  it("matches the tables Oftly writes", async () => {
    const fromApp = await tablesOf(await buildBackupDatabase({ ...backup, categories: [], events: [] }));
    const fromDocs = await tablesOf(await databaseFrom(schemaSql()));
    expect(fromDocs).toEqual(fromApp);
  });

  it("creates a file Oftly can import, as the docs describe", async () => {
    const bytes = await databaseFrom(schemaSql() + "INSERT INTO meta VALUES ('app', 'Oftly'), ('format', '1');");
    await expect(readBackupDatabase(bytes)).resolves.toMatchObject({ categories: [], events: [] });
  });
});
