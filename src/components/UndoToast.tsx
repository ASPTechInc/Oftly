// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../theme";

export function UndoToast({ label, onUndo }: { label: string; onUndo: () => void }) {
  const { styles } = useTheme();
  return (
    <View style={styles.toast} accessibilityLiveRegion="polite">
      <Text style={styles.toastText} numberOfLines={1}>
        {label}
      </Text>
      <TouchableOpacity
        onPress={onUndo}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel="Undo"
      >
        <Text style={styles.toastAction}>UNDO</Text>
      </TouchableOpacity>
    </View>
  );
}
