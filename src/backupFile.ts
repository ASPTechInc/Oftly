// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { Backup, buildBackup } from "./backup";
import { buildBackupDatabase, readBackupDatabase } from "./backupDb";
import { exportBaseName, saveFileToDevice, shareFile } from "./files";
import { Category, TrackEvent } from "./types";

// Android has no standard MIME type for .db files. With octet-stream it keeps the file name
// we give, including the .db extension.
const MIME = "application/octet-stream";

const backupFileName = () => `${exportBaseName("backup")}.db`;

/** The backup as a SQLite database file, Base64-encoded for writing. */
async function backupBase64(categories: Category[], events: TrackEvent[]) {
  return bytesToBase64(await buildBackupDatabase(buildBackup(categories, events)));
}

/** Saves a full backup into a folder the user picks. Returns false if cancelled. */
export async function saveBackupToDevice(categories: Category[], events: TrackEvent[]) {
  return saveFileToDevice(backupFileName(), await backupBase64(categories, events), MIME, "base64");
}

/** Shares a full backup through the system share sheet. Returns false if sharing is unavailable. */
export async function shareBackup(categories: Category[], events: TrackEvent[]) {
  return shareFile(backupFileName(), await backupBase64(categories, events), MIME, "Share Oftly backup", "base64");
}

/**
 * Lets the user pick a backup file and returns it parsed and validated, or null if
 * they cancelled. Throws an Error with a user-facing message for invalid files.
 */
export async function pickBackup(): Promise<Backup | null> {
  // File managers label .db files inconsistently, so accept any file and recognise it by
  // its contents.
  const result = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true, multiple: false });
  if (result.canceled || !result.assets.length) return null;
  const uri = result.assets[0].uri;
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
    return await readBackupDatabase(base64ToBytes(base64));
  } finally {
    // Remove the temporary copy the picker made.
    FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
  }
}

export function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + CHUNK)));
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
