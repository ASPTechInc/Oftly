// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { at, makeCategory, makeEvent } from "../../test/fixtures";
import { BACKUP_FORMAT, buildBackup, validateBackup } from "../backup";

/** A minimal valid backup, as an object, with optional changes. */
const backup = (overrides: Record<string, unknown> = {}) => ({
  app: "Oftly",
  format: BACKUP_FORMAT,
  exportedAt: "2026-06-15T12:00:00.000Z",
  categories: [{ name: "Sneezing", emoji: "🤧", icon: "wind", isDefault: true }],
  events: [{ category: "Sneezing", occurredAt: at(2026, 6, 15, 9), note: "" }],
  ...overrides,
});
const parse = (value: unknown) => validateBackup(value);

describe("buildBackup", () => {
  const categories = [
    makeCategory({ name: "Sneezing", emoji: "🤧", icon: "wind", isDefault: 1 }),
    makeCategory({ name: "Yawning", emoji: "🥱", isDefault: 0 }),
  ];
  const events = [
    makeEvent({ categoryName: "Yawning", occurredAt: at(2026, 6, 15, 10), note: "after lunch" }),
    makeEvent({ categoryName: "Sneezing", occurredAt: at(2026, 6, 15, 8) }),
  ];

  it("writes the header fields", () => {
    const b = buildBackup(categories, events, Date.UTC(2026, 5, 15, 12));
    expect(b.app).toBe("Oftly");
    expect(b.format).toBe(BACKUP_FORMAT);
    expect(b.exportedAt).toBe("2026-06-15T12:00:00.000Z");
  });

  it("refers to categories by name, not id and stores isDefault as a boolean", () => {
    const b = buildBackup(categories, events);
    expect(b.categories).toEqual([
      { name: "Sneezing", emoji: "🤧", icon: "wind", isDefault: true },
      { name: "Yawning", emoji: "🥱", icon: null, isDefault: false },
    ]);
    expect(b.events[0]).toEqual({ category: "Sneezing", occurredAt: at(2026, 6, 15, 8), note: "" });
  });

  it("orders events oldest first without changing the input array", () => {
    const before = [...events];
    const b = buildBackup(categories, events);
    expect(b.events.map(e => e.occurredAt)).toEqual([at(2026, 6, 15, 8), at(2026, 6, 15, 10)]);
    expect(events).toEqual(before);
  });

  it("passes validation unchanged", () => {
    const b = buildBackup(categories, events);
    expect(validateBackup(b)).toEqual(b);
  });
});

describe("validateBackup", () => {
  it("accepts a valid backup", () => {
    expect(parse(backup())).toEqual(backup());
  });

  it("ignores unknown extra fields", () => {
    const b = parse({
      ...backup(),
      futureField: 1,
      categories: [{ name: "Sneezing", emoji: "🤧", isDefault: true, colour: "red" }],
      events: [{ category: "Sneezing", occurredAt: 1, note: "", mood: 3 }],
    });
    expect(b).not.toHaveProperty("futureField");
    expect(b.categories[0]).toEqual({ name: "Sneezing", emoji: "🤧", icon: null, isDefault: true });
    expect(b.events[0]).toEqual({ category: "Sneezing", occurredAt: 1, note: "" });
  });

  it("accepts empty category and event lists", () => {
    const b = parse(backup({ categories: [], events: [] }));
    expect(b.categories).toEqual([]);
    expect(b.events).toEqual([]);
  });

  it("uses an empty exportedAt if it is missing", () => {
    const { exportedAt, ...rest } = backup();
    expect(parse(rest).exportedAt).toBe("");
  });

  describe("rejects files that are not Oftly backups", () => {
    it.each([
      ["a list", []],
      ["null", null],
      ["text", "backup"],
      ["another application's data", backup({ app: "OtherApp" })],
      ["a missing application field", { ...backup(), app: undefined }],
    ])("%s", (_, value) => {
      expect(() => validateBackup(value)).toThrow(/not a Oftly backup/);
    });
  });

  describe("format version", () => {
    it.each([[0], [-1], [1.5], ["1"], [null]])("rejects format %p", format => {
      expect(() => parse(backup({ format }))).toThrow(/damaged \(unknown format\)/);
    });

    it("rejects backups from a newer version of the application", () => {
      expect(() => parse(backup({ format: BACKUP_FORMAT + 1 }))).toThrow(/newer version of Oftly/);
    });
  });

  it.each([
    ["categories missing", { categories: undefined }],
    ["events missing", { events: undefined }],
    ["categories not a list", { categories: {} }],
    ["events not a list", { events: "nope" }],
  ])("rejects a backup with %s", (_, overrides) => {
    expect(() => parse(backup(overrides))).toThrow(/missing categories or events/);
  });

  describe("categories", () => {
    const withCategories = (categories: unknown[]) => parse(backup({ categories, events: [] })).categories;

    it.each([[null], ["Sneezing"], [[]], [{ emoji: "🤧" }], [{ name: 5 }]])("rejects damaged category %p", raw => {
      expect(() => withCategories([{ name: "OK" }, raw])).toThrow("Category 2 in the backup is damaged.");
    });

    it.each([[""], ["   "], ["x".repeat(41)]])("rejects invalid name %p", name => {
      expect(() => withCategories([{ name }])).toThrow("Category 1 in the backup has an invalid name.");
    });

    it("accepts a 40-character name and trims whitespace", () => {
      const long = "x".repeat(40);
      expect(withCategories([{ name: ` ${long} ` }])[0].name).toBe(long);
    });

    it("drops duplicate names, ignoring case, keeping the first", () => {
      const cats = withCategories([
        { name: "Yawning", emoji: "🥱" },
        { name: "yawning", emoji: "😴" },
        { name: " YAWNING " },
      ]);
      expect(cats).toEqual([{ name: "Yawning", emoji: "🥱", icon: null, isDefault: false }]);
    });

    it("defaults a missing or blank emoji to 📌 and trims and limits it", () => {
      const cats = withCategories([
        { name: "A" },
        { name: "B", emoji: "  " },
        { name: "C", emoji: 7 },
        { name: "D", emoji: " 🥱 " },
        { name: "E", emoji: "x".repeat(20) },
      ]);
      expect(cats.map(c => c.emoji)).toEqual(["📌", "📌", "📌", "🥱", "x".repeat(16)]);
    });

    it("keeps icon names, including ones this version doesn't know, so they survive a round trip", () => {
      const cats = parse(
        backup({
          categories: [
            { name: "A", emoji: "🤧", icon: "wind" },
            { name: "B", emoji: "🤧", icon: "some-future-icon" },
          ],
          events: [],
        }),
      ).categories;
      expect(cats.map(c => c.icon)).toEqual(["wind", "some-future-icon"]);
    });

    it("treats a missing or malformed icon as none", () => {
      const cats = parse(
        backup({
          categories: [
            { name: "A", emoji: "🤧" },
            { name: "B", emoji: "🤧", icon: null },
            { name: "C", emoji: "🤧", icon: 7 },
            { name: "D", emoji: "🤧", icon: "Not An Icon!" },
            { name: "E", emoji: "🤧", icon: "x".repeat(41) },
          ],
          events: [],
        }),
      ).categories;
      expect(cats.map(c => c.icon)).toEqual([null, null, null, null, null]);
    });

    it("only treats isDefault: true as a default category", () => {
      const cats = withCategories([
        { name: "A", isDefault: true },
        { name: "B", isDefault: 1 },
        { name: "C", isDefault: "true" },
        { name: "D" },
      ]);
      expect(cats.map(c => c.isDefault)).toEqual([true, false, false, false]);
    });
  });

  describe("events", () => {
    const withEvents = (events: unknown[]) => parse(backup({ events }));
    const ok = { category: "Sneezing", occurredAt: 1000, note: "" };

    it.each([[null], [[]], ["event"], [42]])("rejects damaged event %p", raw => {
      expect(() => withEvents([ok, raw])).toThrow("Event 2 in the backup is damaged.");
    });

    it.each([[undefined], [5], [""], ["   "], ["x".repeat(41)]])("rejects invalid category %p", category => {
      expect(() => withEvents([{ ...ok, category }])).toThrow("Event 1 in the backup has an invalid category.");
    });

    it.each([[undefined], [0], [-1], ["1000"], [null]])("rejects invalid time %p", occurredAt => {
      expect(() => withEvents([{ ...ok, occurredAt }])).toThrow("Event 1 in the backup has an invalid time.");
    });

    it.each([[Infinity], [NaN]])("rejects time %p", occurredAt => {
      expect(() => withEvents([{ ...ok, occurredAt }])).toThrow("Event 1 in the backup has an invalid time.");
    });

    it.each([[5], [null], [{}]])("rejects invalid note %p", note => {
      expect(() => withEvents([{ ...ok, note }])).toThrow("Event 1 in the backup has an invalid note.");
    });

    it("treats a missing note as empty", () => {
      const { note, ...noNote } = ok;
      expect(withEvents([noNote]).events[0].note).toBe("");
    });

    it("trims notes and limits them to 2000 characters", () => {
      expect(withEvents([{ ...ok, note: "  hello  " }]).events[0].note).toBe("hello");
      expect(withEvents([{ ...ok, note: "n".repeat(2500) }]).events[0].note).toHaveLength(2000);
    });

    it("rounds fractional times to whole milliseconds", () => {
      expect(withEvents([{ ...ok, occurredAt: 1000.6 }]).events[0].occurredAt).toBe(1001);
    });

    it("trims category names in events", () => {
      expect(withEvents([{ ...ok, category: "  Sneezing " }]).events[0].category).toBe("Sneezing");
    });

    it("creates a category for events that reference one not listed", () => {
      const b = withEvents([
        { ...ok, category: "Hiccups" },
        { ...ok, category: "hiccups", occurredAt: 2000 },
        { ...ok, category: "sneezing" }, // matches the listed "Sneezing", case-insensitively
      ]);
      expect(b.categories).toEqual([
        { name: "Sneezing", emoji: "🤧", icon: "wind", isDefault: true },
        { name: "Hiccups", emoji: "📌", icon: null, isDefault: false },
      ]);
    });
  });

  it("throws real Error objects so the UI can show the message", () => {
    try {
      validateBackup("nope");
      throw new Error("expected validateBackup to throw");
    } catch (e) {
      expect(e).toBeInstanceOf(Error);
    }
  });
});
