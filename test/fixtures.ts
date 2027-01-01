// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { Category, TrackEvent } from "../src/types";

let nextId = 1;

export function makeEvent(overrides: Partial<TrackEvent> & Pick<TrackEvent, "occurredAt">): TrackEvent {
  return {
    id: nextId++,
    categoryId: 1,
    categoryName: "Sneezing",
    emoji: "🤧",
    icon: null,
    note: "",
    ...overrides,
  };
}

export function makeCategory(overrides: Partial<Category> & Pick<Category, "name">): Category {
  return { id: nextId++, emoji: "📌", icon: null, isDefault: 0, ...overrides };
}

/** Sorts newest first, the order the application (and computeStats) expects. */
export const newestFirst = (events: TrackEvent[]) =>
  [...events].sort((a, b) => b.occurredAt - a.occurredAt || b.id - a.id);

/** A local-time timestamp; months are 1-based for readability. */
export const at = (y: number, month: number, d: number, h = 0, min = 0, s = 0) =>
  new Date(y, month - 1, d, h, min, s).getTime();
