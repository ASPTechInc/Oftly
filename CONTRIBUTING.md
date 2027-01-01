# Contributing to Oftly

Thanks for your interest in contributing to **Oftly**!
Oftly is a free open source (FOSS) Android application and your contributions help make it
better for everyone.

---

## How to Contribute

1. **Fork the repository** to your GitHub account.
2. **Clone your fork** to your local machine.
3. **Install dependencies** (Node.js 22.13 or newer is required to run the tests):
   ```bash
   npm install
   ```
4. **Create a new branch** for your work:
   ```bash
   git checkout -b feature/your-feature-name
   ```
5. **Make your changes**. Follow the project's code style and structure (see below).
6. **Run the checks** to make sure nothing is broken (see [Checks](#checks)).
7. **Commit your changes** with clear and descriptive messages.
8. **Push to your fork**:
   ```bash
   git push origin feature/your-feature-name
   ```
9. **Create a pull request** from your fork's branch to the `main` branch of the original
   repository.

---

## Good first issues

New to the project? Issues labelled
[`good first issue`](https://github.com/ASPTechInc/Oftly/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)
are small, well-defined tasks that don't need deep knowledge of the codebase. Comment on one to say
you're working on it so nobody duplicates the effort and ask questions in the issue if anything is
unclear.

Maintainers: when filing a good first issue, include which file(s) to look at, what "done" looks
like and how to test it.

---

## Accessibility

Oftly should work with TalkBack and with large font sizes. When adding or changing UI:

- Give every touchable element an `accessibilityRole` and, if its visible text is a symbol or
  abbreviation (`×`, `−1h`, `↗`), an `accessibilityLabel` that reads naturally.
- Mark screen titles and section headings with `accessibilityRole="header"`.
- Group related values (for example a statistic and its label) into one `accessible` element with
  a combined label, so screen readers don't read out fragments.
- Offer an `accessibilityActions` alternative for long-press-only actions.
- Don't set fixed heights on containers that hold text. Use `maxFontSizeMultiplier` only on
  decorative text such as emoji or icons, never on body text.
- Test with TalkBack on and with **Settings --> Display --> Font size** at its largest.

---

## Technical Stack

- **Language**: [TypeScript](https://www.typescriptlang.org/) (strict mode)
- **Framework**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/) (managed
  workflow; there is no committed `android/` folder)
- **Storage**: [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) — a local
  `oftly.db` database
- **Export**: `expo-file-system` and `expo-sharing` for the CSV share sheet
- **Date/time picking**: `@react-native-community/datetimepicker`

See the [project structure in the README](/README.md#project-structure) and the
[developer notes](/docs/DEVELOPER_NOTES.md) for how the code is organised.

---

## Running the application

```bash
npx expo start
```

Scan the QR code with **Expo Go** on an Android phone or press `a` to open an Android emulator.

---

## Code Style

To keep the project consistent and maintainable:

- **TypeScript**: Keep `strict` type checking clean; avoid `any`.
- **Theming**: Never hard-code colours in components. Add colours to both the light and dark
  palettes in `src/theme.ts` and use styles from `useTheme()`.
- **Icons**: Import icons from `src/icons.ts` only, never from `lucide-react-native` directly
  (that would bundle every icon). Never rename or remove a key of `CATEGORY_ICONS`. See
  [Icons](/docs/DEVELOPER_NOTES.md#icons-srciconsts).
- **Formatting**: Prettier formats the code and ESLint checks it; don't format by hand. Markdown
  is wrapped by hand at about 100 characters.
- **Screens vs. state**: Screens in `src/screens/` receive data and callbacks as props; database
  access and application state live in `App.tsx` and `src/db.ts`.
- **FOSS and privacy**: Oftly is offline-only and FOSS. Do not add network calls, analytics,
  crash reporting, ads, Google Play Services/Firebase or any closed-source dependency and do not
  add Android permissions without discussion. See
  [FOSS and privacy principles](/docs/DEVELOPER_NOTES.md#foss-and-privacy-principles).
- **Backups**: Changes to stored data must keep old backup files importable (see
  [Backup file format](/docs/DEVELOPER_NOTES.md#backup-file-format)).
- **Database changes**: Never break existing users' data. Schema changes in `src/db.ts` must be
  additive or include a migration.
- **Keep PRs focused**: Small, single-purpose changes are easier to review and safer to merge.
- **Documentation**: Add brief comments where logic is non-obvious, especially around
  statistics, time handling and the database.

---

## Checks

Before opening a pull request, run:

```bash
# Everything CI checks: formatting, lint, type check, Expo and licence checks and the tests
npm run verify

# Or one at a time:
npm run format:check   # Prettier (fix with: npm run format)
npm run lint           # ESLint (fix what it can with: npm run lint:fix)
npm test               # Unit tests (Jest)

# Type check + verify dependencies match the Expo SDK + FOSS licence check
npm run check

# Make sure the Android JavaScript bundle builds
npx expo export --platform android
```

Then try your change in the application, in both light and dark mode for UI changes.

A pre-commit hook, set up by `npm install`, lints and formats the files you commit, type checks
the project and runs the related tests. A pre-push hook runs `npm run verify`, the full set of CI
checks, so most problems are caught before they reach CI. See
[Pre-commit hook](docs/DEVELOPER_NOTES.md#pre-commit-hook) and
[Pre-push hook](docs/DEVELOPER_NOTES.md#pre-push-hook) in the developer notes.

### Tests

Tests run with [Jest](https://jestjs.io/) using the `jest-expo` preset. Run one file with
`npm test -- statistics` or see coverage with `npm test -- --coverage`.

| Where                                                   | What                                                                                              |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/__tests__/*.test.ts`                               | Logic: statistics, formatting, backups, CSV, files, database                                      |
| `src/__tests__/*Screen.test.tsx`, `components.test.tsx` | Each screen and component separately, with props and callbacks                                    |
| `__tests__/App.test.tsx`                                | The whole application against an in-memory database: recording, undo, editing, categories, import |

- Add or update tests when you change logic in `src/` — especially statistics, time handling,
  the backup format and the database — and when you change what a screen shows or does.
- UI tests use [React Native Testing Library](https://oss.callstack.com/react-native-testing-library/)
  v14, where `render`, `fireEvent` and `userEvent` calls are async and must be awaited. Find
  elements the way a TalkBack user would: by role and accessibility label
  (`getByRole("button", { name: "Record Sneezing" })`). If a test can't find an element that
  way, the element probably needs a better accessibility label.
- Tests always run in the `Europe/London` time zone (set in `jest.config.js`) so results don't
  depend on your machine. Build timestamps with `at(year, month, day, hour, …)` from
  `test/fixtures.ts`.
- Database tests run the real SQL from `src/db.ts` against an in-memory SQLite database
  (`test/fakeSqlite.ts`, using Node's built-in `node:sqlite`), so Node.js 22.13 or newer is
  needed to run them.
- Native modules (file system, sharing, document picker, date/time picker) are mocked with
  `jest.mock`; shared mocks are in `test/setup.ts`.

When adding or upgrading packages, use `npx expo install <package>` rather than `npm install`, so
versions stay compatible with the Expo SDK. Do not run `npm audit fix --force`; it changes the
Expo SDK version (see the [developer notes](/docs/DEVELOPER_NOTES.md#upgrading-dependencies)).

---

## Reporting Issues

If you find a bug or have a feature request, please
[open an issue](https://github.com/ASPTechInc/Oftly/issues) and include:

- a clear title and description
- steps to reproduce (for bugs)
- expected vs actual behaviour
- screenshots, recordings or logs if helpful
- your Android version and whether you use Expo Go or an installed APK

Please don't post your exported CSV or personal notes; they may contain health information.

---

## Pull Request Checklist

Before submitting your PR, please ensure:

- [ ] `npm test` passes and new logic has tests.
- [ ] `npm run format:check` and `npm run lint` pass.
- [ ] `npm run check` passes (including the FOSS licence check).
- [ ] No new network access, tracking, proprietary dependency or Android permission.
- [ ] `npx expo export --platform android` succeeds.
- [ ] You tested the change in the application (light and dark mode for UI changes).
- [ ] UI changes have accessibility labels/roles and work with TalkBack and the largest font size.
- [ ] Your PR description clearly explains the change.
- [ ] You kept the scope focused and avoided unrelated edits.

---

## Questions or Help

If you have questions or need help setting up the environment, please
use [GitHub Discussions](https://github.com/ASPTechInc/Oftly/discussions) or open an issue.
