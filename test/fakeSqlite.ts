// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

/**
 * A stand-in for the parts of `expo-sqlite` that src/db.ts uses, backed by a real
 * in-memory SQLite database from Node's built-in `node:sqlite`. This lets the database
 * tests run the application's actual SQL (constraints, transactions, collation) without a device.
 *
 * Databases are kept by name, so opening "oftly.db" twice returns the same data, like the
 * application restarting. ":memory:" always opens a new, separate database, as in expo-sqlite.
 * Call `resetDatabases()` between tests for a clean slate.
 */

type SQLValue = string | number | null;
type DatabaseSync = {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: SQLValue[]): { lastInsertRowid: number | bigint; changes: number | bigint };
    all(...params: SQLValue[]): Record<string, unknown>[];
    get(...params: SQLValue[]): Record<string, unknown> | undefined;
  };
  close(): void;
};

// Loaded through process.getBuiltinModule so Jest's module registry doesn't get in the way.
const { DatabaseSync } = process.getBuiltinModule("node:sqlite") as {
  DatabaseSync: new (path: string) => DatabaseSync;
};
const fs = process.getBuiltinModule("node:fs") as {
  mkdtempSync(prefix: string): string;
  readFileSync(file: string): Uint8Array;
  writeFileSync(file: string, data: Uint8Array): void;
  rmSync(file: string, options: { recursive: boolean; force: boolean }): void;
};
const os = process.getBuiltinModule("node:os") as { tmpdir(): string };
const path = process.getBuiltinModule("node:path") as {
  join(...parts: string[]): string;
  dirname(file: string): string;
};

// node:sqlite in Node 22 cannot serialise to or from memory, so go through a temporary file.
function tempPath() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), "oftly-test-")), "db.sqlite");
}

const plain = <T>(row: Record<string, unknown> | undefined) => (row ? ({ ...row } as T) : null);

class FakeDatabase {
  constructor(
    readonly raw: DatabaseSync,
    private readonly file?: string,
  ) {}

  async closeAsync() {
    this.raw.close();
    if (this.file) fs.rmSync(path.dirname(this.file), { recursive: true, force: true });
  }

  async serializeAsync(): Promise<Uint8Array> {
    const file = tempPath();
    try {
      this.raw.exec(`VACUUM INTO '${file}'`);
      return new Uint8Array(fs.readFileSync(file));
    } finally {
      fs.rmSync(path.dirname(file), { recursive: true, force: true });
    }
  }

  async execAsync(sql: string) {
    this.raw.exec(sql);
  }

  async runAsync(sql: string, ...params: SQLValue[]) {
    const r = this.raw.prepare(sql).run(...params);
    return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
  }

  async getAllAsync<T>(sql: string, ...params: SQLValue[]): Promise<T[]> {
    return this.raw
      .prepare(sql)
      .all(...params)
      .map(r => plain<T>(r) as T);
  }

  async getFirstAsync<T>(sql: string, ...params: SQLValue[]): Promise<T | null> {
    return plain<T>(this.raw.prepare(sql).get(...params));
  }

  async withTransactionAsync(task: () => Promise<void>) {
    this.raw.exec("BEGIN");
    try {
      await task();
      this.raw.exec("COMMIT");
    } catch (e) {
      this.raw.exec("ROLLBACK");
      throw e;
    }
  }

  async prepareAsync(sql: string) {
    const stmt = this.raw.prepare(sql);
    return {
      executeAsync: async (...params: SQLValue[]) => {
        const r = stmt.run(...params);
        return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
      },
      finalizeAsync: async () => {},
    };
  }
}

const open = new Map<string, FakeDatabase>();

export async function openDatabaseAsync(name: string) {
  if (name === ":memory:") return new FakeDatabase(new DatabaseSync(":memory:"));
  let db = open.get(name);
  if (!db) {
    db = new FakeDatabase(new DatabaseSync(":memory:"));
    open.set(name, db);
  }
  return db;
}

export async function deserializeDatabaseAsync(bytes: Uint8Array) {
  const file = tempPath();
  fs.writeFileSync(file, bytes);
  return new FakeDatabase(new DatabaseSync(file), file);
}

export function resetDatabases() {
  for (const db of open.values()) db.raw.close();
  open.clear();
}

/** Direct access to the underlying database, for test setup and assertions. */
export function rawDatabase(name = "oftly.db") {
  const db = open.get(name);
  if (!db) throw new Error(`Database ${name} has not been opened.`);
  return db.raw;
}

export type SQLiteDatabase = FakeDatabase;
