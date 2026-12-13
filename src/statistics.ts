// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { addDays, dayStart } from "./format";
import { TrackEvent } from "./types";

export type DayTotal = { start: number; label: string; total: number };

export type Statistics = {
  todayTotal: number;
  todayCount: Map<number, number>; // categoryId -> events today
  lastAt: Map<number, number>; // categoryId -> latest occurredAt
  intervalById: Map<number, number>; // eventId -> ms since previous event in same category
  week: DayTotal[]; // current calendar week, Sunday -> Saturday
  weekTotal: number;
  weekTotals: Map<number, number>; // categoryId -> events this week
  last7Total: number; // events in the rolling 7 days ending today
};

/** Computes every derived number in one pass. `events` must be sorted newest first. */
export function computeStats(events: TrackEvent[], now: number): Statistics {
  const todayStart = dayStart(now);
  const tomorrowStart = addDays(todayStart, 1);
  const todayCount = new Map<number, number>();
  const lastAt = new Map<number, number>();
  const intervalById = new Map<number, number>();
  let todayTotal = 0;

  const prevByCat = new Map<number, number>();
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    const prev = prevByCat.get(e.categoryId);
    if (prev !== undefined) intervalById.set(e.id, e.occurredAt - prev);
    prevByCat.set(e.categoryId, e.occurredAt);
    lastAt.set(e.categoryId, e.occurredAt);
    if (e.occurredAt >= todayStart && e.occurredAt < tomorrowStart) {
      todayTotal++;
      todayCount.set(e.categoryId, (todayCount.get(e.categoryId) ?? 0) + 1);
    }
  }

  const last7Start = addDays(todayStart, -6);
  let last7Total = 0;
  for (const e of events) {
    if (e.occurredAt < last7Start) break; // newest first, so the rest are older
    if (e.occurredAt < tomorrowStart) last7Total++;
  }

  const weekStart = addDays(todayStart, -new Date(todayStart).getDay()); // Sunday
  const weekEnd = addDays(weekStart, 7);
  const week: DayTotal[] = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(addDays(weekStart, i));
    return {
      start: date.getTime(),
      label: date.toLocaleDateString([], { weekday: "short", day: "numeric" }),
      total: 0,
    };
  });
  const weekTotals = new Map<number, number>();
  for (const e of events) {
    if (e.occurredAt >= weekEnd) continue;
    if (e.occurredAt < weekStart) break; // newest first, so the rest are older
    let idx = 6;
    while (idx > 0 && e.occurredAt < week[idx].start) idx--;
    week[idx].total++;
    weekTotals.set(e.categoryId, (weekTotals.get(e.categoryId) ?? 0) + 1);
  }
  const weekTotal = week.reduce((s, d) => s + d.total, 0);

  return { todayTotal, todayCount, lastAt, intervalById, week, weekTotal, weekTotals, last7Total };
}
