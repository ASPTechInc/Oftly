// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { Appearance } from "react-native";
import { applyThemePreference, parseThemePreference } from "../theme";

it("falls back to system for missing or unknown values", () => {
  expect(parseThemePreference(null)).toBe("system");
  expect(parseThemePreference("purple")).toBe("system");
  expect(parseThemePreference("dark")).toBe("dark");
  expect(parseThemePreference("light")).toBe("light");
});

it("overrides the colour scheme, or clears the override for system", () => {
  const spy = jest.spyOn(Appearance, "setColorScheme").mockImplementation(() => {});
  applyThemePreference("dark");
  applyThemePreference("light");
  applyThemePreference("system");
  expect(spy.mock.calls).toEqual([["dark"], ["light"], ["unspecified"]]);
  spy.mockRestore();
});
