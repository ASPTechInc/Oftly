// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React, { useState } from "react";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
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
import { formatDate, formatTime } from "../format";
import { useTheme } from "../theme";
import { Category, TrackEvent } from "../types";
import { CategoryIcon } from "./CategoryIcon";
import { PrimaryButton } from "./PrimaryButton";

/** "edit" an existing event, or "add" a new one at a chosen (past) time. */
export type EditorTarget = { kind: "edit"; event: TrackEvent } | { kind: "add"; categoryId?: number };

export type EditorValues = { categoryId: number; occurredAt: number; note: string };

const MIN = 60000,
  HOUR = 60 * MIN,
  DAY = 24 * HOUR;
// [visible label, screen-reader label, shift in ms (0 = now)]
const SHIFT_ROWS: (readonly [string, string, number])[][] = [
  [
    ["−1d", "1 day earlier", -DAY],
    ["−1h", "1 hour earlier", -HOUR],
    ["−10m", "10 minutes earlier", -10 * MIN],
    ["−1m", "1 minute earlier", -MIN],
  ],
  [
    ["+1m", "1 minute later", MIN],
    ["+10m", "10 minutes later", 10 * MIN],
    ["+1h", "1 hour later", HOUR],
    ["Now", "Set to now", 0],
  ],
];

export function EventEditorModal({
  target,
  categories,
  onClose,
  onSave,
}: {
  target: EditorTarget | null;
  categories: Category[];
  onClose: () => void;
  onSave: (values: EditorValues) => Promise<void>;
}) {
  const { styles } = useTheme();

  // A fresh form for every target opened, so it starts from that target's values. Keyed by a
  // counter rather than reset in an effect, so it never shows the previous values for a frame
  // (https://react.dev/learn/you-might-not-need-an-effect). Categories refreshing mid-edit
  // don't change the target, so they don't reset the form.
  const [openedFor, setOpenedFor] = useState<EditorTarget | null>(null);
  const [formKey, setFormKey] = useState(0);
  if (target !== openedFor) {
    setOpenedFor(target);
    if (target) setFormKey(k => k + 1);
  }

  return (
    <Modal visible={!!target} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalShade}>
        <View style={styles.modalCard} accessibilityViewIsModal>
          {target && (
            <EditorForm key={formKey} target={target} categories={categories} onClose={onClose} onSave={onSave} />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function EditorForm({
  target,
  categories,
  onClose,
  onSave,
}: {
  target: EditorTarget;
  categories: Category[];
  onClose: () => void;
  onSave: (values: EditorValues) => Promise<void>;
}) {
  const { styles, colors, inputProps, scheme } = useTheme();
  const [iosPicker, setIosPicker] = useState(false);
  const [categoryId, setCategoryId] = useState<number | null>(() =>
    target.kind === "edit" ? target.event.categoryId : (target.categoryId ?? categories[0]?.id ?? null),
  );
  const [time, setTime] = useState(() => (target.kind === "edit" ? target.event.occurredAt : Date.now()));
  const [note, setNote] = useState(target.kind === "edit" ? target.event.note : "");

  // Events can't be in the future.
  function shift(delta: number) {
    setTime(t => (delta === 0 ? Date.now() : Math.min(Date.now(), t + delta)));
  }

  // Android: native date dialogue, then time dialogue. iOS: toggle an inline picker.
  function pickDateTime() {
    if (Platform.OS !== "android") {
      setIosPicker(v => !v);
      return;
    }
    DateTimePickerAndroid.open({
      value: new Date(time),
      mode: "date",
      maximumDate: new Date(),
      onValueChange: (_, date) => {
        DateTimePickerAndroid.open({
          value: date,
          mode: "time",
          onValueChange: (__, dt) => setTime(Math.min(Date.now(), dt.getTime())),
        });
      },
    });
  }

  function save() {
    if (categoryId === null) return;
    onSave({ categoryId, occurredAt: Math.min(Date.now(), time), note });
  }

  const isAdd = target.kind === "add";

  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <Text style={styles.h1} accessibilityRole="header">
        {isAdd ? "Add a previous event" : "Edit event"}
      </Text>

      <Text style={[styles.label, { marginTop: 16 }]}>Category</Text>
      <View style={styles.chipWrap}>
        {categories.map(c => {
          const active = c.id === categoryId;
          return (
            <TouchableOpacity
              key={c.id}
              onPress={() => setCategoryId(c.id)}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="radio"
              accessibilityLabel={c.name}
              accessibilityState={{ checked: active }}
            >
              <CategoryIcon icon={c.icon} emoji={c.emoji} size={14} color={active ? colors.onAccent : colors.muted} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.name}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Time</Text>
      <TouchableOpacity
        style={styles.timeField}
        onPress={pickDateTime}
        accessibilityRole="button"
        accessibilityLabel={`Time: ${formatDate(time)} at ${formatTime(time)}`}
        accessibilityHint="Opens the date and time picker"
      >
        <Text style={styles.editTime}>
          {formatDate(time)} · {formatTime(time)}
        </Text>
        <Text style={styles.timeFieldHint}>Change</Text>
      </TouchableOpacity>
      {iosPicker && (
        <DateTimePicker
          value={new Date(time)}
          mode="datetime"
          display="inline"
          maximumDate={new Date()}
          themeVariant={scheme}
          onValueChange={(_, d) => setTime(Math.min(Date.now(), d.getTime()))}
        />
      )}
      {SHIFT_ROWS.map((row, i) => (
        <View key={i} style={styles.shiftRow}>
          {row.map(([label, a11yLabel, delta]) => (
            <TouchableOpacity
              key={label}
              style={styles.shiftButton}
              onPress={() => shift(delta)}
              accessibilityRole="button"
              accessibilityLabel={a11yLabel}
            >
              <Text style={styles.shiftText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}

      <Text style={[styles.label, { marginTop: 10 }]}>Note</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Add a note…"
        {...inputProps}
        style={styles.input}
        multiline
        accessibilityLabel="Note"
      />
      <PrimaryButton title={isAdd ? "Add event" : "Save changes"} onPress={save} />
      <PrimaryButton title="Cancel" secondary onPress={onClose} />
    </ScrollView>
  );
}
