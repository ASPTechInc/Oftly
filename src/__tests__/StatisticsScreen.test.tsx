// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { render, screen } from "@testing-library/react-native";
import { at, makeCategory, makeEvent, newestFirst } from "../../test/fixtures";
import { StatisticsScreen } from "../screens/StatisticsScreen";
import { computeStats } from "../statistics";
import { TrackEvent } from "../types";

const sneezing = makeCategory({ id: 1, name: "Sneezing", emoji: "🤧", isDefault: 1 });
const yawning = makeCategory({ id: 5, name: "Yawning", emoji: "🥱", isDefault: 0 });
const NOW = at(2026, 12, 13, 15);

async function renderStats(events: TrackEvent[]) {
  const statistics = computeStats(newestFirst(events), NOW);
  await render(<StatisticsScreen categories={[sneezing, yawning]} statistics={statistics} />);
  return { statistics };
}

const events = [
  makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 13, 8) }),
  makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 13, 9) }),
  makeEvent({ categoryId: 5, occurredAt: at(2026, 12, 13, 10) }),
  makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 11, 10) }),
  makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 7, 10) }),
  makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 1, 10) }), // older than 7 days
];

it("shows today's total and the 7-day daily average", async () => {
  await renderStats(events);
  expect(screen.getByLabelText("Events today: 3")).toHaveTextContent("Events today3");
  // 5 events in the last 7 days / 7 = 0.71…
  expect(screen.getByLabelText("Daily average over 7 days: 0.7")).toBeOnTheScreen();
});

it("breaks today and this week down by category", async () => {
  await renderStats(events);
  expect(screen.getByLabelText("Sneezing: 2 today, 2 this week")).toBeOnTheScreen();
  expect(screen.getByLabelText("Yawning: 1 today, 1 this week")).toBeOnTheScreen();
});

it("lists this week from Sunday with singular and plural labels", async () => {
  const { statistics } = await renderStats([
    ...events,
    makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 15, 10) }), // Tuesday this week
  ]);
  const [sun, , tue, , , , sat] = statistics.week;
  expect(new Date(sun.start).getDay()).toBe(0);
  expect(screen.getByLabelText(`${sun.label}: 3 events`)).toBeOnTheScreen();
  expect(screen.getByLabelText(`${tue.label}: 1 event`)).toBeOnTheScreen();
  expect(screen.getByLabelText(`${sat.label}: 0 events`)).toBeOnTheScreen();
  expect(screen.getAllByLabelText(/: \d+ events?$/)).toHaveLength(7);
});

it("shows zeros without errors when nothing is recorded", async () => {
  await renderStats([]);
  expect(screen.getByLabelText("Events today: 0")).toBeOnTheScreen();
  expect(screen.getByLabelText("Daily average over 7 days: 0.0")).toBeOnTheScreen();
  expect(screen.getByLabelText("Sneezing: 0 today, 0 this week")).toBeOnTheScreen();
});
