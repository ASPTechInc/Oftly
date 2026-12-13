// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { Alert } from "react-native";
import { at, makeEvent } from "../../test/fixtures";
import { exportCsv, eventsToCsv } from "../exportCsv";
import { shareFile } from "../files";
import { formatDate, formatTime } from "../format";

jest.mock("../files", () => ({
  ...jest.requireActual("../files"),
  shareFile: jest.fn(),
}));

const mockShare = shareFile as jest.MockedFunction<typeof shareFile>;

describe("eventsToCsv", () => {
  it("writes only the header when there are no events", () => {
    expect(eventsToCsv([])).toBe("Timestamp,Date,Time,Category,Note");
  });

  it("writes one quoted row per event, oldest first", () => {
    const early = at(2026, 6, 15, 8, 0, 5);
    const late = at(2026, 6, 15, 9, 30);
    const csv = eventsToCsv([
      makeEvent({ categoryName: "Coughing", occurredAt: late, note: "dry" }),
      makeEvent({ categoryName: "Sneezing", occurredAt: early }),
    ]);
    expect(csv.split("\n")).toEqual([
      "Timestamp,Date,Time,Category,Note",
      `"${new Date(early).toISOString()}","${formatDate(early)}","${formatTime(early)}","Sneezing",""`,
      `"${new Date(late).toISOString()}","${formatDate(late)}","${formatTime(late)}","Coughing","dry"`,
    ]);
  });

  it("escapes quotes and keeps commas and line breaks inside the quoted field", () => {
    const csv = eventsToCsv([
      makeEvent({ categoryName: 'My "special" one', occurredAt: 1000, note: 'said "achoo", then\nsat down' }),
    ]);
    expect(csv).toContain('"My ""special"" one"');
    expect(csv.endsWith('"said ""achoo"", then\nsat down"')).toBe(true);
  });
});

describe("exportCsv", () => {
  const events = [makeEvent({ occurredAt: at(2026, 6, 15, 8) })];
  let alert: jest.SpyInstance;

  beforeEach(() => {
    mockShare.mockReset();
    alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  afterEach(() => alert.mockRestore());

  it("tells the user there is nothing to export", async () => {
    await exportCsv([]);
    expect(alert).toHaveBeenCalledWith("Nothing to export", expect.any(String));
    expect(mockShare).not.toHaveBeenCalled();
  });

  it("shares a dated .csv file", async () => {
    mockShare.mockResolvedValue(true);
    await exportCsv(events);
    expect(mockShare).toHaveBeenCalledWith(
      expect.stringMatching(/^oftly-export-\d{4}-\d{2}-\d{2}\.csv$/),
      eventsToCsv(events),
      "text/csv",
      expect.any(String),
    );
    expect(alert).not.toHaveBeenCalled();
  });

  it("explains when the device cannot share files", async () => {
    mockShare.mockResolvedValue(false);
    await exportCsv(events);
    expect(alert).toHaveBeenCalledWith("Sharing unavailable", expect.any(String));
  });

  it("reports a failure instead of throwing", async () => {
    mockShare.mockRejectedValue(new Error("disk full"));
    await expect(exportCsv(events)).resolves.toBeUndefined();
    expect(alert).toHaveBeenCalledWith("Export failed", expect.any(String));
  });
});
