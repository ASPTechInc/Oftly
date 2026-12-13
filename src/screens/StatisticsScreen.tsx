// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { ScrollView, Text, View } from "react-native";
import { CategoryIcon } from "../components/CategoryIcon";
import { Statistics } from "../statistics";
import { useTheme } from "../theme";
import { Category } from "../types";

export function StatisticsScreen({ categories, statistics }: { categories: Category[]; statistics: Statistics }) {
  const { styles, colors } = useTheme();
  const maxToday = Math.max(1, ...categories.map(c => statistics.todayCount.get(c.id) ?? 0));
  const maxDay = Math.max(1, ...statistics.week.map(d => d.total));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.heroRow}>
        <View
          style={[styles.statHero, styles.flex]}
          accessible
          accessibilityLabel={`Events today: ${statistics.todayTotal}`}
        >
          <Text style={styles.statHeroLabel}>Events today</Text>
          <Text style={styles.statHeroNumber}>{statistics.todayTotal}</Text>
        </View>
        <View
          style={[styles.statHero, styles.statHeroAlt, styles.flex]}
          accessible
          accessibilityLabel={`Daily average over 7 days: ${(statistics.last7Total / 7).toFixed(1)}`}
        >
          <Text style={styles.statHeroAltLabel}>Daily average (7 days)</Text>
          <Text style={styles.statHeroAltNumber}>{(statistics.last7Total / 7).toFixed(1)}</Text>
        </View>
      </View>

      <Text style={styles.h2} accessibilityRole="header">
        By category
      </Text>
      {categories.map(c => {
        const n = statistics.todayCount.get(c.id) ?? 0;
        const week = statistics.weekTotals.get(c.id) ?? 0;
        return (
          <View
            key={c.id}
            style={styles.statRow}
            accessible
            accessibilityLabel={`${c.name}: ${n} today, ${week} this week`}
          >
            <View style={styles.statLabelLine}>
              <View style={styles.statName}>
                <CategoryIcon icon={c.icon} emoji={c.emoji} size={16} color={colors.accentText} />
                <Text style={styles.categoryName}>{c.name}</Text>
              </View>
              <Text style={styles.statValue}>
                {n} <Text style={styles.mutedSmall}>· {week} this week</Text>
              </Text>
            </View>
            <View style={styles.barBg}>
              <View style={[styles.barFill, { width: `${(n / maxToday) * 100}%` }]} />
            </View>
          </View>
        );
      })}

      <Text style={styles.h2} accessibilityRole="header">
        This week
      </Text>
      {statistics.week.map(d => (
        <View
          key={d.start}
          style={styles.weekRow}
          accessible
          accessibilityLabel={`${d.label}: ${d.total} ${d.total === 1 ? "event" : "events"}`}
        >
          <Text style={styles.weekDate}>{d.label}</Text>
          <View style={styles.weekBarBg}>
            <View style={[styles.barFill, { width: `${(d.total / maxDay) * 100}%` }]} />
          </View>
          <Text style={styles.weekCount}>{d.total}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
