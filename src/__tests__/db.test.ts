// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import * as SQLite from "expo-sqlite";
import { rawDatabase, resetDatabases } from "../../test/fakeSqlite";
import { at } from "../../test/fixtures";
import { buildBackup, validateBackup } from "../backup";
import {
  addCategory,
  addEvent,
  deleteCategory,
  deleteEvent,
  getCategories,
  getEvents,
  getSetting,
  importBackup,
  initDatabase,
  setSetting,
  updateEvent,
} from "../db";

jest.mock("expo-sqlite", () => require("../../test/fakeSqlite"));

const DEFAULTS = ["Sneezing", "Coughing", "Nose blowing", "Hiccups"];

async function categoryId(name: string) {
  const c = (await getCategories()).find(c => c.name === name);
  if (!c) throw new Error(`No category ${name}`);
  return c.id;
}

beforeEach(async () => {
  resetDatabases();
  await initDatabase();
});

afterAll(() => resetDatabases());

describe("before initDatabase", () => {
  it("throws a clear error", async () => {
    await jest.isolateModulesAsync(async () => {
      const fresh = require("../db") as typeof import("../db");
      await expect(fresh.getCategories()).rejects.toThrow("Database has not been initialised.");
    });
  });
});

describe("initDatabase", () => {
  it("gives Hiccups an icon and shows the other starter categories by their emoji", async () => {
    const icons = Object.fromEntries((await getCategories()).map(c => [c.name, c.icon]));
    expect(icons).toEqual({ Coughing: null, Hiccups: "repeat", "Nose blowing": null, Sneezing: null });
  });

  it("upgrades a database from before icons, without changing categories the user customised", async () => {
    resetDatabases();
    const old = await SQLite.openDatabaseAsync("oftly.db");
    await old.execAsync(`
      CREATE TABLE categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE,
        emoji TEXT NOT NULL DEFAULT '📌', isDefault INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      INSERT INTO settings VALUES ('defaultCategoriesSeeded', '1');
      INSERT INTO categories (name, emoji, isDefault) VALUES
        ('Hiccups', '🫧', 1), ('Sneezing', '🤧', 1), ('Coughing', '🤒', 1), ('Yawning', '🥱', 0);
    `);

    await initDatabase();

    const icons = Object.fromEntries((await getCategories()).map(c => [c.name, c.icon]));
    // Only Hiccups has a starter icon; the others and custom categories keep showing their emoji.
    expect(icons).toEqual({ Hiccups: "repeat", Sneezing: null, Coughing: null, Yawning: null });
  });

  it("creates the four default categories", async () => {
    const cats = await getCategories();
    expect(cats.map(c => c.name).sort()).toEqual([...DEFAULTS].sort());
    expect(cats.every(c => c.isDefault === 1)).toBe(true);
    expect(cats.find(c => c.name === "Sneezing")?.emoji).toBe("🤧");
  });

  it("does not recreate a deleted starter category on restart", async () => {
    const sneeze = await categoryId("Sneezing");
    await addEvent(sneeze, at(2026, 6, 15, 8), "");
    await deleteCategory(sneeze);
    await initDatabase();
    const names = (await getCategories()).map(c => c.name);
    expect(names).not.toContain("Sneezing");
    expect(names).toHaveLength(DEFAULTS.length - 1);
    expect(await getEvents()).toEqual([]);
  });

  it("is safe to run again on an existing database (application restart)", async () => {
    const id = await addEvent(await categoryId("Sneezing"), at(2026, 6, 15, 8), "");
    await addCategory("Yawning", null);
    await initDatabase();
    expect(await getCategories()).toHaveLength(5);
    expect((await getEvents()).map(e => e.id)).toEqual([id]);
  });

  it("enables foreign keys", async () => {
    await expect(addEvent(9999, at(2026, 6, 15), "")).rejects.toThrow(/FOREIGN KEY/);
  });
});

describe("categories", () => {
  it("lists starter and custom categories together alphabetically, ignoring case", async () => {
    await addCategory("zebra", null);
    await addCategory("Apple", null);
    await addCategory("headaches", null);
    const names = (await getCategories()).map(c => c.name);
    expect(names).toEqual(["Apple", "Coughing", "headaches", "Hiccups", "Nose blowing", "Sneezing", "zebra"]);
  });

  it("trims the name and emoji and defaults the emoji to 📌", async () => {
    await addCategory("  Yawning  ", null, " 🥱 ");
    await addCategory("Stretching", null, "   ");
    await addCategory("Blinking", null);
    const cats = await getCategories();
    expect(cats.find(c => c.name === "Yawning")).toMatchObject({ emoji: "🥱", isDefault: 0 });
    expect(cats.find(c => c.name === "Stretching")?.emoji).toBe("📌");
    expect(cats.find(c => c.name === "Blinking")?.emoji).toBe("📌");
  });

  it("stores the chosen icon", async () => {
    await addCategory("Headaches", "brain");
    expect((await getCategories()).find(c => c.name === "Headaches")?.icon).toBe("brain");
  });

  it("stores a malformed icon name as none", async () => {
    await addCategory("A", "Not An Icon!");
    await addCategory("B", "x".repeat(41));
    const cats = await getCategories();
    expect(cats.find(c => c.name === "A")?.icon).toBeNull();
    expect(cats.find(c => c.name === "B")?.icon).toBeNull();
  });

  it("rejects an empty name", async () => {
    await expect(addCategory("   ", null)).rejects.toThrow("Enter a category name.");
  });

  it("rejects a duplicate name, ignoring case", async () => {
    await expect(addCategory("sneezing", null)).rejects.toThrow('"sneezing" already exists.');
    await addCategory("Yawning", null);
    await expect(addCategory(" YAWNING ", null)).rejects.toThrow("already exists");
  });

  it("deletes a custom category together with its events", async () => {
    await addCategory("Yawning", null);
    const yawn = await categoryId("Yawning");
    const sneeze = await categoryId("Sneezing");
    await addEvent(yawn, at(2026, 6, 15, 8), "");
    await addEvent(sneeze, at(2026, 6, 15, 9), "");

    await deleteCategory(yawn);

    expect((await getCategories()).map(c => c.name)).not.toContain("Yawning");
    expect((await getEvents()).map(e => e.categoryName)).toEqual(["Sneezing"]);
  });

  it("deletes a starter category together with its events", async () => {
    const sneeze = await categoryId("Sneezing");
    await addEvent(sneeze, at(2026, 6, 15, 8), "");
    await deleteCategory(sneeze);
    expect(await getCategories()).toHaveLength(3);
    expect(await getEvents()).toHaveLength(0);
  });

  it("ignores deleting a category that does not exist", async () => {
    await expect(deleteCategory(9999)).resolves.toBeUndefined();
    expect(await getCategories()).toHaveLength(4);
  });
});

describe("events", () => {
  it("adds an event, returns its id and trims the note", async () => {
    const sneeze = await categoryId("Sneezing");
    const id = await addEvent(sneeze, at(2026, 6, 15, 8), "  outside  ");
    expect(typeof id).toBe("number");
    expect(await getEvents()).toEqual([
      {
        id,
        categoryId: sneeze,
        categoryName: "Sneezing",
        emoji: "🤧",
        icon: null,
        occurredAt: at(2026, 6, 15, 8),
        note: "outside",
      },
    ]);
  });

  it("lists events newest first, newest-added first for equal times", async () => {
    const sneeze = await categoryId("Sneezing");
    const a = await addEvent(sneeze, at(2026, 6, 15, 8), "");
    const b = await addEvent(sneeze, at(2026, 6, 15, 10), "");
    const c = await addEvent(sneeze, at(2026, 6, 15, 8), "");
    expect((await getEvents()).map(e => e.id)).toEqual([b, c, a]);
  });

  it("updates an event's category, time and note", async () => {
    const id = await addEvent(await categoryId("Sneezing"), at(2026, 6, 15, 8), "");
    const cough = await categoryId("Coughing");
    await updateEvent(id, cough, at(2026, 6, 14, 20), "  edited ");
    expect(await getEvents()).toEqual([
      expect.objectContaining({
        id,
        categoryId: cough,
        categoryName: "Coughing",
        occurredAt: at(2026, 6, 14, 20),
        note: "edited",
      }),
    ]);
  });

  it("deletes an event (used by undo)", async () => {
    const sneeze = await categoryId("Sneezing");
    const keep = await addEvent(sneeze, at(2026, 6, 15, 8), "");
    const remove = await addEvent(sneeze, at(2026, 6, 15, 9), "");
    await deleteEvent(remove);
    expect((await getEvents()).map(e => e.id)).toEqual([keep]);
  });
});

describe("settings", () => {
  it("returns null for a setting that was never saved", async () => {
    expect(await getSetting("theme")).toBeNull();
  });

  it("saves, overwrites and keeps settings across restarts", async () => {
    await setSetting("theme", "dark");
    await setSetting("theme", "light");
    await initDatabase();
    expect(await getSetting("theme")).toBe("light");
  });
});

describe("importBackup", () => {
  const sample = () =>
    validateBackup({
      app: "Oftly",
      format: 1,
      categories: [
        { name: "sneezing", emoji: "🌼", isDefault: true }, // matches existing default by name
        { name: "Yawning", emoji: "🥱" },
      ],
      events: [
        { category: "Sneezing", occurredAt: at(2026, 6, 15, 8), note: "pollen" },
        { category: "Yawning", occurredAt: at(2026, 6, 15, 9), note: "" },
        { category: "Hiccups", occurredAt: at(2026, 6, 15, 10) },
      ],
    });

  describe("merge", () => {
    it("adds new categories and events, matching existing categories by name ignoring case", async () => {
      const result = await importBackup(sample(), "merge");
      expect(result).toEqual({ categoriesAdded: 1, eventsAdded: 3, eventsSkipped: 0 });

      const cats = await getCategories();
      expect(cats).toHaveLength(5);
      expect(cats.find(c => c.name === "Sneezing")?.emoji).toBe("🤧"); // existing one kept as is
      expect(cats.find(c => c.name === "Yawning")).toMatchObject({ emoji: "🥱", isDefault: 0 });

      const events = await getEvents();
      expect(events.map(e => [e.categoryName, e.note])).toEqual([
        ["Hiccups", ""],
        ["Yawning", ""],
        ["Sneezing", "pollen"],
      ]);
    });

    it("keeps existing data", async () => {
      const id = await addEvent(await categoryId("Coughing"), at(2026, 1, 1), "mine");
      await importBackup(sample(), "merge");
      expect((await getEvents()).map(e => e.id)).toContain(id);
    });

    it("skips events that already exist, so importing twice is harmless", async () => {
      await importBackup(sample(), "merge");
      const second = await importBackup(sample(), "merge");
      expect(second).toEqual({ categoriesAdded: 0, eventsAdded: 0, eventsSkipped: 3 });
      expect(await getEvents()).toHaveLength(3);
    });

    it("treats events with a different note or time as different", async () => {
      await addEvent(await categoryId("Sneezing"), at(2026, 6, 15, 8), "pollen");
      const result = await importBackup(
        {
          categories: [],
          events: [
            { category: "Sneezing", occurredAt: at(2026, 6, 15, 8), note: "pollen" },
            { category: "Sneezing", occurredAt: at(2026, 6, 15, 8), note: "dust" },
            { category: "Sneezing", occurredAt: at(2026, 6, 15, 8) + 1, note: "pollen" },
          ],
        },
        "merge",
      );
      expect(result).toEqual({ categoriesAdded: 0, eventsAdded: 2, eventsSkipped: 1 });
    });

    it("skips duplicates within the same backup", async () => {
      const e = { category: "Sneezing", occurredAt: at(2026, 6, 15, 8), note: "" };
      const result = await importBackup({ categories: [], events: [e, { ...e }] }, "merge");
      expect(result).toEqual({ categoriesAdded: 0, eventsAdded: 1, eventsSkipped: 1 });
    });

    it("trims notes so they match events saved by the application", async () => {
      await addEvent(await categoryId("Sneezing"), at(2026, 6, 15, 8), "pollen");
      const result = await importBackup(
        { categories: [], events: [{ category: "Sneezing", occurredAt: at(2026, 6, 15, 8), note: " pollen " }] },
        "merge",
      );
      expect(result.eventsSkipped).toBe(1);
    });

    it("skips events whose category is neither in the backup nor the database", async () => {
      const result = await importBackup(
        { categories: [], events: [{ category: "Unknown", occurredAt: at(2026, 6, 15, 8), note: "" }] },
        "merge",
      );
      expect(result).toEqual({ categoriesAdded: 0, eventsAdded: 0, eventsSkipped: 1 });
    });

    it("uses 📌 for an imported category without an emoji", async () => {
      await importBackup({ categories: [{ name: "Yawning", emoji: "" }], events: [] }, "merge");
      expect((await getCategories()).find(c => c.name === "Yawning")?.emoji).toBe("📌");
    });
  });

  describe("replace", () => {
    it("removes all events and categories, leaving exactly what the backup contains", async () => {
      await addCategory("Old custom", null);
      await addEvent(await categoryId("Old custom"), at(2026, 1, 1), "");
      await addEvent(await categoryId("Coughing"), at(2026, 1, 2), "");

      const result = await importBackup(sample(), "replace");

      // sneezing, Yawning and Hiccups (only referenced by an event, so added by validateBackup).
      expect(result).toEqual({ categoriesAdded: 3, eventsAdded: 3, eventsSkipped: 0 });
      const cats = await getCategories();
      expect(cats.map(c => c.name).sort()).toEqual(["Hiccups", "Yawning", "sneezing"]);
      expect(cats.find(c => c.name === "sneezing")).toMatchObject({ emoji: "🌼", isDefault: 1 });
      expect(await getEvents()).toHaveLength(3);
    });

    it("does not bring back starter categories missing from the backup after a restart", async () => {
      await importBackup({ categories: [{ name: "Yawning", emoji: "🥱" }], events: [] }, "replace");
      await initDatabase();
      expect((await getCategories()).map(c => c.name)).toEqual(["Yawning"]);
    });
  });

  it("changes nothing if the import fails part-way", async () => {
    await addCategory("Keep me", null);
    const id = await addEvent(await categoryId("Keep me"), at(2026, 1, 1), "");
    const before = { categories: await getCategories(), events: await getEvents() };

    const broken = {
      categories: [{ name: "New", emoji: "🆕" }],
      events: [
        { category: "New", occurredAt: at(2026, 6, 15), note: "" },
        // Not possible from validateBackup, but simulates a failure in the middle of the import.
        { category: "New", occurredAt: null as unknown as number, note: "" },
      ],
    };
    await expect(importBackup(broken, "replace")).rejects.toThrow(/NOT NULL/);

    expect(await getCategories()).toEqual(before.categories);
    expect(await getEvents()).toEqual(before.events);
    expect((await getEvents())[0].id).toBe(id);
  });

  it("restores a backup made by the application into a fresh installation", async () => {
    await addCategory("Yawning", null, "🥱");
    await addEvent(await categoryId("Yawning"), at(2026, 6, 15, 9), "tired");
    await addEvent(await categoryId("Sneezing"), at(2026, 6, 15, 8), 'with "quotes", commas');
    const backup = buildBackup(await getCategories(), await getEvents());
    const summary = (events: Awaited<ReturnType<typeof getEvents>>) =>
      events.map(({ categoryName, emoji, occurredAt, note }) => ({ categoryName, emoji, occurredAt, note }));
    const original = summary(await getEvents());

    resetDatabases();
    await initDatabase();
    const result = await importBackup(validateBackup(backup), "merge");

    expect(result).toEqual({ categoriesAdded: 1, eventsAdded: 2, eventsSkipped: 0 });
    expect(summary(await getEvents())).toEqual(original);
  });
});

describe("schema", () => {
  it("indexes events by time and by category", () => {
    const indexes = rawDatabase()
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'events'")
      .all()
      .map(r => r.name);
    expect(indexes).toEqual(expect.arrayContaining(["idx_events_occurredAt", "idx_events_category"]));
  });
});
