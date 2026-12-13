// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, AppState, Text, TouchableOpacity, View } from "react-native";
import { Tally5 } from "./src/icons";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { AddCategoryModal } from "./src/components/AddCategoryModal";
import { EditorTarget, EditorValues, EventEditorModal } from "./src/components/EventEditorModal";
import { UndoToast } from "./src/components/UndoToast";
import { pickBackup, saveBackupToDevice, shareBackup } from "./src/backupFile";
import {
  addCategory,
  addEvent,
  deleteCategory,
  deleteEvent,
  getCategories,
  getEvents,
  getSetting,
  ImportMode,
  importBackup,
  initDatabase,
  setSetting,
  updateEvent,
} from "./src/db";
import { exportCsv } from "./src/exportCsv";
import { errorMessage, formatDate, formatTime } from "./src/format";
import { HistoryScreen } from "./src/screens/HistoryScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { StatisticsScreen } from "./src/screens/StatisticsScreen";
import { TrackScreen } from "./src/screens/TrackScreen";
import { computeStats } from "./src/statistics";
import { useStatusBarHeight } from "./src/statusBarHeight";
import { applyThemePreference, parseThemePreference, THEME_SETTING_KEY, ThemePreference, useTheme } from "./src/theme";
import { Category, TrackEvent } from "./src/types";

type Tab = "Track" | "History" | "Statistics" | "Settings";
const TABS: Tab[] = ["Track", "History", "Statistics", "Settings"];
const UNDO_MS = 5000;

export default function App() {
  const { styles, colors, scheme } = useTheme();
  const statusBarHeight = useStatusBarHeight();
  const [ready, setReady] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [events, setEvents] = useState<TrackEvent[]>([]);
  const [tab, setTab] = useState<Tab>("Track");
  const [themePref, setThemePref] = useState<ThemePreference>("system");
  const [note, setNote] = useState("");
  const [historyFilter, setHistoryFilter] = useState<number | null>(null);
  const [addingCategory, setAddingCategory] = useState(false);
  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);
  const [undo, setUndo] = useState<{ id: number; label: string } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // "now" ticks so that "today" rolls over at midnight and "last" labels stay fresh.
  const [now, setNow] = useState(() => Date.now());

  const refresh = useCallback(async () => {
    const [cats, rows] = await Promise.all([getCategories(), getEvents()]);
    setCategories(cats);
    setEvents(rows);
    setNow(Date.now());
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
        const pref = parseThemePreference(await getSetting(THEME_SETTING_KEY));
        applyThemePreference(pref);
        setThemePref(pref);
        await refresh();
      } catch (e) {
        Alert.alert("Database error", errorMessage(e, "Could not open Oftly storage."));
      } finally {
        setReady(true);
      }
    })();
  }, [refresh]);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 30000);
    const sub = AppState.addEventListener("change", state => {
      if (state === "active") setNow(Date.now());
    });
    return () => {
      clearInterval(tick);
      sub.remove();
      if (undoTimer.current) clearTimeout(undoTimer.current);
    };
  }, []);

  const statistics = useMemo(() => computeStats(events, now), [events, now]);

  // -- actions --

  async function record(category: Category) {
    try {
      const id = await addEvent(category.id, Date.now(), note);
      setNote("");
      await refresh();
      if (undoTimer.current) clearTimeout(undoTimer.current);
      setUndo({ id, label: `${category.name} recorded` });
      undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS);
    } catch {
      Alert.alert("Could not save", "Please try recording that event again.");
    }
  }

  async function undoLast() {
    if (!undo) return;
    if (undoTimer.current) clearTimeout(undoTimer.current);
    const { id } = undo;
    setUndo(null);
    try {
      await deleteEvent(id);
      await refresh();
    } catch {
      Alert.alert("Undo failed", "You can delete the event from the History tab.");
    }
  }

  async function saveCategory(name: string, icon: string) {
    try {
      await addCategory(name, icon);
      setAddingCategory(false);
      await refresh();
    } catch (e) {
      Alert.alert("Category not added", errorMessage(e, "That category may already exist."));
    }
  }

  function confirmDeleteCategory(category: Category) {
    Alert.alert(
      `Delete "${category.name}" category?`,
      "This will also permanently delete every event " + "recorded in this category.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteCategory(category.id);
              if (historyFilter === category.id) setHistoryFilter(null);
              await refresh();
            } catch (e) {
              Alert.alert("Delete failed", errorMessage(e, "Please try again."));
            }
          },
        },
      ],
    );
  }

  function confirmDeleteEvent(event: TrackEvent) {
    Alert.alert("Delete event?", `${event.categoryName} at ${formatTime(event.occurredAt)}`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteEvent(event.id);
            await refresh();
          } catch (e) {
            Alert.alert("Delete failed", errorMessage(e, "Please try again."));
          }
        },
      },
    ]);
  }

  function addPastEvent() {
    if (!categories.length) {
      Alert.alert("No categories", "Add a tracking category first.");
      return;
    }
    // Pre-select the History filter's category if one is active.
    setEditorTarget({ kind: "add", categoryId: historyFilter ?? undefined });
  }

  async function saveEditor({ categoryId, occurredAt, note: eventNote }: EditorValues) {
    if (!editorTarget) return;
    try {
      if (editorTarget.kind === "edit") {
        await updateEvent(editorTarget.event.id, categoryId, occurredAt, eventNote);
      } else {
        await addEvent(categoryId, occurredAt, eventNote);
      }
      setEditorTarget(null);
      await refresh();
    } catch (e) {
      Alert.alert("Could not save", errorMessage(e, "Please try again."));
    }
  }

  async function changeTheme(pref: ThemePreference) {
    applyThemePreference(pref);
    setThemePref(pref);
    try {
      await setSetting(THEME_SETTING_KEY, pref);
    } catch {
      // The choice still applies for this session; it just won't be remembered.
    }
  }

  // -- backup & restore --

  async function saveBackup() {
    try {
      if (await saveBackupToDevice(categories, events)) {
        Alert.alert(
          "Backup saved",
          `${events.length} ${events.length === 1 ? "event" : "events"} and ` +
            `${categories.length} ${categories.length === 1 ? "category" : "categories"} were saved.`,
        );
      }
    } catch (e) {
      Alert.alert("Backup failed", errorMessage(e, "Please try again."));
    }
  }

  async function shareBackupFile() {
    try {
      if (!(await shareBackup(categories, events))) {
        Alert.alert("Sharing unavailable", "This device cannot share files.");
      }
    } catch (e) {
      Alert.alert("Backup failed", errorMessage(e, "Please try again."));
    }
  }

  async function importBackupFile() {
    let backup;
    try {
      backup = await pickBackup();
    } catch (e) {
      Alert.alert("Import failed", errorMessage(e, "That file could not be read."));
      return;
    }
    if (!backup) return; // cancelled
    const picked = backup;

    const run = async (mode: ImportMode) => {
      try {
        const r = await importBackup(picked, mode);
        if (undoTimer.current) clearTimeout(undoTimer.current);
        setUndo(null);
        setHistoryFilter(null);
        await refresh();
        const parts = [`${r.eventsAdded} ${r.eventsAdded === 1 ? "event" : "events"} added`];
        if (r.eventsSkipped) parts.push(`${r.eventsSkipped} already present`);
        if (r.categoriesAdded)
          parts.push(`${r.categoriesAdded} new ${r.categoriesAdded === 1 ? "category" : "categories"}`);
        Alert.alert("Import complete", parts.join(", ") + ".");
      } catch {
        Alert.alert("Import failed", "Nothing was changed. Please try again.");
      }
    };

    const exported = Date.parse(picked.exportedAt);
    const from = Number.isNaN(exported) ? "" : ` from ${formatDate(exported)}`;
    Alert.alert(
      "Import backup?",
      `Backup${from}: ${picked.events.length} events in ${picked.categories.length} categories.\n\n` +
        "Merge adds them to your current data (duplicates are skipped). " +
        "Replace deletes all your current events and categories first.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Replace",
          style: "destructive",
          onPress: () =>
            Alert.alert(
              "Replace all data?",
              `This permanently deletes your ${events.length} current events and ${categories.length} categories. Consider saving a backup first.`,
              [
                { text: "Cancel", style: "cancel" },
                { text: "Replace", style: "destructive", onPress: () => run("replace") },
              ],
            ),
        },
        { text: "Merge", onPress: () => run("merge") },
      ],
    );
  }

  // -- render --

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.muted}>Preparing Oftly…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.safe, { paddingTop: statusBarHeight }]}>
      <ExpoStatusBar style={scheme === "dark" ? "light" : "dark"} />
      <View style={styles.header}>
        <View>
          <Text style={styles.brand} accessibilityRole="header">
            Oftly
          </Text>
        </View>
        <View style={styles.headerIcon} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Tally5 size={18} color={colors.accentText} strokeWidth={2} />
        </View>
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map(t => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && styles.activeTab]}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t }}
          >
            <Text
              style={[styles.tabText, tab === t && styles.activeTabText]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.6}
            >
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "Track" && (
        <TrackScreen
          categories={categories}
          statistics={statistics}
          now={now}
          note={note}
          onNoteChange={setNote}
          onRecord={record}
          onLongPressCategory={confirmDeleteCategory}
          onAddCategory={() => setAddingCategory(true)}
          onAddPastEvent={addPastEvent}
        />
      )}
      {tab === "History" && (
        <HistoryScreen
          events={events}
          categories={categories}
          statistics={statistics}
          filter={historyFilter}
          onFilterChange={setHistoryFilter}
          onOpenEvent={event => setEditorTarget({ kind: "edit", event })}
          onDeleteEvent={confirmDeleteEvent}
          onAddPastEvent={addPastEvent}
          onExport={() => exportCsv(events)}
        />
      )}
      {tab === "Statistics" && <StatisticsScreen categories={categories} statistics={statistics} />}
      {tab === "Settings" && (
        <SettingsScreen
          eventCount={events.length}
          categoryCount={categories.length}
          themePreference={themePref}
          onThemeChange={changeTheme}
          onSaveBackup={saveBackup}
          onShareBackup={shareBackupFile}
          onImportBackup={importBackupFile}
          onExportCsv={() => exportCsv(events)}
        />
      )}

      {undo && <UndoToast label={undo.label} onUndo={undoLast} />}

      <AddCategoryModal visible={addingCategory} onClose={() => setAddingCategory(false)} onSave={saveCategory} />
      <EventEditorModal
        target={editorTarget}
        categories={categories}
        onClose={() => setEditorTarget(null)}
        onSave={saveEditor}
      />
    </View>
  );
}
