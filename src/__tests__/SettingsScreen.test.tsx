// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { Linking } from "react-native";
import { render, screen, userEvent } from "@testing-library/react-native";
import appConfig from "../../app.json";
import { SettingsScreen } from "../screens/SettingsScreen";

// "Save to device" is only offered on Android; let each test choose.
let mockCanSaveToDevice = true;
jest.mock("../files", () => ({
  get canSaveToDevice() {
    return mockCanSaveToDevice;
  },
}));

async function renderSettings(eventCount = 12, categoryCount = 4) {
  const handlers = {
    onSaveBackup: jest.fn(),
    onShareBackup: jest.fn(),
    onImportBackup: jest.fn(),
    onExportCsv: jest.fn(),
    onThemeChange: jest.fn(),
  };
  await render(
    <SettingsScreen eventCount={eventCount} categoryCount={categoryCount} themePreference="system" {...handlers} />,
  );
  return handlers;
}

beforeEach(() => {
  mockCanSaveToDevice = true;
});

it("summarises the stored data", async () => {
  await renderSettings(12, 4);
  expect(screen.getByText(/^All 12 events in 4 categories will be saved to a backup file/)).toBeOnTheScreen();
});

it("uses singular words for one event and one category", async () => {
  await renderSettings(1, 1);
  expect(screen.getByText(/^All 1 event in 1 category will be saved to a backup file/)).toBeOnTheScreen();
});

it("runs each backup and export action", async () => {
  const user = userEvent.setup();
  const h = await renderSettings();
  await user.press(screen.getByRole("button", { name: "Export backup" }));
  await user.press(screen.getByRole("button", { name: "Share backup file" }));
  await user.press(screen.getByRole("button", { name: "Import backup" }));
  await user.press(screen.getByRole("button", { name: "Export CSV" }));
  expect(h.onSaveBackup).toHaveBeenCalledTimes(1);
  expect(h.onShareBackup).toHaveBeenCalledTimes(1);
  expect(h.onImportBackup).toHaveBeenCalledTimes(1);
  expect(h.onExportCsv).toHaveBeenCalledTimes(1);
});

it("offers System, Light and Dark themes with System selected by default", async () => {
  const user = userEvent.setup();
  const h = await renderSettings();
  expect(screen.getByRole("radio", { name: "System" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Light" })).not.toBeChecked();
  await user.press(screen.getByRole("radio", { name: "Dark" }));
  expect(h.onThemeChange).toHaveBeenCalledWith("dark");
});

it("hides 'Export backup' where it isn't supported", async () => {
  mockCanSaveToDevice = false;
  await renderSettings();
  expect(screen.queryByRole("button", { name: "Export backup" })).not.toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Share backup file" })).toBeOnTheScreen();
});

it("shows the application version", async () => {
  await renderSettings();
  expect(screen.getByText(`Oftly v${appConfig.expo.version}`)).toBeOnTheScreen();
});

it("opens project links in the browser and ignores failures", async () => {
  const user = userEvent.setup();
  const openURL = jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("no browser"));
  await renderSettings();

  for (const name of ["Source code", "Privacy policy", "Licence", "Report a problem"]) {
    await user.press(screen.getByRole("link", { name }));
  }

  expect(openURL.mock.calls.map(c => c[0])).toEqual([
    "https://github.com/ASPTechInc/Oftly",
    "https://github.com/ASPTechInc/Oftly/blob/main/PRIVACY_POLICY.md",
    "https://github.com/ASPTechInc/Oftly/blob/main/LICENSE",
    "https://github.com/ASPTechInc/Oftly/issues",
  ]);
  openURL.mockRestore();
});
