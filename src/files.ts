// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

const EXPORT_PREFIX = "oftly-";

/** How a file's contents string is written: as text or as Base64-encoded bytes. */
export type FileEncoding = "utf8" | "base64";
const writeOptions = (encoding: FileEncoding) => ({
  encoding: encoding === "base64" ? FileSystem.EncodingType.Base64 : FileSystem.EncodingType.UTF8,
});

/** Dated file name, e.g. "oftly-backup-2026-12-10". */
export function exportBaseName(kind: string, now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${EXPORT_PREFIX}${kind}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Deletes earlier export files from the application's cache so copies of the user's data
 * do not pile up there. Best effort: failures are ignored.
 */
export async function clearOldExports() {
  const dir = FileSystem.cacheDirectory;
  if (!dir) return;
  try {
    const names = await FileSystem.readDirectoryAsync(dir);
    await Promise.all(
      names.filter(n => n.startsWith(EXPORT_PREFIX)).map(n => FileSystem.deleteAsync(dir + n, { idempotent: true })),
    );
  } catch {
    // Nothing to clean up or the cache is unavailable.
  }
}

/** Writes a temporary file and opens the system share sheet. Returns false if sharing is unavailable. */
export async function shareFile(
  fileName: string,
  contents: string,
  mimeType: string,
  dialogTitle: string,
  encoding: FileEncoding = "utf8",
) {
  if (!(await Sharing.isAvailableAsync())) return false;
  await clearOldExports();
  const path = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(path, contents, writeOptions(encoding));
  await Sharing.shareAsync(path, { mimeType, dialogTitle });
  return true;
}

/** Whether files can be saved straight into a folder the user picks (Android only). */
export const canSaveToDevice = Platform.OS === "android";

/**
 * Asks the user to pick a folder (Android Storage Access Framework) and saves the file there.
 * No storage permission is needed. Returns false if the user cancelled.
 */
export async function saveFileToDevice(
  baseName: string,
  contents: string,
  mimeType: string,
  encoding: FileEncoding = "utf8",
) {
  const saf = FileSystem.StorageAccessFramework;
  const perm = await saf.requestDirectoryPermissionsAsync();
  if (!perm.granted) return false;
  // Android adds the extension that matches the MIME type. For application/octet-stream it
  // adds none, so include the extension in baseName.
  const uri = await saf.createFileAsync(perm.directoryUri, baseName, mimeType);
  await FileSystem.writeAsStringAsync(uri, contents, writeOptions(encoding));
  return true;
}
