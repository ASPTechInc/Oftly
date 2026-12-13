// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React, { useMemo, useState } from "react";
import { FlatList, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { CategoryIcon } from "../components/CategoryIcon";
import { ArrowUpDown, Download, Plus, Trash2 } from "../icons";
import { duration, formatDate, formatTime } from "../format";
import { Statistics } from "../statistics";
import { useTheme } from "../theme";
import { Category, TrackEvent } from "../types";

export function HistoryScreen({
  events,
  categories,
  statistics,
  filter,
  onFilterChange,
  onOpenEvent,
  onDeleteEvent,
  onAddPastEvent,
  onExport,
}: {
  events: TrackEvent[];
  categories: Category[];
  statistics: Statistics;
  filter: number | null;
  onFilterChange: (categoryId: number | null) => void;
  onOpenEvent: (event: TrackEvent) => void;
  onDeleteEvent: (event: TrackEvent) => void;
  onAddPastEvent: () => void;
  onExport: () => void;
}) {
  const { styles, colors } = useTheme();
  const [newestFirst, setNewestFirst] = useState(true);
  // `events` arrive newest first.
  const visible = useMemo(() => {
    const filtered = filter === null ? events : events.filter(e => e.categoryId === filter);
    return newestFirst ? filtered : [...filtered].reverse();
  }, [events, filter, newestFirst]);
  const chips: { id: number | null; label: string; category?: Category }[] = [
    { id: null, label: "All" },
    ...categories.map(c => ({ id: c.id, label: c.name, category: c })),
  ];

  return (
    <View style={styles.flex}>
      <View style={styles.historyHeader}>
        <View>
          <Text style={styles.muted}>
            {visible.length} {visible.length === 1 ? "event" : "events"}
          </Text>
          <Text style={styles.muted}>· {newestFirst ? "newest" : "oldest"} first</Text>
        </View>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            onPress={() => setNewestFirst(v => !v)}
            style={[styles.smallButton, styles.iconButton]}
            accessibilityRole="button"
            accessibilityLabel={
              newestFirst ? "Sorted newest first. Sort oldest first" : "Sorted oldest first. Sort newest first"
            }
          >
            <ArrowUpDown size={16} color={colors.accentText} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onAddPastEvent}
            style={styles.smallButton}
            accessibilityRole="button"
            accessibilityLabel="Add a previous event"
          >
            <Plus size={15} color={colors.accentText} strokeWidth={2.25} />
            <Text style={styles.smallButtonText}>Add</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onExport}
            style={styles.smallButton}
            accessibilityRole="button"
            accessibilityLabel="Export all events as CSV"
          >
            <Download size={15} color={colors.accentText} strokeWidth={2} />
            <Text style={styles.smallButtonText}>Export CSV</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {chips.map(chip => {
            const active = filter === chip.id;
            return (
              <TouchableOpacity
                key={chip.id ?? "all"}
                onPress={() => onFilterChange(chip.id)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityLabel={chip.id === null ? "Show all categories" : `Show only ${chip.label}`}
                accessibilityState={{ selected: active }}
              >
                {chip.category && (
                  <CategoryIcon
                    icon={chip.category.icon}
                    emoji={chip.category.emoji}
                    size={14}
                    color={active ? colors.onAccent : colors.muted}
                  />
                )}
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{chip.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      <FlatList
        data={visible}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.listContent}
        initialNumToRender={20}
        ListEmptyComponent={<Text style={styles.empty}>No events yet. Record your first event on the Track tab.</Text>}
        renderItem={({ item }) => {
          const interval = statistics.intervalById.get(item.id);
          const when = `${formatDate(item.occurredAt)} at ${formatTime(item.occurredAt)}`;
          return (
            <TouchableOpacity
              style={styles.eventRow}
              onPress={() => onOpenEvent(item)}
              accessibilityRole="button"
              accessibilityLabel={[
                `${item.categoryName}, ${when}`,
                item.note && `Note: ${item.note}`,
                interval !== undefined && `Interval from previous: ${duration(interval)}`,
              ]
                .filter(Boolean)
                .join(". ")}
              accessibilityHint="Opens the event to edit it"
            >
              <View style={styles.eventEmoji}>
                <CategoryIcon icon={item.icon} emoji={item.emoji} size={18} color={colors.accentText} />
              </View>
              <View style={styles.eventMain}>
                <Text style={styles.eventTitle}>{item.categoryName}</Text>
                <Text style={styles.mutedSmall}>
                  {formatDate(item.occurredAt)} · {formatTime(item.occurredAt)}
                </Text>
                {!!item.note && <Text style={styles.eventNote}>{item.note}</Text>}
                {interval !== undefined && (
                  <Text style={styles.intervalText}>Interval from previous: {duration(interval)}</Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => onDeleteEvent(item)}
                style={styles.deleteButton}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${item.categoryName} event, ${when}`}
              >
                <Trash2 size={18} color={colors.muted} strokeWidth={1.75} />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}
