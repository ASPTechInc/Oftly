// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Runs before every test file (see jest.config.js).

// jest-expo's built-in stub of the legacy file system API lacks EncodingType, which
// src/files.ts reads when it loads. Tests that exercise file access mock it in more detail.
jest.mock("expo-file-system/legacy", () => ({
  cacheDirectory: "file:///cache/",
  EncodingType: { UTF8: "utf8", Base64: "base64" },
  readDirectoryAsync: jest.fn().mockResolvedValue([]),
  readAsStringAsync: jest.fn(),
  writeAsStringAsync: jest.fn(),
  deleteAsync: jest.fn(),
  StorageAccessFramework: { requestDirectoryPermissionsAsync: jest.fn(), createFileAsync: jest.fn() },
}));

// The date/time picker is a native view. Replace it with a placeholder that tests can find and
// that keeps its props, so tests can fire `valueChange` on it as if the user picked a value
// (iOS). The Android dialogue API is a mock so tests can call its callbacks.
jest.mock("@react-native-community/datetimepicker", () => {
  const React = require("react");
  const { View } = require("react-native");
  const InlinePicker = (props: object) => React.createElement(View, { ...props, testID: "inline-date-time-picker" });
  return { __esModule: true, default: InlinePicker, DateTimePickerAndroid: { open: jest.fn() } };
});
