// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Expo config plugin: sets the Android theme's colorAccent.
//
// Native Android UI that Oftly does not draw itself (the date and time picker dialogues and
// system alerts such as "Delete event?") is coloured by the application theme's colorAccent, which
// otherwise falls back to Android's default teal. This sets it to Oftly's coral, using the
// same readable shades as accentText in src/theme.ts: a deeper coral on light dialogues and a
// lighter coral on dark ones.
//
// It runs during `npx expo prebuild`. Keep the colours in step with src/theme.ts.
const { AndroidConfig, withAndroidColors, withAndroidColorsNight, withAndroidStyles } = require("expo/config-plugins");

const COLOR_NAME = "oftlyAccent";
const LIGHT = "#B4441C";
const DARK = "#FF9A73";

const setColor = (colors, value) => AndroidConfig.Colors.assignColorValue(colors, { name: COLOR_NAME, value });

module.exports = function withAccentColor(config) {
  config = withAndroidColors(config, cfg => {
    cfg.modResults = setColor(cfg.modResults, LIGHT);
    return cfg;
  });
  config = withAndroidColorsNight(config, cfg => {
    cfg.modResults = setColor(cfg.modResults, DARK);
    return cfg;
  });
  config = withAndroidStyles(config, cfg => {
    cfg.modResults = AndroidConfig.Styles.assignStylesValue(cfg.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: "colorAccent",
      value: `@color/${COLOR_NAME}`,
    });
    return cfg;
  });
  return config;
};
