// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// ESLint flat config: Expo's recommended rules for React Native and TypeScript, with every
// formatting rule turned off because Prettier owns formatting. Run with `npm run lint`.
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const prettierConfig = require("eslint-config-prettier/flat");
const globals = require("globals");

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ["android/**", "ios/**", "dist/**", "web-build/**", ".expo/**", "coverage/**"],
  },
  {
    rules: {
      // Written for HTML, where a stray ' or " in JSX text is a likely typo. React Native
      // <Text> has no HTML entities, so apostrophes and quotes in copy are fine.
      "react/no-unescaped-entities": "off",
    },
  },
  {
    // Node scripts, Expo config plugins and tool config files.
    files: ["scripts/**", "plugins/**", "*.config.js", ".lintstagedrc.js"],
    languageOptions: { globals: globals.node },
  },
  {
    // Tests and test helpers.
    files: ["**/__tests__/**", "test/**"],
    languageOptions: { globals: globals.jest },
    rules: {
      // jest.mock() factories and isolated module loads have to use require().
      "@typescript-eslint/no-require-imports": "off",
      // test/fakeSqlite.ts declares a type and a value with the same name, a normal TypeScript pattern.
      "@typescript-eslint/no-redeclare": "off",
    },
  },
]);
