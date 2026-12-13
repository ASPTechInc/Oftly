// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { StyleProp, Text, TouchableOpacity, ViewStyle } from "react-native";
import { useTheme } from "../theme";

export function PrimaryButton({
  title,
  onPress,
  secondary = false,
  style,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { styles } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.button, secondary && styles.secondaryButton, style]}
      accessibilityRole="button"
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{title}</Text>
    </TouchableOpacity>
  );
}
