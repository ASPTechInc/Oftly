// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

export const DAY_MS = 86400000;

export function dayStart(timestamp: number) {
  const d = new Date(timestamp);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Local midnight `days` calendar days after the day containing `timestamp` (negative for
 * earlier days). Use this instead of adding DAY_MS: days on which the clocks change are 23
 * or 25 hours long.
 */
export function addDays(timestamp: number, days: number) {
  const d = new Date(dayStart(timestamp));
  d.setDate(d.getDate() + days);
  return d.getTime();
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad2 = (n: number) => String(n).padStart(2, "0");

// Dates and times are built by hand, not with toLocaleString, so they read the same on every
// phone whatever its language setting, and don't vary between Android/ICU versions (which
// differ on "Sep" or "Sept" and on the space before AM/PM).

/** 12-hour clock in local time, e.g. "2:33:38 PM". */
export function formatTime(timestamp: number) {
  const d = new Date(timestamp);
  const hours = d.getHours();
  return `${hours % 12 || 12}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())} ${hours < 12 ? "AM" : "PM"}`;
}

/** Day, short month and year in local time, e.g. "13 Dec, 2026". */
export function formatDate(timestamp: number) {
  const d = new Date(timestamp);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${d.getFullYear()}`;
}

export function formatRelativeDay(timestamp: number, now: number) {
  /** "Today · 2:02:10 PM", "Yesterday · …", or "13 Dec, 2026 · 2:02:10 PM". */
  const today = dayStart(now);
  if (timestamp >= today) return `Today · ${formatTime(timestamp)}`;
  if (timestamp >= addDays(today, -1)) return `Yesterday · ${formatTime(timestamp)}`;
  return `${formatDate(timestamp)} · ${formatTime(timestamp)}`;
}

export function formatLongDate(ms: number): string {
  /** e.g. "Sunday 13th December, 2026" */
  const d = new Date(ms);
  const day = d.getDate();
  const suffix =
    day % 10 === 1 && day !== 11
      ? "st"
      : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
          ? "rd"
          : "th";
  const weekday = d.toLocaleDateString("en-GB", { weekday: "long" });
  const month = d.toLocaleDateString("en-GB", { month: "long" });
  return `${weekday} ${day}${suffix} ${month}, ${d.getFullYear()}`;
}

export function duration(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  if (minutes) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

/** Minute-resolution "x ago" label (the clock only ticks every 30s). */
export function ago(ms: number) {
  if (ms < 60000) return "just now";
  return `${duration(ms - (ms % 60000)).replace(/ 0s$/, "")} ago`;
}

export function errorMessage(e: unknown, fallback: string) {
  return e instanceof Error && e.message ? e.message : fallback;
}
