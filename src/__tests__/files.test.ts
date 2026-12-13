// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { clearOldExports, exportBaseName, saveFileToDevice, shareFile } from "../files";

jest.mock("expo-file-system/legacy", () => ({
  cacheDirectory: "file:///cache/",
  EncodingType: { UTF8: "utf8" },
  readDirectoryAsync: jest.fn(),
  deleteAsync: jest.fn(),
  writeAsStringAsync: jest.fn(),
  StorageAccessFramework: {
    requestDirectoryPermissionsAsync: jest.fn(),
    createFileAsync: jest.fn(),
  },
}));

jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

const fs = jest.mocked(FileSystem);
const sharing = jest.mocked(Sharing);

beforeEach(() => {
  jest.clearAllMocks();
  fs.readDirectoryAsync.mockResolvedValue([]);
  fs.deleteAsync.mockResolvedValue();
  fs.writeAsStringAsync.mockResolvedValue();
});

describe("exportBaseName", () => {
  it("adds a zero-padded local date", () => {
    expect(exportBaseName("backup", new Date(2026, 0, 5, 23, 59))).toBe("oftly-backup-2026-01-05");
    expect(exportBaseName("export", new Date(2026, 11, 31))).toBe("oftly-export-2026-12-31");
  });
});

describe("clearOldExports", () => {
  it("deletes only Oftly export files from the cache", async () => {
    fs.readDirectoryAsync.mockResolvedValue([
      "oftly-backup-2026-01-01.json",
      "oftly-export-x.csv",
      "other.txt",
      "Oftly.db",
    ]);
    await clearOldExports();
    expect(fs.deleteAsync).toHaveBeenCalledTimes(2);
    expect(fs.deleteAsync).toHaveBeenCalledWith("file:///cache/oftly-backup-2026-01-01.json", { idempotent: true });
    expect(fs.deleteAsync).toHaveBeenCalledWith("file:///cache/oftly-export-x.csv", { idempotent: true });
  });

  it("ignores errors", async () => {
    fs.readDirectoryAsync.mockRejectedValue(new Error("no cache"));
    await expect(clearOldExports()).resolves.toBeUndefined();
  });
});

describe("shareFile", () => {
  it("returns false and writes nothing when sharing is unavailable", async () => {
    sharing.isAvailableAsync.mockResolvedValue(false);
    await expect(shareFile("a.csv", "x", "text/csv", "Title")).resolves.toBe(false);
    expect(fs.writeAsStringAsync).not.toHaveBeenCalled();
    expect(sharing.shareAsync).not.toHaveBeenCalled();
  });

  it("clears old exports, writes the file to the cache and shares it", async () => {
    sharing.isAvailableAsync.mockResolvedValue(true);
    fs.readDirectoryAsync.mockResolvedValue(["oftly-old.csv"]);

    await expect(shareFile("oftly-new.csv", "a,b", "text/csv", "Title")).resolves.toBe(true);

    expect(fs.deleteAsync).toHaveBeenCalledWith("file:///cache/oftly-old.csv", { idempotent: true });
    expect(fs.writeAsStringAsync).toHaveBeenCalledWith("file:///cache/oftly-new.csv", "a,b", { encoding: "utf8" });
    expect(sharing.shareAsync).toHaveBeenCalledWith("file:///cache/oftly-new.csv", {
      mimeType: "text/csv",
      dialogTitle: "Title",
    });
    // Old files are cleared before the new one is written, so the new one survives.
    expect(fs.deleteAsync.mock.invocationCallOrder[0]).toBeLessThan(fs.writeAsStringAsync.mock.invocationCallOrder[0]);
  });
});

describe("saveFileToDevice", () => {
  const saf = fs.StorageAccessFramework as jest.Mocked<typeof FileSystem.StorageAccessFramework>;

  it("returns false if the user cancels the folder picker", async () => {
    saf.requestDirectoryPermissionsAsync.mockResolvedValue({ granted: false });
    await expect(saveFileToDevice("oftly-backup", "{}", "application/json")).resolves.toBe(false);
    expect(saf.createFileAsync).not.toHaveBeenCalled();
  });

  it("creates the file in the chosen folder and writes to it", async () => {
    saf.requestDirectoryPermissionsAsync.mockResolvedValue({ granted: true, directoryUri: "content://dir" });
    saf.createFileAsync.mockResolvedValue("content://dir/oftly-backup.json");

    await expect(saveFileToDevice("oftly-backup", "{}", "application/json")).resolves.toBe(true);

    expect(saf.createFileAsync).toHaveBeenCalledWith("content://dir", "oftly-backup", "application/json");
    expect(fs.writeAsStringAsync).toHaveBeenCalledWith("content://dir/oftly-backup.json", "{}", { encoding: "utf8" });
  });
});
