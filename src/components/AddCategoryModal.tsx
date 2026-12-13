// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { CATEGORY_ICON_NAMES, CATEGORY_ICONS, CategoryIconName, DEFAULT_CATEGORY_ICON } from "../icons";
import { useTheme } from "../theme";
import { PrimaryButton } from "./PrimaryButton";

export function AddCategoryModal({
  visible,
  onClose,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  /** Should throw (with a user-facing message) if the category can't be saved. */
  onSave: (name: string, icon: CategoryIconName) => Promise<void>;
}) {
  const { styles, colors, inputProps } = useTheme();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<CategoryIconName>(DEFAULT_CATEGORY_ICON);

  // Clear the form each time the modal opens. Done during render, not in an effect, so the
  // modal never shows the previous values for a frame (https://react.dev/learn/you-might-not-need-an-effect).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setName("");
      setIcon(DEFAULT_CATEGORY_ICON);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalShade}>
        <View style={styles.modalCard} accessibilityViewIsModal>
          <Text style={styles.h1} accessibilityRole="header">
            New category
          </Text>
          <Text style={[styles.label, { marginTop: 12 }]}>Category name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Headaches"
            {...inputProps}
            style={styles.input}
            autoFocus
            maxLength={40}
            accessibilityLabel="Category name"
          />
          <Text style={styles.label}>Icon</Text>
          <ScrollView
            style={styles.iconPicker}
            contentContainerStyle={styles.iconGrid}
            keyboardShouldPersistTaps="handled"
          >
            {CATEGORY_ICON_NAMES.map(n => {
              const Icon = CATEGORY_ICONS[n];
              const selected = n === icon;
              return (
                <TouchableOpacity
                  key={n}
                  onPress={() => setIcon(n)}
                  style={[styles.iconOption, selected && styles.iconOptionSelected]}
                  accessibilityRole="radio"
                  accessibilityLabel={iconLabel(n)}
                  accessibilityState={{ checked: selected }}
                >
                  <Icon size={22} color={selected ? colors.accentText : colors.muted} strokeWidth={2} />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <PrimaryButton title="Save category" onPress={() => onSave(name, icon)} />
          <PrimaryButton title="Cancel" secondary onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** "heart-pulse" --> "Heart pulse", for screen readers. */
function iconLabel(name: string) {
  const words = name.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
