// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { Alert } from "react-native";
import { exportBaseName, shareFile } from "./files";
import { formatDate, formatTime } from "./format";
import { TrackEvent } from "./types";

const quote = (v: string) => `"${v.replace(/"/g, '""')}"`;

export function eventsToCsv(events: TrackEvent[]) {
  const header = "Timestamp,Date,Time,Category,Note";
  const rows = [...events]
    .sort((a, b) => a.occurredAt - b.occurredAt)
    .map(e =>
      [
        quote(new Date(e.occurredAt).toISOString()),
        quote(formatDate(e.occurredAt)),
        quote(formatTime(e.occurredAt)),
        quote(e.categoryName),
        quote(e.note),
      ].join(","),
    );
  return [header, ...rows].join("\n");
}

/** Writes all events to a CSV file (for spreadsheets) and opens the share sheet. Shows alerts on failure. */
export async function exportCsv(events: TrackEvent[]) {
  if (!events.length) {
    Alert.alert("Nothing to export", "Record some events first.");
    return;
  }
  try {
    const shared = await shareFile(
      `${exportBaseName("export")}.csv`,
      eventsToCsv(events),
      "text/csv",
      "Export Oftly records",
    );
    if (!shared) Alert.alert("Sharing unavailable", "This device cannot share files.");
  } catch {
    Alert.alert("Export failed", "Please try again.");
  }
}
