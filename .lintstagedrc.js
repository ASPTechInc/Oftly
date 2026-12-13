// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Run by the pre-commit hook (.husky/pre-commit) on the files being committed only.
// Fixes what can be fixed automatically and adds the fixes to the commit; fails the commit
// if anything is left that needs a person.
module.exports = {
  "*.{js,jsx,ts,tsx}": ["eslint --fix --max-warnings 0", "prettier --write"],
  "*.{json,yml,yaml}": "prettier --write",
};
