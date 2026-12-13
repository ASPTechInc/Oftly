// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { Linking, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { ExternalLink } from "../icons";
import appConfig from "../../app.json";
import { PrimaryButton } from "../components/PrimaryButton";
import { canSaveToDevice } from "../files";
import { THEME_PREFERENCES, ThemePreference, useTheme } from "../theme";

const REPO = "https://github.com/ASPTechInc/Oftly";
const LINKS: { label: string; url: string }[] = [
  { label: "Source code", url: REPO },
  { label: "Privacy policy", url: `${REPO}/blob/main/PRIVACY_POLICY.md` },
  { label: "Licence", url: `${REPO}/blob/main/LICENSE` },
  { label: "Report a problem", url: `${REPO}/issues` },
];
const THEME_LABELS: Record<ThemePreference, string> = { system: "System", light: "Light", dark: "Dark" };

export function SettingsScreen({
  eventCount,
  categoryCount,
  themePreference = "system",
  onThemeChange,
  onSaveBackup,
  onShareBackup,
  onImportBackup,
  onExportCsv,
}: {
  eventCount: number;
  categoryCount: number;
  themePreference?: ThemePreference;
  onThemeChange?: (pref: ThemePreference) => void;
  onSaveBackup: () => void;
  onShareBackup: () => void;
  onImportBackup: () => void;
  onExportCsv: () => void;
}) {
  const { styles, colors } = useTheme();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={[styles.h2, { marginTop: 0 }]} accessibilityRole="header">
        Appearance
      </Text>
      <View style={styles.noteCard}>
        <Text style={styles.label}>Theme</Text>
        <View style={[styles.tabs, { marginHorizontal: 0, marginBottom: 0 }]} accessibilityRole="radiogroup">
          {THEME_PREFERENCES.map(pref => {
            const selected = pref === themePreference;
            return (
              <TouchableOpacity
                key={pref}
                onPress={() => onThemeChange?.(pref)}
                style={[styles.tab, selected && styles.activeTab]}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={THEME_LABELS[pref]}
              >
                <Text style={[styles.tabText, selected && styles.activeTabText]} maxFontSizeMultiplier={1.6}>
                  {THEME_LABELS[pref]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <Text style={styles.h2} accessibilityRole="header">
        Backup & restore
      </Text>
      <View style={styles.noteCard}>
        {canSaveToDevice && <PrimaryButton title="Export backup" onPress={onSaveBackup} />}
        <PrimaryButton title="Share backup file" secondary={canSaveToDevice} onPress={onShareBackup} />
        <PrimaryButton title="Import backup" secondary onPress={onImportBackup} />
        <PrimaryButton title="Export CSV" secondary onPress={onExportCsv} />
        <Text style={styles.helper}>
          All {eventCount} {eventCount === 1 ? "event" : "events"} in {categoryCount}{" "}
          {categoryCount === 1 ? "category" : "categories"} will be saved to a backup file or exported to a CSV file
          such as Excel, LibreOffice or other analysis tools.
        </Text>
      </View>

      <Text style={styles.h2} accessibilityRole="header">
        About
      </Text>
      <View style={styles.noteCard}>
        <Text style={styles.categoryName}>Oftly v{appConfig.expo.version}</Text>
        <Text style={[styles.cardText, { marginTop: 6 }]}>
          Free and open-source software, built with privacy in mind. No account required, no advertisements and no
          tracking. Oftly is not a medical device.
        </Text>
        {LINKS.map(link => (
          <TouchableOpacity
            key={link.url}
            style={styles.linkRow}
            onPress={() => Linking.openURL(link.url).catch(() => {})}
            accessibilityRole="link"
            accessibilityLabel={link.label}
            accessibilityHint="Opens in your browser"
          >
            <Text style={styles.linkText}>{link.label}</Text>
            <ExternalLink size={16} color={colors.accentText} strokeWidth={2} />
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}
