// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Run every test in one fixed time zone so date and statistics tests give the same result on
// every machine. Europe/London has daylight-saving changes, which some tests rely on.
process.env.TZ = "Europe/London";

/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  // Jest resolves lucide-react-native's "react-native" entry, ES modules (.mjs) that jest-expo
  // does not compile; use the package's CommonJS build instead.
  moduleNameMapper: {
    "^lucide-react-native$": "<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js",
    "^lucide-react-native/icons/(.*)$": "<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js",
  },
  testMatch: ["**/__tests__/**/*.test.ts?(x)"],
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
  testPathIgnorePatterns: ["/node_modules/", "/android/", "/dist/"],
  collectCoverageFrom: ["App.tsx", "src/**/*.{ts,tsx}", "!src/**/__tests__/**"],
};
