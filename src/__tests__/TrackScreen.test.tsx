// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { fireEvent, render, screen, userEvent } from "@testing-library/react-native";
import { at, makeCategory, makeEvent, newestFirst } from "../../test/fixtures";
import { formatTime } from "../format";
import { TrackScreen } from "../screens/TrackScreen";
import { computeStats } from "../statistics";
import { TrackEvent } from "../types";

const sneezing = makeCategory({ id: 1, name: "Sneezing", emoji: "🤧", isDefault: 1 });
const yawning = makeCategory({ id: 5, name: "Yawning", emoji: "🥱", isDefault: 0 });
const NOW = at(2026, 12, 13, 15); // Sunday 13 December 2026, 15:00

async function renderTrack(events: TrackEvent[] = [], props: Partial<React.ComponentProps<typeof TrackScreen>> = {}) {
  const handlers = {
    onNoteChange: jest.fn(),
    onRecord: jest.fn(),
    onLongPressCategory: jest.fn(),
    onAddCategory: jest.fn(),
    onAddPastEvent: jest.fn(),
  };
  await render(
    <TrackScreen
      categories={[sneezing, yawning]}
      statistics={computeStats(newestFirst(events), NOW)}
      now={NOW}
      note=""
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

it("shows today's date and total", async () => {
  await renderTrack([
    makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 13, 9) }),
    makeEvent({ categoryId: 5, occurredAt: at(2026, 12, 13, 10) }),
    makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 12, 10) }), // yesterday
  ]);
  expect(screen.getByRole("header", { name: "Today's overview" })).toBeOnTheScreen();
  expect(screen.getByText("Sunday 13th December, 2026")).toBeOnTheScreen();
  expect(screen.getByLabelText("2 events today")).toHaveTextContent("2 events");
});

it("uses the singular for one event", async () => {
  await renderTrack([makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 13, 9) })]);
  expect(screen.getByLabelText("1 event today")).toHaveTextContent("1 event");
});

it("shows each category's count today and when it last happened", async () => {
  const last = at(2026, 12, 13, 14, 50);
  await renderTrack([
    makeEvent({ categoryId: 1, occurredAt: at(2026, 12, 13, 8) }),
    makeEvent({ categoryId: 1, occurredAt: last }),
  ]);
  expect(screen.getByLabelText(`Sneezing: 2 today. Last: Today · ${formatTime(last)} (10m ago)`)).toBeOnTheScreen();
  expect(screen.getByLabelText("Yawning: 0 today. Last: Not recorded yet")).toBeOnTheScreen();
});

it("records an event for the pressed category", async () => {
  const user = userEvent.setup();
  const { onRecord } = await renderTrack();
  await user.press(screen.getByRole("button", { name: "Record yawning" }));
  expect(onRecord).toHaveBeenCalledWith(yawning);
});

it("passes note changes up", async () => {
  const { onNoteChange } = await renderTrack([], { note: "dusty" });
  const input = screen.getByLabelText("Optional note for next event");
  expect(input).toHaveDisplayValue("dusty");
  await fireEvent.changeText(input, "dusty room");
  expect(onNoteChange).toHaveBeenCalledWith("dusty room");
});

it("asks to delete a category on long press", async () => {
  const user = userEvent.setup();
  const { onLongPressCategory } = await renderTrack();
  await user.longPress(screen.getByLabelText(/^Yawning: /));
  expect(onLongPressCategory).toHaveBeenCalledWith(yawning);
});

it("offers a screen-reader delete action for every category, starter ones included", async () => {
  const { onLongPressCategory } = await renderTrack();
  const custom = screen.getByLabelText(/^Yawning: /);
  const starter = screen.getByLabelText(/^Sneezing: /);

  expect(custom.props.accessibilityActions).toEqual([{ name: "longpress", label: "Delete category" }]);
  expect(starter.props.accessibilityActions).toEqual([{ name: "longpress", label: "Delete category" }]);

  await fireEvent(starter, "accessibilityAction", { nativeEvent: { actionName: "longpress" } });
  expect(onLongPressCategory).toHaveBeenCalledWith(sneezing);
});

it("opens the previous event and new category forms", async () => {
  const user = userEvent.setup();
  const { onAddPastEvent, onAddCategory } = await renderTrack();
  await user.press(screen.getByRole("button", { name: /Add previous event/ }));
  await user.press(screen.getByRole("button", { name: /New category/ }));
  expect(onAddPastEvent).toHaveBeenCalledTimes(1);
  expect(onAddCategory).toHaveBeenCalledTimes(1);
});

it("shows and hides the instructions from the info button", async () => {
  const user = userEvent.setup();
  await renderTrack();
  expect(screen.queryByText(/Long-press a category to delete it/)).toBeNull();

  await user.press(screen.getByRole("button", { name: "Show how to use Oftly" }));
  expect(screen.getByText(/Tap a category's record button immediately after an occurrence/)).toBeOnTheScreen();

  await user.press(screen.getByRole("button", { name: "Hide how to use Oftly" }));
  expect(screen.queryByText(/Long-press a category to delete it/)).toBeNull();
});
