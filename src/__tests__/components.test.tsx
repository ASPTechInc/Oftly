// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { Platform } from "react-native";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { act, fireEvent, render, screen, userEvent } from "@testing-library/react-native";
import { at, makeCategory, makeEvent } from "../../test/fixtures";
import { AddCategoryModal } from "../components/AddCategoryModal";
import { CATEGORY_ICON_NAMES } from "../icons";
import { EditorTarget, EventEditorModal } from "../components/EventEditorModal";
import { PrimaryButton } from "../components/PrimaryButton";
import { UndoToast } from "../components/UndoToast";
import { formatDate, formatTime } from "../format";

const MIN = 60_000;
const HOUR = 60 * MIN;

describe("PrimaryButton", () => {
  it("is a button named by its title", async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<PrimaryButton title="Save" onPress={onPress} />);
    await user.press(screen.getByRole("button", { name: "Save" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("UndoToast", () => {
  it("shows the message and an Undo button", async () => {
    const user = userEvent.setup();
    const onUndo = jest.fn();
    await render(<UndoToast label="🤧 Sneezing recorded" onUndo={onUndo} />);
    expect(screen.getByText("🤧 Sneezing recorded")).toBeOnTheScreen();
    await user.press(screen.getByRole("button", { name: "Undo" }));
    expect(onUndo).toHaveBeenCalledTimes(1);
  });
});

describe("AddCategoryModal", () => {
  const renderModal = async (visible = true) => {
    const props = { onClose: jest.fn(), onSave: jest.fn().mockResolvedValue(undefined) };
    const result = await render(<AddCategoryModal visible={visible} {...props} />);
    return { ...props, rerender: (v: boolean) => result.rerender(<AddCategoryModal visible={v} {...props} />) };
  };

  it("is hidden until opened", async () => {
    await renderModal(false);
    expect(screen.queryByRole("header", { name: "New category" })).not.toBeOnTheScreen();
  });

  it("saves the entered name and the default icon", async () => {
    const user = userEvent.setup();
    const { onSave } = await renderModal();
    expect(screen.getByRole("radio", { name: "Circle dot" })).toBeChecked();
    await user.type(screen.getByLabelText("Category name"), "Headaches");
    await user.press(screen.getByRole("button", { name: "Save category" }));
    expect(onSave).toHaveBeenCalledWith("Headaches", "circle-dot");
  });

  it("saves a chosen icon", async () => {
    const user = userEvent.setup();
    const { onSave } = await renderModal();
    await fireEvent.changeText(screen.getByLabelText("Category name"), "Headaches");
    await user.press(screen.getByRole("radio", { name: "Brain" }));
    expect(screen.getByRole("radio", { name: "Brain" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Circle dot" })).not.toBeChecked();
    await user.press(screen.getByRole("button", { name: "Save category" }));
    expect(onSave).toHaveBeenCalledWith("Headaches", "brain");
  });

  it("offers every category icon, with readable names", async () => {
    await renderModal();
    expect(screen.getAllByRole("radio")).toHaveLength(CATEGORY_ICON_NAMES.length);
    expect(screen.getByRole("radio", { name: "Heart pulse" })).toBeOnTheScreen();
  });

  it("limits the name to 40 characters, matching the backup format", async () => {
    await renderModal();
    expect(screen.getByLabelText("Category name").props.maxLength).toBe(40);
  });

  it("closes on Cancel", async () => {
    const user = userEvent.setup();
    const { onClose, onSave } = await renderModal();
    await user.press(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("starts empty each time it is opened", async () => {
    const modal = await renderModal();
    await fireEvent.changeText(screen.getByLabelText("Category name"), "Old text");
    await fireEvent.press(screen.getByRole("radio", { name: "Brain" }));
    await modal.rerender(false);
    await modal.rerender(true);
    expect(screen.getByLabelText("Category name")).toHaveDisplayValue("");
    expect(screen.getByRole("radio", { name: "Circle dot" })).toBeChecked();
  });
});

describe("EventEditorModal", () => {
  const NOW = at(2026, 12, 13, 15);
  const sneezing = makeCategory({ id: 1, name: "Sneezing", emoji: "🤧", isDefault: 1 });
  const coughing = makeCategory({ id: 2, name: "Coughing", emoji: "😷", isDefault: 1 });
  const event = makeEvent({ categoryId: 1, categoryName: "Sneezing", occurredAt: at(2026, 12, 13, 9), note: "pollen" });

  const timeLabel = (ts: number) => `Time: ${formatDate(ts)} at ${formatTime(ts)}`;

  async function renderEditor(target: EditorTarget | null) {
    const props = { onClose: jest.fn(), onSave: jest.fn().mockResolvedValue(undefined) };
    await render(<EventEditorModal target={target} categories={[sneezing, coughing]} {...props} />);
    return props;
  }

  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(NOW);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("is hidden without a target", async () => {
    await renderEditor(null);
    expect(screen.queryByRole("header")).not.toBeOnTheScreen();
  });

  describe("editing an event", () => {
    it("fills in the event's category, time and note", async () => {
      await renderEditor({ kind: "edit", event });
      expect(screen.getByRole("header", { name: "Edit event" })).toBeOnTheScreen();
      expect(screen.getByRole("radio", { name: "Sneezing" })).toBeChecked();
      expect(screen.getByRole("radio", { name: "Coughing" })).not.toBeChecked();
      expect(screen.getByRole("button", { name: timeLabel(event.occurredAt) })).toBeOnTheScreen();
      expect(screen.getByLabelText("Note")).toHaveDisplayValue("pollen");
    });

    it("saves the changed category, time and note", async () => {
      const user = userEvent.setup();
      const { onSave } = await renderEditor({ kind: "edit", event });

      await user.press(screen.getByRole("radio", { name: "Coughing" }));
      expect(screen.getByRole("radio", { name: "Coughing" })).toBeChecked();
      await user.press(screen.getByRole("button", { name: "1 hour earlier" }));
      await user.press(screen.getByRole("button", { name: "10 minutes earlier" }));
      await user.press(screen.getByRole("button", { name: "1 minute later" }));
      await fireEvent.changeText(screen.getByLabelText("Note"), "dust");
      await user.press(screen.getByRole("button", { name: "Save changes" }));

      expect(onSave).toHaveBeenCalledWith({
        categoryId: 2,
        occurredAt: event.occurredAt - HOUR - 10 * MIN + MIN,
        note: "dust",
      });
    });

    it("moves the time by a day", async () => {
      const user = userEvent.setup();
      await renderEditor({ kind: "edit", event });
      await user.press(screen.getByRole("button", { name: "1 day earlier" }));
      expect(screen.getByRole("button", { name: timeLabel(at(2026, 12, 12, 9)) })).toBeOnTheScreen();
    });

    it("never moves the time into the future", async () => {
      const user = userEvent.setup();
      const recent = { ...event, occurredAt: NOW - 20 * MIN };
      const { onSave } = await renderEditor({ kind: "edit", event: recent });
      await user.press(screen.getByRole("button", { name: "1 hour later" }));
      await user.press(screen.getByRole("button", { name: "10 minutes later" }));
      expect(screen.getByRole("button", { name: timeLabel(NOW) })).toBeOnTheScreen();
      await user.press(screen.getByRole("button", { name: "Save changes" }));
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ occurredAt: NOW }));
    });

    it("can reset the time to now", async () => {
      const user = userEvent.setup();
      await renderEditor({ kind: "edit", event });
      await user.press(screen.getByRole("button", { name: "Set to now" }));
      expect(screen.getByRole("button", { name: timeLabel(NOW) })).toBeOnTheScreen();
    });

    it("closes on Cancel without saving", async () => {
      const user = userEvent.setup();
      const { onClose, onSave } = await renderEditor({ kind: "edit", event });
      await user.press(screen.getByRole("button", { name: "Cancel" }));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onSave).not.toHaveBeenCalled();
    });
  });

  describe("adding a previous event", () => {
    it("starts at the current time with the first category and no note", async () => {
      const user = userEvent.setup();
      const { onSave } = await renderEditor({ kind: "add" });
      expect(screen.getByRole("header", { name: "Add a previous event" })).toBeOnTheScreen();
      expect(screen.getByRole("radio", { name: "Sneezing" })).toBeChecked();
      expect(screen.getByLabelText("Note")).toHaveDisplayValue("");
      await user.press(screen.getByRole("button", { name: "Add event" }));
      expect(onSave).toHaveBeenCalledWith({ categoryId: 1, occurredAt: NOW, note: "" });
    });

    it("pre-selects the requested category", async () => {
      await renderEditor({ kind: "add", categoryId: 2 });
      expect(screen.getByRole("radio", { name: "Coughing" })).toBeChecked();
    });
  });

  describe("date and time picker", () => {
    const androidOpen = jest.mocked(DateTimePickerAndroid.open);

    beforeEach(() => androidOpen.mockClear());

    it("shows an inline picker on iOS", async () => {
      const user = userEvent.setup();
      jest.replaceProperty(Platform, "OS", "ios");
      await renderEditor({ kind: "edit", event });
      expect(screen.queryByTestId("inline-date-time-picker")).not.toBeOnTheScreen();
      await user.press(screen.getByRole("button", { name: timeLabel(event.occurredAt) }));
      expect(screen.getByTestId("inline-date-time-picker")).toBeOnTheScreen();
    });

    it("sets the time picked in the iOS inline picker", async () => {
      const user = userEvent.setup();
      jest.replaceProperty(Platform, "OS", "ios");
      const { onSave } = await renderEditor({ kind: "edit", event });
      await user.press(screen.getByRole("button", { name: timeLabel(event.occurredAt) }));

      const picked = new Date(at(2026, 12, 11, 7, 15));
      await fireEvent(screen.getByTestId("inline-date-time-picker"), "valueChange", { nativeEvent: {} }, picked);

      expect(screen.getByRole("button", { name: timeLabel(picked.getTime()) })).toBeOnTheScreen();
      await user.press(screen.getByRole("button", { name: "Save changes" }));
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ occurredAt: picked.getTime() }));
    });

    it("caps a future time picked in the iOS inline picker at now", async () => {
      const user = userEvent.setup();
      jest.replaceProperty(Platform, "OS", "ios");
      await renderEditor({ kind: "edit", event });
      await user.press(screen.getByRole("button", { name: timeLabel(event.occurredAt) }));

      await fireEvent(
        screen.getByTestId("inline-date-time-picker"),
        "valueChange",
        { nativeEvent: {} },
        new Date(NOW + 3 * 3600_000),
      );

      expect(screen.getByRole("button", { name: timeLabel(NOW) })).toBeOnTheScreen();
    });

    it("caps a future time picked in the Android dialogues at now", async () => {
      const user = userEvent.setup();
      jest.replaceProperty(Platform, "OS", "android");
      await renderEditor({ kind: "edit", event });
      await user.press(screen.getByRole("button", { name: timeLabel(event.occurredAt) }));

      const today = new Date(NOW);
      await act(async () =>
        androidOpen.mock.calls[0][0].onValueChange?.({ nativeEvent: { timestamp: NOW, utcOffset: 0 } }, today),
      );
      const later = new Date(NOW + 2 * 3600_000);
      await act(async () =>
        androidOpen.mock.calls[1][0].onValueChange?.(
          { nativeEvent: { timestamp: later.getTime(), utcOffset: 0 } },
          later,
        ),
      );

      expect(screen.getByRole("button", { name: timeLabel(NOW) })).toBeOnTheScreen();
    });

    it("asks for a date and then a time on Android", async () => {
      const user = userEvent.setup();
      jest.replaceProperty(Platform, "OS", "android");
      await renderEditor({ kind: "edit", event });
      await user.press(screen.getByRole("button", { name: timeLabel(event.occurredAt) }));

      const dateDialog = androidOpen.mock.calls[0][0];
      expect(dateDialog).toMatchObject({ mode: "date", value: new Date(event.occurredAt) });
      const picked = new Date(at(2026, 12, 10, 9));
      await act(async () =>
        dateDialog.onValueChange?.({ nativeEvent: { timestamp: picked.getTime(), utcOffset: 0 } }, picked),
      );

      const timeDialog = androidOpen.mock.calls[1][0];
      expect(timeDialog).toMatchObject({ mode: "time", value: picked });
      const pickedTime = new Date(at(2026, 12, 10, 18, 45));
      await act(async () =>
        timeDialog.onValueChange?.({ nativeEvent: { timestamp: pickedTime.getTime(), utcOffset: 0 } }, pickedTime),
      );

      expect(screen.getByRole("button", { name: timeLabel(pickedTime.getTime()) })).toBeOnTheScreen();
    });

    it("keeps the time if the Android date dialogue is dismissed", async () => {
      const user = userEvent.setup();
      jest.replaceProperty(Platform, "OS", "android");
      await renderEditor({ kind: "edit", event });
      await user.press(screen.getByRole("button", { name: timeLabel(event.occurredAt) }));

      await act(async () => androidOpen.mock.calls[0][0].onDismiss?.());

      expect(androidOpen).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("button", { name: timeLabel(event.occurredAt) })).toBeOnTheScreen();
    });
  });
});
