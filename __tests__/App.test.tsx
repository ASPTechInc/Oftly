// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// End-to-end tests of the whole application: real screens, real state in App.tsx and the real SQL in
// src/db.ts, running against an in-memory SQLite database. Only the device's file pickers,
// share sheet and alert dialogues are replaced.

import React from "react";
import { Alert, AlertButton, AppState, AppStateStatus } from "react-native";
import { act, fireEvent, render, screen, userEvent } from "@testing-library/react-native";
import App from "../App";
import { pickBackup, saveBackupToDevice, shareBackup } from "../src/backupFile";
import * as db from "../src/db";
import { getCategories, getEvents } from "../src/db";
import { exportCsv } from "../src/exportCsv";
import { resetDatabases } from "../test/fakeSqlite";

jest.mock("expo-sqlite", () => require("../test/fakeSqlite"));
jest.mock("../src/backupFile", () => ({
  pickBackup: jest.fn(),
  saveBackupToDevice: jest.fn(),
  shareBackup: jest.fn(),
}));
jest.mock("../src/exportCsv", () => ({ exportCsv: jest.fn() }));
// Behave like Android, where "Export backup" is offered.
jest.mock("../src/files", () => ({ ...jest.requireActual("../src/files"), canSaveToDevice: true }));

// Each test drives several screens; allow for slow machines (and coverage runs).
jest.setTimeout(20_000);

const mockPickBackup = jest.mocked(pickBackup);
const mockSaveBackup = jest.mocked(saveBackupToDevice);
const mockShareBackup = jest.mocked(shareBackup);
const mockExportCsv = jest.mocked(exportCsv);
let alert: jest.SpyInstance;

/** Presses a button in the most recent Alert with the given title. */
async function pressAlertButton(title: string, buttonText: string) {
  const call = [...alert.mock.calls].reverse().find(c => c[0] === title);
  if (!call) throw new Error(`No alert titled "${title}". Alerts: ${alert.mock.calls.map(c => c[0]).join(", ")}`);
  const button = (call[2] as AlertButton[]).find(b => b.text === buttonText);
  if (!button?.onPress) throw new Error(`Alert "${title}" has no "${buttonText}" button`);
  await act(async () => {
    await button.onPress!();
  });
}

const user = userEvent.setup();

async function startApp() {
  await render(<App />);
  await screen.findByRole("button", { name: "Record sneezing" });
}

const openTab = (name: "Track" | "History" | "Statistics" | "Settings") =>
  user.press(screen.getByRole("tab", { name }));
const record = (category: string) =>
  user.press(screen.getByRole("button", { name: `Record ${category.toLowerCase()}` }));

beforeEach(() => {
  resetDatabases();
  alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  mockExportCsv.mockClear();
});

it("opens on the Track tab with the default categories", async () => {
  await startApp();
  expect(screen.getByRole("tab", { name: "Track" })).toBeSelected();
  for (const name of ["Sneezing", "Coughing", "Nose blowing", "Hiccups"]) {
    expect(screen.getByRole("button", { name: `Record ${name.toLowerCase()}` })).toBeOnTheScreen();
  }
  expect(screen.getByLabelText("0 events today")).toBeOnTheScreen();
});

it("records events with an optional note, then clears the note", async () => {
  await startApp();
  const noteInput = screen.getByLabelText("Optional note for next event");
  await fireEvent.changeText(noteInput, "dusty room");
  await record("Sneezing");
  await record("Sneezing");
  await record("Coughing");

  expect(await screen.findByLabelText("3 events today")).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Sneezing: 2 today\. Last: Today · .* \(just now\)$/)).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Coughing: 1 today\./)).toBeOnTheScreen();
  expect(noteInput).toHaveDisplayValue("");

  const saved = await getEvents();
  expect(saved.map(e => [e.categoryName, e.note])).toEqual([
    ["Coughing", ""],
    ["Sneezing", ""],
    ["Sneezing", "dusty room"],
  ]);
});

it("undoes the last recorded event", async () => {
  await startApp();
  await record("Hiccups");
  expect(await screen.findByText("Hiccups recorded")).toBeOnTheScreen();

  await user.press(screen.getByRole("button", { name: "Undo" }));

  expect(await screen.findByLabelText("0 events today")).toBeOnTheScreen();
  expect(screen.queryByText("Hiccups recorded")).not.toBeOnTheScreen();
  expect(await getEvents()).toEqual([]);
});

it("adds a custom category and rejects a duplicate", async () => {
  await startApp();
  await user.press(screen.getByRole("button", { name: /New category/ }));
  await fireEvent.changeText(screen.getByLabelText("Category name"), "Headaches");
  await user.press(screen.getByRole("radio", { name: "Brain" }));
  await user.press(screen.getByRole("button", { name: "Save category" }));

  expect(await screen.findByRole("button", { name: "Record headaches" })).toBeOnTheScreen();
  expect((await getCategories()).find(c => c.name === "Headaches")?.icon).toBe("brain");
  expect(screen.queryByRole("header", { name: "New category" })).not.toBeOnTheScreen();

  await user.press(screen.getByRole("button", { name: /New category/ }));
  await fireEvent.changeText(screen.getByLabelText("Category name"), "headaches");
  await user.press(screen.getByRole("button", { name: "Save category" }));
  expect(alert).toHaveBeenCalledWith("Category not added", '"headaches" already exists.');
});

it("deletes a custom category and its events after confirmation", async () => {
  await startApp();
  await user.press(screen.getByRole("button", { name: /New category/ }));
  await fireEvent.changeText(screen.getByLabelText("Category name"), "Yawning");
  await user.press(screen.getByRole("button", { name: "Save category" }));
  await record("Yawning");
  await record("Sneezing");

  await user.longPress(await screen.findByLabelText(/^Yawning: 1 today/));
  await pressAlertButton('Delete "Yawning" category?', "Delete");

  expect(screen.queryByRole("button", { name: "Record yawning" })).not.toBeOnTheScreen();
  expect((await getEvents()).map(e => e.categoryName)).toEqual(["Sneezing"]);
});

it("deletes a starter category and its events after confirmation", async () => {
  await startApp();
  await record("Sneezing");
  await record("Coughing");

  await user.longPress(await screen.findByLabelText(/^Sneezing: 1 today/));
  await pressAlertButton('Delete "Sneezing" category?', "Delete");

  expect(screen.queryByRole("button", { name: "Record sneezing" })).not.toBeOnTheScreen();
  expect((await getEvents()).map(e => e.categoryName)).toEqual(["Coughing"]);
});

describe("History tab", () => {
  it("edits an event", async () => {
    await startApp();
    await record("Sneezing");
    await openTab("History");

    await user.press(await screen.findByRole("button", { name: /^Sneezing, / }));
    expect(screen.getByRole("header", { name: "Edit event" })).toBeOnTheScreen();
    await user.press(screen.getByRole("radio", { name: "Coughing" }));
    await fireEvent.changeText(screen.getByLabelText("Note"), "after running");
    await user.press(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("button", { name: /^Coughing, .*Note: after running/ })).toBeOnTheScreen();
    expect(screen.queryByRole("header", { name: "Edit event" })).not.toBeOnTheScreen();
  });

  it("deletes an event after confirmation", async () => {
    await startApp();
    await record("Sneezing");
    await openTab("History");
    expect(await screen.findByText("1 event")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: /^Delete Sneezing event/ }));
    expect(alert).toHaveBeenCalledWith("Delete event?", expect.stringMatching(/^Sneezing at /), expect.any(Array));
    await pressAlertButton("Delete event?", "Delete");

    expect(await screen.findByText("0 events")).toBeOnTheScreen();
  });

  it("adds a previous event, pre-selecting the filtered category", async () => {
    await startApp();
    await openTab("History");
    await user.press(screen.getByRole("button", { name: "Show only Coughing" }));
    await user.press(screen.getByRole("button", { name: "Add a previous event" }));

    expect(screen.getByRole("radio", { name: "Coughing" })).toBeChecked();
    await user.press(screen.getByRole("button", { name: "1 hour earlier" }));
    await user.press(screen.getByRole("button", { name: "Add event" }));

    expect(await screen.findByText("1 event")).toBeOnTheScreen();
    const [saved] = await getEvents();
    expect(saved.categoryName).toBe("Coughing");
    expect(Date.now() - saved.occurredAt).toBeGreaterThanOrEqual(59 * 60_000);
  });
});

it("shows statistics for recorded events", async () => {
  await startApp();
  await record("Sneezing");
  await record("Sneezing");
  await record("Hiccups");
  await openTab("Statistics");

  expect(await screen.findByLabelText("Events today: 3")).toBeOnTheScreen();
  expect(screen.getByLabelText("Sneezing: 2 today, 2 this week")).toBeOnTheScreen();
  expect(screen.getByLabelText("Daily average over 7 days: 0.4")).toBeOnTheScreen();
});

describe("importing a backup", () => {
  const backup = {
    app: "Oftly" as const,
    format: 1,
    exportedAt: "2026-06-15T12:00:00.000Z",
    categories: [{ name: "Yawning", emoji: "🥱", icon: null, isDefault: false }],
    events: [
      { category: "Yawning", occurredAt: Date.UTC(2026, 5, 15, 8), note: "" },
      { category: "Sneezing", occurredAt: Date.UTC(2026, 5, 15, 9), note: "pollen" },
    ],
  };

  it("merges a backup into the current data", async () => {
    mockPickBackup.mockResolvedValue(backup);
    await startApp();
    await record("Coughing");
    await openTab("Settings");

    await user.press(screen.getByRole("button", { name: "Import backup" }));
    expect(alert).toHaveBeenCalledWith(
      "Import backup?",
      expect.stringContaining("2 events in 1 categories"),
      expect.any(Array),
    );
    await pressAlertButton("Import backup?", "Merge");

    expect(alert).toHaveBeenCalledWith("Import complete", "2 events added, 1 new category.");
    expect(await screen.findByText(/^All 3 events in 5 categories will be saved/)).toBeOnTheScreen();
  });

  it("replaces the current data only after a second confirmation", async () => {
    // validateBackup lists every category an event refers to, so a real backup includes Sneezing.
    mockPickBackup.mockResolvedValue({
      ...backup,
      categories: [...backup.categories, { name: "Sneezing", emoji: "🤧", icon: null, isDefault: true }],
    });
    await startApp();
    await record("Coughing");
    await openTab("Settings");

    await user.press(screen.getByRole("button", { name: "Import backup" }));
    await pressAlertButton("Import backup?", "Replace");
    expect(await getEvents()).toHaveLength(1); // nothing changed yet
    await pressAlertButton("Replace all data?", "Replace");

    expect(alert).toHaveBeenCalledWith("Import complete", "2 events added, 2 new categories.");
    expect((await getEvents()).map(e => e.categoryName).sort()).toEqual(["Sneezing", "Yawning"]);
    expect(screen.queryByRole("button", { name: "Record coughing" })).not.toBeOnTheScreen();
  });

  it("explains why an invalid file was rejected", async () => {
    mockPickBackup.mockRejectedValue(new Error("This file is not a Oftly backup."));
    await startApp();
    await openTab("Settings");
    await user.press(screen.getByRole("button", { name: "Import backup" }));
    expect(alert).toHaveBeenCalledWith("Import failed", "This file is not a Oftly backup.");
  });

  it("does nothing if the user cancels the file picker", async () => {
    mockPickBackup.mockResolvedValue(null);
    await startApp();
    await openTab("Settings");
    await user.press(screen.getByRole("button", { name: "Import backup" }));
    expect(alert).not.toHaveBeenCalled();
  });
});

describe("saving and sharing a backup", () => {
  /** Starts the application with two recorded events and opens the Settings tab. */
  async function startWithData() {
    await startApp();
    await record("Sneezing");
    await record("Coughing");
    await openTab("Settings");
    await screen.findByText(/^All 2 events in 4 categories will be saved/);
  }

  const saveButton = () => screen.getByRole("button", { name: "Export backup" });
  const shareButton = () => screen.getByRole("button", { name: "Share backup file" });

  beforeEach(() => {
    mockSaveBackup.mockReset();
    mockShareBackup.mockReset();
  });

  describe("save to device", () => {
    it("saves all current categories and events and confirms", async () => {
      mockSaveBackup.mockResolvedValue(true);
      await startWithData();

      await user.press(saveButton());

      expect(mockSaveBackup).toHaveBeenCalledTimes(1);
      expect(mockSaveBackup).toHaveBeenCalledWith(await getCategories(), await getEvents());
      expect(alert).toHaveBeenCalledWith("Backup saved", "2 events and 4 categories were saved.");
    });

    it("uses singular words for one event", async () => {
      mockSaveBackup.mockResolvedValue(true);
      await startApp();
      await record("Sneezing");
      await openTab("Settings");

      await user.press(saveButton());

      expect(alert).toHaveBeenCalledWith("Backup saved", "1 event and 4 categories were saved.");
    });

    it("says nothing if the user cancels the folder picker", async () => {
      mockSaveBackup.mockResolvedValue(false);
      await startWithData();

      await user.press(saveButton());

      expect(mockSaveBackup).toHaveBeenCalledTimes(1);
      expect(alert).not.toHaveBeenCalled();
    });

    it("shows the error if saving fails", async () => {
      mockSaveBackup.mockRejectedValue(new Error("The folder is read-only."));
      await startWithData();

      await user.press(saveButton());

      expect(alert).toHaveBeenCalledWith("Backup failed", "The folder is read-only.");
    });

    it("shows a generic message for an error without one", async () => {
      mockSaveBackup.mockRejectedValue("unexpected");
      await startWithData();

      await user.press(saveButton());

      expect(alert).toHaveBeenCalledWith("Backup failed", "Please try again.");
    });
  });

  describe("share", () => {
    it("shares all current categories and events without an extra message", async () => {
      mockShareBackup.mockResolvedValue(true);
      await startWithData();

      await user.press(shareButton());

      expect(mockShareBackup).toHaveBeenCalledTimes(1);
      expect(mockShareBackup).toHaveBeenCalledWith(await getCategories(), await getEvents());
      expect(alert).not.toHaveBeenCalled();
    });

    it("explains when the device cannot share files", async () => {
      mockShareBackup.mockResolvedValue(false);
      await startWithData();

      await user.press(shareButton());

      expect(alert).toHaveBeenCalledWith("Sharing unavailable", "This device cannot share files.");
    });

    it("shows the error if sharing fails", async () => {
      mockShareBackup.mockRejectedValue(new Error("Not enough storage."));
      await startWithData();

      await user.press(shareButton());

      expect(alert).toHaveBeenCalledWith("Backup failed", "Not enough storage.");
    });
  });

  it("backs up the data as it is now, after changes", async () => {
    mockShareBackup.mockResolvedValue(true);
    await startWithData();
    await openTab("Track");
    await record("Hiccups");
    await user.press(screen.getByRole("button", { name: "Undo" }));
    await record("Nose blowing");
    await openTab("Settings");

    await user.press(shareButton());

    const [categories, events] = mockShareBackup.mock.calls[0];
    expect(categories).toHaveLength(4);
    expect(events.map(e => e.categoryName).sort()).toEqual(["Coughing", "Nose blowing", "Sneezing"]);
  });
});

it("switches between tabs", async () => {
  await startApp();
  await openTab("Statistics");
  expect(screen.getByRole("tab", { name: "Statistics" })).toBeSelected();
  expect(screen.getByRole("tab", { name: "Track" })).not.toBeSelected();
  expect(screen.getByRole("header", { name: "By category" })).toBeOnTheScreen();
  await openTab("Settings");
  expect(screen.getByRole("header", { name: "Backup & restore" })).toBeOnTheScreen();
});

describe("when storage fails", () => {
  const failure = new Error("disk I/O error");

  it("explains that the database could not be opened", async () => {
    jest.spyOn(db, "initDatabase").mockRejectedValueOnce(failure);
    await render(<App />);
    await screen.findByRole("tab", { name: "Track" });
    expect(alert).toHaveBeenCalledWith("Database error", "disk I/O error");
  });

  it("asks to record again if saving an event fails", async () => {
    await startApp();
    jest.spyOn(db, "addEvent").mockRejectedValueOnce(failure);
    await record("Sneezing");
    expect(alert).toHaveBeenCalledWith("Could not save", "Please try recording that event again.");
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeOnTheScreen();
  });

  it("points to the History tab if undo fails", async () => {
    await startApp();
    await record("Sneezing");
    jest.spyOn(db, "deleteEvent").mockRejectedValueOnce(failure);
    await user.press(screen.getByRole("button", { name: "Undo" }));
    expect(alert).toHaveBeenCalledWith("Undo failed", "You can delete the event from the History tab.");
    expect(await getEvents()).toHaveLength(1);
  });

  it("reports a failed event delete and keeps the event", async () => {
    await startApp();
    await record("Sneezing");
    await openTab("History");
    jest.spyOn(db, "deleteEvent").mockRejectedValueOnce(failure);
    await user.press(screen.getByRole("button", { name: /^Delete Sneezing event/ }));
    await pressAlertButton("Delete event?", "Delete");
    expect(alert).toHaveBeenCalledWith("Delete failed", "disk I/O error");
    expect(await screen.findByText("1 event")).toBeOnTheScreen();
  });

  it("reports a failed category delete and keeps the category", async () => {
    await startApp();
    jest.spyOn(db, "deleteCategory").mockRejectedValueOnce(failure);
    await user.longPress(screen.getByLabelText(/^Sneezing: 0 today/));
    await pressAlertButton('Delete "Sneezing" category?', "Delete");
    expect(alert).toHaveBeenCalledWith("Delete failed", "disk I/O error");
    expect(screen.getByRole("button", { name: "Record sneezing" })).toBeOnTheScreen();
  });

  it("keeps the editor open if saving a previous event fails", async () => {
    await startApp();
    await user.press(screen.getByRole("button", { name: /Add previous event/ }));
    jest.spyOn(db, "addEvent").mockRejectedValueOnce(failure);
    await user.press(screen.getByRole("button", { name: "Add event" }));
    expect(alert).toHaveBeenCalledWith("Could not save", "disk I/O error");
    expect(screen.getByRole("header", { name: "Add a previous event" })).toBeOnTheScreen();
  });

  it("still applies a theme that could not be remembered", async () => {
    await startApp();
    await openTab("Settings");
    jest.spyOn(db, "setSetting").mockRejectedValueOnce(failure);
    await user.press(screen.getByRole("radio", { name: "Dark" }));
    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
    expect(alert).not.toHaveBeenCalled();
  });
});

it("asks for a category first when adding a previous event with none", async () => {
  await startApp();
  for (const c of await getCategories()) {
    await user.longPress(screen.getByLabelText(new RegExp(`^${c.name}: `)));
    await pressAlertButton(`Delete "${c.name}" category?`, "Delete");
  }
  await user.press(screen.getByRole("button", { name: /Add previous event/ }));
  expect(alert).toHaveBeenCalledWith("No categories", "Add a tracking category first.");
  expect(screen.queryByRole("header", { name: "Add a previous event" })).not.toBeOnTheScreen();
});

it("starts a new day when the application returns to the foreground after midnight", async () => {
  const addListener = jest.spyOn(AppState, "addEventListener");
  await startApp();
  await record("Sneezing");
  expect(screen.getByLabelText("1 event today")).toBeOnTheScreen();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(8, 0, 0, 0);
  jest.spyOn(Date, "now").mockReturnValue(tomorrow.getTime());
  await act(async () => {
    for (const [type, listener] of addListener.mock.calls) {
      if (type === "change") (listener as (state: AppStateStatus) => void)("active");
    }
  });

  expect(screen.getByLabelText("0 events today")).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Sneezing: 0 today\. Last: Yesterday/)).toBeOnTheScreen();
});

describe("exporting a CSV", () => {
  it("exports every event from the History tab, whatever the filter", async () => {
    await startApp();
    await record("Sneezing");
    await record("Coughing");
    await openTab("History");
    await user.press(screen.getByRole("button", { name: "Show only Sneezing" }));
    await user.press(screen.getByRole("button", { name: "Export all events as CSV" }));
    expect(mockExportCsv).toHaveBeenCalledTimes(1);
    expect(mockExportCsv.mock.calls[0][0].map(e => e.categoryName).sort()).toEqual(["Coughing", "Sneezing"]);
  });

  it("exports every event from the Settings tab", async () => {
    await startApp();
    await record("Hiccups");
    await openTab("Settings");
    await user.press(screen.getByRole("button", { name: "Export CSV" }));
    expect(mockExportCsv).toHaveBeenCalledTimes(1);
    expect(mockExportCsv.mock.calls[0][0].map(e => e.categoryName)).toEqual(["Hiccups"]);
  });
});
