// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { at, makeCategory, makeEvent, newestFirst } from "../../test/fixtures";
import { formatDate, formatTime } from "../format";
import { HistoryScreen } from "../screens/HistoryScreen";
import { computeStats } from "../statistics";
import { TrackEvent } from "../types";

const sneezing = makeCategory({ id: 1, name: "Sneezing", emoji: "🤧", isDefault: 1 });
const yawning = makeCategory({ id: 5, name: "Yawning", emoji: "🥱", isDefault: 0 });
const NOW = at(2026, 12, 13, 15);

const first = makeEvent({ categoryId: 1, categoryName: "Sneezing", occurredAt: at(2026, 12, 13, 8) });
const second = makeEvent({ categoryId: 1, categoryName: "Sneezing", occurredAt: at(2026, 12, 13, 9), note: "pollen" });
const yawn = makeEvent({ categoryId: 5, categoryName: "Yawning", emoji: "🥱", occurredAt: at(2026, 12, 13, 10) });
const ALL = newestFirst([first, second, yawn]);

const when = (e: TrackEvent) => `${formatDate(e.occurredAt)} at ${formatTime(e.occurredAt)}`;

async function renderHistory(events: TrackEvent[] = ALL, filter: number | null = null) {
  const handlers = {
    onFilterChange: jest.fn(),
    onOpenEvent: jest.fn(),
    onDeleteEvent: jest.fn(),
    onAddPastEvent: jest.fn(),
    onExport: jest.fn(),
  };
  await render(
    <HistoryScreen
      events={events}
      categories={[sneezing, yawning]}
      statistics={computeStats(events, NOW)}
      filter={filter}
      {...handlers}
    />,
  );
  return handlers;
}

it("lists every event with its count", async () => {
  await renderHistory();
  expect(screen.getByText("3 events")).toBeOnTheScreen();
  expect(screen.getAllByRole("button", { name: /^(Sneezing|Yawning), / })).toHaveLength(3);
});

it("uses the singular for one event", async () => {
  await renderHistory([first]);
  expect(screen.getByText("1 event")).toBeOnTheScreen();
});

it("shows a hint when there are no events", async () => {
  await renderHistory([]);
  expect(screen.getByText("0 events")).toBeOnTheScreen();
  expect(screen.getByText(/No events yet/)).toBeOnTheScreen();
});

it("shows notes and the interval from the previous event in the same category", async () => {
  await renderHistory();
  expect(screen.getByText("pollen")).toBeOnTheScreen();
  expect(screen.getByText("Interval from previous: 1h 0m")).toBeOnTheScreen();
  expect(
    screen.getByRole("button", {
      name: `Sneezing, ${when(second)}. Note: pollen. Interval from previous: 1h 0m`,
    }),
  ).toBeOnTheScreen();
  // The first event in each category has no interval.
  expect(screen.getByRole("button", { name: `Sneezing, ${when(first)}` })).toBeOnTheScreen();
});

it("opens an event when its row is pressed", async () => {
  const user = userEvent.setup();
  const { onOpenEvent, onDeleteEvent } = await renderHistory();
  await user.press(screen.getByRole("button", { name: `Yawning, ${when(yawn)}` }));
  expect(onOpenEvent).toHaveBeenCalledWith(yawn);
  expect(onDeleteEvent).not.toHaveBeenCalled();
});

it("deletes an event without opening it", async () => {
  const user = userEvent.setup();
  const { onOpenEvent, onDeleteEvent } = await renderHistory();
  await user.press(screen.getByRole("button", { name: `Delete Sneezing event, ${when(first)}` }));
  expect(onDeleteEvent).toHaveBeenCalledWith(first);
  expect(onOpenEvent).not.toHaveBeenCalled();
});

describe("sorting", () => {
  const rowOrder = () =>
    screen.getAllByRole("button", { name: /^(Sneezing|Yawning), / }).map(b => b.props.accessibilityLabel as string);

  it("lists newest first by default", async () => {
    await renderHistory();
    expect(rowOrder().map(l => l.split(".")[0])).toEqual(
      [yawn, second, first].map(e => `${e.categoryName}, ${when(e)}`),
    );
  });

  it("toggles between oldest and newest first", async () => {
    const user = userEvent.setup();
    await renderHistory();

    await user.press(screen.getByRole("button", { name: "Sorted newest first. Sort oldest first" }));
    expect(rowOrder().map(l => l.split(".")[0])).toEqual(
      [first, second, yawn].map(e => `${e.categoryName}, ${when(e)}`),
    );

    await user.press(screen.getByRole("button", { name: "Sorted oldest first. Sort newest first" }));
    expect(rowOrder().map(l => l.split(".")[0])).toEqual(
      [yawn, second, first].map(e => `${e.categoryName}, ${when(e)}`),
    );
  });

  it("keeps the chosen order within a category filter", async () => {
    const user = userEvent.setup();
    await renderHistory(ALL, 1);
    await user.press(screen.getByRole("button", { name: "Sorted newest first. Sort oldest first" }));
    expect(rowOrder().map(l => l.split(".")[0])).toEqual([first, second].map(e => `${e.categoryName}, ${when(e)}`));
  });
});

describe("category filter", () => {
  it("offers All plus one chip per category, with All selected by default", async () => {
    await renderHistory();
    expect(screen.getByRole("button", { name: "Show all categories" })).toBeSelected();
    expect(screen.getByRole("button", { name: "Show only Sneezing" })).not.toBeSelected();
    expect(screen.getByRole("button", { name: "Show only Yawning" })).toBeOnTheScreen();
  });

  it("reports the chosen category", async () => {
    const user = userEvent.setup();
    const { onFilterChange } = await renderHistory();
    await user.press(screen.getByRole("button", { name: "Show only Yawning" }));
    expect(onFilterChange).toHaveBeenLastCalledWith(5);
    await user.press(screen.getByRole("button", { name: "Show all categories" }));
    expect(onFilterChange).toHaveBeenLastCalledWith(null);
  });

  it("shows only events in the selected category", async () => {
    await renderHistory(ALL, 1);
    expect(screen.getByText("2 events")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Show only Sneezing" })).toBeSelected();
    expect(screen.queryByRole("button", { name: /^Yawning, / })).not.toBeOnTheScreen();
  });
});

it("adds a previous event and exports", async () => {
  const user = userEvent.setup();
  const { onAddPastEvent, onExport } = await renderHistory();
  await user.press(screen.getByRole("button", { name: "Add a previous event" }));
  await user.press(screen.getByRole("button", { name: "Export all events as CSV" }));
  expect(onAddPastEvent).toHaveBeenCalledTimes(1);
  expect(onExport).toHaveBeenCalledTimes(1);
});
