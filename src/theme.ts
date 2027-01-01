// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type Palette = {
  bg: string;
  card: string;
  ink: string;
  muted: string;
  placeholder: string;
  accent: string; // filled buttons, bars, hero card
  onAccent: string; // text on accent
  onAccentMuted: string;
  accentText: string; // accent-coloured text on card/bg
  pale: string; // soft accent surface (secondary buttons, pills)
  line: string;
  track: string;
  segment: string;
  inputBg: string;
  shade: string;
  toastBg: string;
  toastText: string;
  toastAction: string;
};

const light: Palette = {
  bg: "#F3F5F8",
  card: "#FFFFFF",
  ink: "#16233A",
  muted: "#56637A",
  placeholder: "#98A2B3",
  accent: "#FF7F50",
  onAccent: "#16233A",
  onAccentMuted: "#3B2A3A",
  accentText: "#B4441C",
  pale: "#FFEDE5",
  line: "#E1E6ED",
  track: "#DFE4EB",
  segment: "#E8ECF2",
  inputBg: "#FAFBFC",
  shade: "rgba(10,18,32,0.45)",
  toastBg: "#16233A",
  toastText: "#FFFFFF",
  toastAction: "#FFA27F",
};

// Dark mode is built on the application icon's deep navy (#16233A, used for cards).
const dark: Palette = {
  bg: "#101B2E",
  card: "#16233A",
  ink: "#E8EDF4",
  muted: "#9AA7BA",
  placeholder: "#5F6D82",
  accent: "#FF7F50",
  onAccent: "#16233A",
  onAccentMuted: "#3B2A3A",
  accentText: "#FF9A73",
  pale: "#2C2F45",
  line: "#24334C",
  track: "#22314A",
  segment: "#0C1626",
  inputBg: "#132036",
  shade: "rgba(0,0,0,0.6)",
  toastBg: "#E8EDF4",
  toastText: "#16233A",
  toastAction: "#B4441C",
};

function createStyles(c: Palette) {
  return StyleSheet.create({
    // Top padding for the status bar is added in App.tsx (see src/statusBarHeight.ts).
    safe: { flex: 1, backgroundColor: c.bg },
    loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: c.bg },
    flex: { flex: 1 },
    header: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 16,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    brand: { fontSize: 28, fontWeight: "800", color: c.ink, letterSpacing: -0.8 },
    subtitle: { color: c.muted, marginTop: 2, fontSize: 13 },
    headerIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: c.pale,
      alignItems: "center",
      justifyContent: "center",
    },
    tabs: {
      flexDirection: "row",
      marginHorizontal: 20,
      marginBottom: 8,
      backgroundColor: c.segment,
      borderRadius: 10,
      padding: 4,
    },
    tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 8 },
    activeTab: { backgroundColor: c.card, elevation: 1 },
    tabText: { color: c.muted, fontWeight: "600" },
    activeTabText: { color: c.accentText },
    content: { padding: 20, paddingBottom: 90 },
    sectionHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
    h1: { fontSize: 22, fontWeight: "700", color: c.ink },
    h2: { fontSize: 17, fontWeight: "700", color: c.ink, marginTop: 24, marginBottom: 12 },
    muted: { color: c.muted, fontSize: 13, marginTop: 4 },
    mutedSmall: { color: c.muted, fontSize: 11, marginTop: 4, fontWeight: "400" },
    totalPill: { backgroundColor: c.pale, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
    headingActions: { flexDirection: "row", alignItems: "center", gap: 8 },
    infoButton: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: c.pale,
      alignItems: "center",
      justifyContent: "center",
    },
    totalPillText: { color: c.accentText, fontWeight: "600", fontSize: 12 },
    categoryCard: {
      backgroundColor: c.card,
      borderRadius: 12,
      padding: 15,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: c.line,
    },
    categoryTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 13 },
    categoryNameWrap: { flexDirection: "row", alignItems: "center", gap: 11, flex: 1 },
    emojiTile: {
      width: 36,
      height: 36,
      borderRadius: 8,
      backgroundColor: c.segment,
      alignItems: "center",
      justifyContent: "center",
    },
    categoryName: { color: c.ink, fontWeight: "600", fontSize: 15 },
    countWrap: { alignItems: "center", marginLeft: 8 },
    count: { color: c.accentText, fontSize: 26, fontWeight: "800" },
    countLabel: { color: c.muted, fontSize: 10, marginTop: -2 },
    recordButton: {
      backgroundColor: c.pale,
      paddingVertical: 14,
      borderRadius: 10,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    recordButtonText: { color: c.accentText, fontWeight: "600", fontSize: 14 },
    iconPicker: { maxHeight: 176, marginBottom: 13 },
    iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    iconOption: {
      width: 44,
      height: 44,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.line,
      alignItems: "center",
      justifyContent: "center",
    },
    iconOptionSelected: { backgroundColor: c.pale, borderColor: c.accent },
    noteCard: {
      backgroundColor: c.card,
      borderRadius: 12,
      padding: 14,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: c.line,
    },
    label: { color: c.ink, fontSize: 13, fontWeight: "600", marginBottom: 8 },
    input: {
      borderWidth: 1,
      borderColor: c.line,
      backgroundColor: c.inputBg,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 11,
      color: c.ink,
      marginBottom: 13,
    },
    button: { backgroundColor: c.accent, borderRadius: 10, padding: 14, alignItems: "center", marginTop: 8 },
    buttonText: { color: c.onAccent, fontWeight: "600" },
    secondaryButton: { backgroundColor: "transparent", borderWidth: 1, borderColor: c.line },
    secondaryButtonText: { color: c.accentText },
    buttonRow: { flexDirection: "row", gap: 10 },
    helper: { color: c.muted, fontSize: 12, lineHeight: 18, marginTop: 14 },
    cardText: { color: c.ink, fontSize: 13, lineHeight: 19 },
    linkRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 12,
      borderTopWidth: 1,
      borderTopColor: c.line,
      marginTop: 4,
    },
    linkText: { color: c.accentText, fontWeight: "600", fontSize: 14 },
    historyHeader: {
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 12,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    smallButton: {
      backgroundColor: "transparent",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    smallButtonText: { color: c.accentText, fontWeight: "600", fontSize: 12 },
    // Icon-only button in a row of small buttons: no vertical padding, so the bigger glyph
    // doesn't make it taller than its neighbours; the row stretches it to their height instead.
    iconButton: { paddingVertical: 0, justifyContent: "center" },
    chips: { paddingHorizontal: 20, paddingBottom: 12, gap: 8 },
    chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
    },
    chipActive: { backgroundColor: c.accent, borderColor: c.accent },
    chipText: { color: c.ink, fontSize: 12, fontWeight: "600" },
    chipTextActive: { color: c.onAccent },
    listContent: { paddingHorizontal: 20, paddingBottom: 90 },
    empty: { color: c.muted, textAlign: "center", marginTop: 50, lineHeight: 22 },
    eventRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      backgroundColor: c.card,
      borderRadius: 10,
      padding: 13,
      marginBottom: 9,
      borderWidth: 1,
      borderColor: c.line,
    },
    eventEmoji: {
      width: 36,
      height: 36,
      borderRadius: 8,
      backgroundColor: c.segment,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 11,
    },
    eventMain: { flex: 1 },
    eventTitle: { color: c.ink, fontWeight: "600", fontSize: 14 },
    eventNote: { color: c.muted, fontSize: 12, marginTop: 5 },
    intervalText: { color: c.accentText, fontSize: 11, marginTop: 6, fontWeight: "600" },
    deleteButton: { paddingHorizontal: 8, paddingVertical: 1 },
    heroRow: { flexDirection: "row", gap: 10 },
    statHero: { backgroundColor: c.accent, borderRadius: 12, padding: 18 },
    statHeroLabel: { color: c.onAccentMuted, fontWeight: "600", fontSize: 13 },
    statHeroNumber: { color: c.onAccent, fontSize: 38, fontWeight: "800", marginTop: 4 },
    statHeroAlt: { backgroundColor: c.pale },
    statHeroAltLabel: { color: c.accentText, fontWeight: "600", fontSize: 13 },
    statHeroAltNumber: { color: c.accentText, fontSize: 38, fontWeight: "800", marginTop: 4 },
    statRow: { marginBottom: 17 },
    statName: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
    statLabelLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 7 },
    statValue: { color: c.accentText, fontWeight: "700" },
    barBg: { height: 9, backgroundColor: c.track, borderRadius: 9, overflow: "hidden" },
    barFill: { height: 9, backgroundColor: c.accent, borderRadius: 9 },
    weekRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 11,
      borderBottomWidth: 1,
      borderBottomColor: c.line,
    },
    weekDate: { color: c.ink, fontWeight: "600", width: 64 },
    weekBarBg: { flex: 1, height: 9, backgroundColor: c.track, borderRadius: 9, overflow: "hidden" },
    weekCount: { color: c.accentText, fontWeight: "600", width: 32, textAlign: "right" },
    editTime: { color: c.ink, fontSize: 16, fontWeight: "600" },
    timeField: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderWidth: 1,
      borderColor: c.line,
      backgroundColor: c.inputBg,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 11,
      marginBottom: 10,
    },
    timeFieldHint: { color: c.accentText, fontWeight: "600", fontSize: 12 },
    shiftRow: { flexDirection: "row", gap: 6, marginBottom: 6 },
    shiftButton: { flex: 1, backgroundColor: c.pale, borderRadius: 7, paddingVertical: 9, alignItems: "center" },
    shiftText: { color: c.accentText, fontWeight: "600", fontSize: 12 },
    toast: {
      position: "absolute",
      left: 16,
      right: 16,
      bottom: 24,
      backgroundColor: c.toastBg,
      borderRadius: 10,
      paddingHorizontal: 16,
      paddingVertical: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      elevation: 6,
      shadowColor: "#000",
      shadowOpacity: 0.2,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
    },
    toastText: { color: c.toastText, fontWeight: "600", flex: 1, marginRight: 12 },
    toastAction: { color: c.toastAction, fontWeight: "700", letterSpacing: 0.5 },
    modalShade: { flex: 1, backgroundColor: c.shade, justifyContent: "center", padding: 22 },
    modalCard: { backgroundColor: c.card, borderRadius: 14, padding: 20, maxHeight: "90%" },
  });
}

/** Colour props for every TextInput, so the cursor and selection use the accent, not Android's default. */
function createInputProps(c: Palette) {
  return {
    placeholderTextColor: c.placeholder,
    cursorColor: c.accent,
    selectionHandleColor: c.accent,
    selectionColor: `${c.accent}66`, // translucent so selected text stays readable
  };
}

export type Theme = {
  scheme: "light" | "dark";
  colors: Palette;
  styles: ReturnType<typeof createStyles>;
  inputProps: ReturnType<typeof createInputProps>;
};

/** The user's appearance choice. "system" follows the device's light/dark setting. */
export type ThemePreference = "system" | "light" | "dark";
export const THEME_PREFERENCES: ThemePreference[] = ["system", "light", "dark"];
export const THEME_SETTING_KEY = "theme";

export function parseThemePreference(value: string | null): ThemePreference {
  return THEME_PREFERENCES.includes(value as ThemePreference) ? (value as ThemePreference) : "system";
}

/**
 * Overrides the application's colour scheme. This changes what useColorScheme() returns everywhere,
 * including native views such as the date/time picker, so no extra context is needed.
 */
export function applyThemePreference(pref: ThemePreference) {
  Appearance.setColorScheme(pref === "system" ? "unspecified" : pref);
}

const cache: Partial<Record<Theme["scheme"], Theme>> = {};

/** Returns the palette and stylesheet for the current light/dark scheme (device or user override). */
export function useTheme(): Theme {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (cache[scheme] ??= {
    scheme,
    colors: scheme === "dark" ? dark : light,
    styles: createStyles(scheme === "dark" ? dark : light),
    inputProps: createInputProps(scheme === "dark" ? dark : light),
  });
}
