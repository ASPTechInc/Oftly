// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { at, makeCategory, makeEvent } from "../../test/fixtures";
import { buildBackup } from "../backup";
import { buildBackupDatabase, readBackupDatabase } from "../backupDb";
import { base64ToBytes, bytesToBase64, pickBackup, saveBackupToDevice, shareBackup } from "../backupFile";
import { saveFileToDevice, shareFile } from "../files";

jest.mock("expo-sqlite", () => require("../../test/fakeSqlite"));
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
jest.mock("expo-file-system/legacy", () => ({
  EncodingType: { UTF8: "utf8", Base64: "base64" },
  readAsStringAsync: jest.fn(),
  deleteAsync: jest.fn(),
}));
jest.mock("../files", () => ({
  ...jest.requireActual("../files"),
  shareFile: jest.fn(),
  saveFileToDevice: jest.fn(),
}));

const picker = jest.mocked(DocumentPicker);
const fs = jest.mocked(FileSystem);
const mockShare = jest.mocked(shareFile);
const mockSave = jest.mocked(saveFileToDevice);

const categories = [makeCategory({ name: "Sneezing", emoji: "🤧", isDefault: 1 })];
const events = [makeEvent({ categoryName: "Sneezing", occurredAt: at(2026, 6, 15, 8), note: "hi" })];

const picked = (uri: string) =>
  ({
    canceled: false,
    assets: [{ uri, name: "b.db", mimeType: "application/octet-stream", lastModified: 0 }],
  }) as never;

/** Makes readAsStringAsync return this file's contents, Base64-encoded. */
function pickFile(bytesOrText: Uint8Array | string) {
  const bytes = typeof bytesOrText === "string" ? new TextEncoder().encode(bytesOrText) : bytesOrText;
  fs.readAsStringAsync.mockResolvedValue(bytesToBase64(bytes));
}

beforeEach(() => {
  jest.clearAllMocks();
  fs.deleteAsync.mockResolvedValue();
});

describe("Base64 helpers", () => {
  it("round-trip every byte value, including files larger than one chunk", () => {
    const bytes = new Uint8Array(100_000).map((_, i) => (i * 7) % 256);
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
    expect(bytesToBase64(new TextEncoder().encode("hi"))).toBe("aGk=");
  });
});

describe("saving and sharing backups", () => {
  it("saves a .db backup with a dated name", async () => {
    mockSave.mockResolvedValue(true);
    await expect(saveBackupToDevice(categories, events)).resolves.toBe(true);

    const [name, contents, mime, encoding] = mockSave.mock.calls[0];
    expect(name).toMatch(/^oftly-backup-\d{4}-\d{2}-\d{2}\.db$/);
    expect(mime).toBe("application/octet-stream");
    expect(encoding).toBe("base64");
    const restored = await readBackupDatabase(base64ToBytes(contents));
    expect(restored.categories).toEqual(buildBackup(categories, events).categories);
    expect(restored.events).toEqual(buildBackup(categories, events).events);
  });

  it("shares a .db backup file", async () => {
    mockShare.mockResolvedValue(true);
    await expect(shareBackup(categories, events)).resolves.toBe(true);
    expect(mockShare).toHaveBeenCalledWith(
      expect.stringMatching(/^oftly-backup-\d{4}-\d{2}-\d{2}\.db$/),
      expect.any(String),
      "application/octet-stream",
      expect.any(String),
      "base64",
    );
  });
});

describe("pickBackup", () => {
  it("returns null if the user cancels", async () => {
    picker.getDocumentAsync.mockResolvedValue({ canceled: true, assets: null });
    await expect(pickBackup()).resolves.toBeNull();
    expect(fs.readAsStringAsync).not.toHaveBeenCalled();
  });

  it("accepts any file type, since file managers label .db files inconsistently", async () => {
    picker.getDocumentAsync.mockResolvedValue({ canceled: true, assets: null });
    await pickBackup();
    expect(picker.getDocumentAsync).toHaveBeenCalledWith(expect.objectContaining({ type: "*/*", multiple: false }));
  });

  it("reads a .db backup, then deletes the temporary copy", async () => {
    const backup = buildBackup(categories, events);
    picker.getDocumentAsync.mockResolvedValue(picked("file:///cache/picked.db"));
    pickFile(await buildBackupDatabase(backup));

    const result = await pickBackup();
    expect(result?.categories).toEqual(backup.categories);
    expect(result?.events).toEqual(backup.events);
    expect(fs.readAsStringAsync).toHaveBeenCalledWith("file:///cache/picked.db", { encoding: "base64" });
    expect(fs.deleteAsync).toHaveBeenCalledWith("file:///cache/picked.db", { idempotent: true });
  });

  it("rejects a JSON file, even one shaped like a backup", async () => {
    picker.getDocumentAsync.mockResolvedValue(picked("file:///cache/old.json"));
    pickFile(JSON.stringify(buildBackup(categories, events)));

    await expect(pickBackup()).rejects.toThrow(/not a Oftly backup/);
  });

  it("throws a user-facing error for an invalid file and still deletes the temporary copy", async () => {
    picker.getDocumentAsync.mockResolvedValue(picked("file:///cache/photo.jpg"));
    pickFile("ÿØ not a backup");

    await expect(pickBackup()).rejects.toThrow(/not a Oftly backup/);
    expect(fs.deleteAsync).toHaveBeenCalledWith("file:///cache/photo.jpg", { idempotent: true });
  });

  it("does not fail if deleting the temporary copy fails", async () => {
    picker.getDocumentAsync.mockResolvedValue(picked("file:///cache/picked.db"));
    pickFile(await buildBackupDatabase(buildBackup(categories, events)));
    fs.deleteAsync.mockRejectedValue(new Error("gone"));

    await expect(pickBackup()).resolves.not.toBeNull();
  });
});
