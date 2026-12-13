// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React, { useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Info, Plus } from "../icons";
import { CategoryIcon } from "../components/CategoryIcon";
import { PrimaryButton } from "../components/PrimaryButton";
import { ago, formatLongDate, formatRelativeDay } from "../format";
import { Statistics } from "../statistics";
import { useTheme } from "../theme";
import { Category } from "../types";

export function TrackScreen({
  categories,
  statistics,
  now,
  note,
  onNoteChange,
  onRecord,
  onLongPressCategory,
  onAddCategory,
  onAddPastEvent,
}: {
  categories: Category[];
  statistics: Statistics;
  now: number;
  note: string;
  onNoteChange: (note: string) => void;
  onRecord: (category: Category) => void;
  onLongPressCategory: (category: Category) => void;
  onAddCategory: () => void;
  onAddPastEvent: () => void;
}) {
  const { styles, colors, inputProps } = useTheme();
  const [showInfo, setShowInfo] = useState(false);

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.sectionHeading}>
        <View>
          <Text style={styles.h1} accessibilityRole="header">
            Today's overview
          </Text>
          <Text style={styles.muted}>{formatLongDate(now)}</Text>
        </View>
        <View style={styles.headingActions}>
          <View
            style={styles.totalPill}
            accessible
            accessibilityLabel={`${statistics.todayTotal} ${statistics.todayTotal === 1 ? "event" : "events"} today`}
          >
            <Text style={styles.totalPillText}>
              {statistics.todayTotal} {statistics.todayTotal === 1 ? "event" : "events"}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowInfo(v => !v)}
            style={styles.infoButton}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={showInfo ? "Hide how to use Oftly" : "Show how to use Oftly"}
            accessibilityState={{ expanded: showInfo }}
          >
            <Info size={18} color={colors.accentText} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      {showInfo && (
        <View style={styles.noteCard}>
          <Text style={[styles.helper, { marginTop: 0 }]}>
            Tap a category's record button immediately after an occurrence. Use "Add previous event" to record missed
            occurrences. Long-press a category to delete it.
          </Text>
        </View>
      )}

      <View style={styles.noteCard}>
        <Text style={styles.label}>Optional note for next event</Text>
        <TextInput
          value={note}
          onChangeText={onNoteChange}
          placeholder="e.g. after eating, outdoors, dusty room…"
          {...inputProps}
          style={[styles.input, { marginBottom: 0 }]}
          returnKeyType="done"
          accessibilityLabel="Optional note for next event"
        />
      </View>

      {categories.map(category => {
        const last = statistics.lastAt.get(category.id);
        const today = statistics.todayCount.get(category.id) ?? 0;
        const lastText =
          last !== undefined ? `${formatRelativeDay(last, now)} (${ago(now - last)})` : "Not recorded yet";
        return (
          <TouchableOpacity
            key={category.id}
            activeOpacity={1}
            onLongPress={() => onLongPressCategory(category)}
            delayLongPress={500}
            style={styles.categoryCard}
            // Screen readers announce the card as one summary, with a "Delete category" action,
            // since a long press is hard to discover with TalkBack.
            accessibilityLabel={`${category.name}: ${today} today. Last: ${lastText}`}
            accessibilityHint="Long press to delete this category"
            accessibilityActions={[{ name: "longpress", label: "Delete category" }]}
            onAccessibilityAction={e => {
              if (e.nativeEvent.actionName === "longpress") onLongPressCategory(category);
            }}
          >
            <View style={styles.categoryTop}>
              <View style={styles.categoryNameWrap}>
                <View style={styles.emojiTile}>
                  <CategoryIcon icon={category.icon} emoji={category.emoji} size={18} color={colors.accentText} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.categoryName}>{category.name}</Text>
                  <Text style={styles.mutedSmall}>Last: {lastText}</Text>
                </View>
              </View>
              <View style={styles.countWrap}>
                <Text style={styles.count} maxFontSizeMultiplier={1.4}>
                  {today}
                </Text>
                <Text style={styles.countLabel}>today</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.recordButton}
              onPress={() => onRecord(category)}
              accessibilityRole="button"
              accessibilityLabel={`Record ${category.name.toLowerCase()}`}
              accessibilityHint="Saves an event with the current time"
            >
              <Plus size={18} color={colors.accentText} strokeWidth={2.25} />
              <Text style={styles.recordButtonText}>Record {category.name.toLowerCase()}</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        );
      })}

      <View style={styles.buttonRow}>
        <PrimaryButton title="Add previous event" secondary onPress={onAddPastEvent} style={styles.flex} />
        <PrimaryButton title="New category" secondary onPress={onAddCategory} style={styles.flex} />
      </View>
    </ScrollView>
  );
}
