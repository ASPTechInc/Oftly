## Table of Contents

- [Overview](#overview)
- [FOSS and privacy principles](#foss-and-privacy-principles)
- [Architecture](#architecture)
- [Backup file format](#backup-file-format)
- [Useful commands for developers](#useful-commands-for-developers)
- [Using a different GitHub account from VS Code](#using-a-different-github-account-from-vs-code)
- [Upgrading dependencies](#upgrading-dependencies)
- [Android permissions](#android-permissions)
- [Publishing on F-Droid](#publishing-on-f-droid)
- [Updating application version notes](#updating-application-version-notes)
- [Releasing the application](#releasing-the-application)
- [Application icon](#application-icon)
  - [Configuring the icon in app.json](#configuring-the-icon-in-appjson)
  - [Adaptive icon safe zone](#adaptive-icon-safe-zone)
  - [Using GIMP to resize the logo](#using-gimp-to-resize-the-logo)
- [Test GitHub workflows locally](#testing-github-workflows-locally)
- [Stop tracking files in Git](#stop-tracking-files-in-git)
- [Convert .mp4 to .gif](#convert-mp4-to-gif)

---

## Overview

This document describes how Oftly is put together and the day-to-day tasks needed to work on
and release it. It complements the [README](/README.md) and [CONTRIBUTING](/CONTRIBUTING.md).

Oftly is a **managed Expo** application written in **TypeScript**. There is no committed `android/`
folder: the native project is generated from `app.json` by `npx expo prebuild` when needed
(Continuous Native Generation). Change native settings (package name, permissions, icon, version)
in `app.json`, not in generated Gradle or manifest files.

---

## FOSS and privacy principles

Oftly is free and open-source software and is built so that users fully control their data.
Keep these properties when changing the application; CI enforces the ones marked ✔.

- **Offline only** No feature may make network requests. Release builds have no `INTERNET`
  permission (`plugins/withOfflineRelease.js`), so a network call would simply fail.
- **No tracking** No analytics, crash reporting, ads or update checks (do not add `expo-updates`,
  `expo-insights`, Firebase or Sentry).
- **No proprietary code** No Google Play Services, Firebase or closed-source SDKs. ✔ Every
  production dependency must have a free/open-source licence (`npm run licenses`).
- **User-controlled backups.** Android auto-backup is off (`android.allowBackup: false`). Users
  back up and restore with files they choose (Settings tab). Never upload or sync data automatically.
- **Minimal permissions** Use system pickers (Storage Access Framework, document picker, share
  sheet) instead of storage permissions. ✔ Extra permissions are blocked in `app.json`.
- **Data portability** Backups use a documented SQLite `.db` format; CSV export is for
  spreadsheets.
- **No telemetry from tooling** Set `EXPO_NO_TELEMETRY=1` in your shell to stop the Expo CLI
  sending usage data (CI already does).

---

## Architecture

### State lives in `App.tsx`

`App.tsx` owns all application state (categories, events, the current tab, the undo toast, which modal is
open) and every action that writes to the database. After each write it calls `refresh()`, which
reloads categories and events from SQLite. Screens are presentational: they receive data and
callbacks as props.

| File                                  | Responsibility                                                    |
| ------------------------------------- | ----------------------------------------------------------------- |
| `src/screens/TrackScreen.tsx`         | Category cards, record buttons, note field, "Add previous event"      |
| `src/screens/HistoryScreen.tsx`       | Filterable, sortable event list, intervals, add and export        |
| `src/screens/StatisticsScreen.tsx`    | Today / 7-day statistics                                          |
| `src/screens/SettingsScreen.tsx`      | Appearance, backup & restore, CSV export, About                   |
| `src/components/EventEditorModal.tsx` | Shared add-past-event / edit-event form, date-time picker         |
| `src/components/AddCategoryModal.tsx` | New category form with the icon picker                            |
| `src/components/CategoryIcon.tsx`     | A category's icon or its emoji when it has no known icon         |
| `src/components/PrimaryButton.tsx`    | Filled (primary) and outlined (secondary) buttons                 |
| `src/components/UndoToast.tsx`        | 5-second undo after recording                                     |

### Database (`src/db.ts`)

A single SQLite database, `oftly.db`, opened with `expo-sqlite`:

- `categories(id, name UNIQUE, emoji, icon, isDefault)` — the four starter categories are inserted
  on first launch only (recorded by the `defaultCategoriesSeeded` setting). Like any other category
  they can be deleted and they are not recreated afterwards. `isDefault` only affects sort order.
  `icon` is a Lucide icon name (see [Icons](#icons-srciconsts)) or `NULL`; a category without a
  known icon shows its `emoji`. Of the starter categories only Hiccups has an icon; the others
  keep their emoji.
- `events(id, categoryId, occurredAt, note)` — `occurredAt` is a Unix timestamp in
  **milliseconds**. Indexed by time and by `(categoryId, occurredAt)`.

Schema changes must keep existing users' data readable. `CREATE TABLE IF NOT EXISTS` does not
alter existing tables, so new columns need an explicit migration in `initDatabase`. The `icon`
column shows the pattern: read `PRAGMA table_info(categories)` and run `ALTER TABLE … ADD COLUMN`
only if the column is missing, so the migration is safe to run on every launch.

### Files (`src/files.ts`, `src/backupFile.ts`, `src/exportCsv.ts`)

- **Save to device** uses the Android Storage Access Framework: the user picks a folder, so no
  storage permission is needed.
- **Share** writes a temporary file named `oftly-*` to the cache and opens the share sheet.
  Old `oftly-*` files are deleted before each new export so copies of health data don't pile up.
- **Import** uses `expo-document-picker` (copy to cache), reads the file, deletes the copy and
  validates it with `readBackupDatabase` before anything touches the database.

### Statistics (`src/statistics.ts`)

`computeStats(events, now)` derives every number shown in the UI in one pass over the events,
which are sorted newest first. It is memoised on `events` and `now`. `now` ticks every 30 seconds
and when the application returns to the foreground, so "today" rolls over at midnight without a reload.

### Theming (`src/theme.ts`)

`useTheme()` returns the light or dark palette and a matching `StyleSheet`, following the system
setting (`userInterfaceStyle: "automatic"` in `app.json`). Both stylesheets are created once and
cached. Add new colours to **both** palettes. `expo-system-ui` must stay installed, otherwise
standalone Android builds are stuck in light mode.

Never hard-code colours in components; take them from `useTheme().colors` (icons need a `color`
prop, so this applies to them too). Filled buttons are for the main action on a screen or card
("Record …", primary buttons); secondary actions use the outlined `secondary` style.

### Icons (`src/icons.ts`)

Icons come from [Lucide](https://lucide.dev/icons/) (`lucide-react-native`, ISC licence), drawn
with `react-native-svg` (MIT).

- **Import icons only from `src/icons.ts`**, never from `lucide-react-native` directly. That file
  imports each icon from its module (`lucide-react-native/icons/<name>`). Metro does not
  tree-shake, so importing from the package root would bundle all ~1,600 icons (it doubled the
  Android bundle, from 2 MB to 4.5 MB). To use a new icon, add its import and export there.
- **`CATEGORY_ICONS`** is the set offered in the new-category picker, keyed by the Lucide name that
  is stored in the database and in backups. Never rename or remove a key: saved categories would
  lose their icon and fall back to their emoji. Adding keys is safe.
- **Jest** cannot load Lucide's ES-module (`.mjs`) build, so `jest.config.js` maps
  `lucide-react-native` imports to the package's CommonJS build. The application itself is unaffected.

### Time handling

Events cannot be in the future: the editor clamps every time to `Date.now()`. On Android the
date and time are chosen with two native dialogues (`DateTimePickerAndroid.open`); on iOS an inline
picker is shown.

Dates and times are shown in the device's time zone in one fixed style, "13 Dec, 2026 ·
2:33:38 PM" (`formatDate` and `formatTime` in `src/format.ts`). They are built by hand instead of
with `toLocaleString`, so they don't change with the phone's language or between Android versions.
"Today" and the 7-day statistics use local calendar days; use `addDays`, not `DAY_MS`, to move
between days, because days on which the clocks change are 23 or 25 hours long. To check time zone
handling on the emulator, change its zone, e.g. `adb shell cmd alarm set-timezone Pacific/Kiritimati`
(UTC+14).

---

## Backup file format

The backup format is a published specification:
[docs/BACKUP_FORMAT.md](/docs/BACKUP_FORMAT.md). Backups are SQLite `.db` files (format 1).
`buildBackup` in `src/backup.ts` collects the data, `src/backupDb.ts` writes and reads the
database file and `validateBackup` in `src/backup.ts` checks what was read.

`importBackup` in `src/db.ts` runs in one transaction: either everything is imported or nothing
changes. **Merge** skips events identical to an existing one (same category, time and note), so
importing the same file twice is harmless. **Replace** deletes all events and categories first,
so afterwards the application holds exactly what the backup contains.

When a change would make older versions misread a file (renaming, removing or changing the meaning
of a field), increment `BACKUP_FORMAT`, update `src/backupDb.ts` and the specification and note the
change in the CHANGELOG. Backups from a newer format are rejected with a "newer version" message
instead of being misread. An optional column that older readers ignore, like `categories.icon`,
needs no new format number: readers must accept files without it.

---

## Useful commands for developers

| Command                                | What it does                                             |
| -------------------------------------- | -------------------------------------------------------- |
| `npx expo start`                       | Start Metro; scan the QR code with Expo Go               |
| `npm run android`                      | Start and open on a connected device / emulator          |
| `npm test`                             | Run the unit tests (Jest)                                |
| `npm run typecheck`                    | TypeScript only                                          |
| `npm run lint` / `npm run lint:fix`    | ESLint: report problems / fix what can be fixed          |
| `npm run format` / `format:check`      | Prettier: format every file / only check                 |
| `npm run verify`                       | Everything CI checks: format, lint, check and tests      |
| `npm run check`                        | TypeScript + Expo SDK version check + FOSS licence check |
| `npm run licenses`                     | Only the FOSS licence check for shipped dependencies     |
| `npx expo export --platform android`   | Build the Android JS bundle (what CI runs)               |
| `npx expo install <pkg>`               | Add a package at the SDK-compatible version              |
| `npx expo prebuild --platform android` | Generate `android/` locally (git-ignored)                |
| `npx expo-doctor`                      | Check the project for common Expo configuration problems |

### Pre-commit hook

`npm install` sets up a [husky](https://typicode.github.io/husky/) pre-commit hook
(`.husky/pre-commit`). Before each commit it:

1. runs ESLint (with `--fix`) and Prettier on the staged files only, through lint-staged
   (`.lintstagedrc.js`) and adds the fixes to the commit;
2. type checks the whole project, because a change in one file can break another;
3. runs the Jest tests related to the staged files (CI runs the full suite).

Prettier owns formatting and ESLint's formatting rules are turned off. Markdown files are not
formatted by Prettier (see `.prettierignore`): they are wrapped by hand. In an emergency, skip the
hook with `git commit --no-verify`; CI still runs every check.

### Pre-push hook

`npm install` also sets up a pre-push hook (`.husky/pre-push`). Before each push it runs
`npm run verify`: Prettier and ESLint on the whole repo, the type check, `expo install --check`,
the licence check and the full Jest suite. It takes about a minute. If it fails on
`expo install --check` right after pulling, run `npm ci` to bring `node_modules` up to the
lockfile. In an emergency, skip it with `git push --no-verify`; CI still runs every check.

---

## Using a different GitHub account from VS Code

The GitHub CLI (`gh`) and VS Code store their logins separately, so `gh` and Git can use one account while VS Code
stays signed in to another.

1. In your browser, sign in to GitHub as the account that has access to this repository. Then log in with `gh` and make
   Git use that login:

   ```bash
   gh auth login --hostname github.com --git-protocol https --web
   gh auth setup-git
   ```

2. Check the account. The remote should start with `https://github.com/`; with `git@github.com:`, your SSH key decides
   the account instead.

   ```bash
   gh auth status
   git remote -v
   ```

3. Set the commit author for this repository only, because logging in does not change it:

   ```bash
   git config user.name "Your Name"
   git config user.email "you@example.com"
   ```

If Git still uses the wrong account:

- **VS Code supplies a separate login:** add these to your VS Code _user_ settings (not `.vscode/`) and open a new
  terminal. Extensions stay signed in.

  ```json
  "github.gitAuthentication": false,
  "git.terminalAuthentication": false
  ```

- **A token overrides `gh`:** if `gh auth status` mentions `GH_TOKEN` or `GITHUB_TOKEN`, run
  `unset GH_TOKEN GITHUB_TOKEN` and remove it from your shell's startup file.
- **`gh` has several accounts:** choose one with `gh auth switch --user USERNAME`.

---

## Upgrading dependencies

Expo pins compatible versions of React, React Native and every `expo-*` module for each SDK.

- **Never run `npm audit fix --force`.** It upgrades or downgrades packages one at a time and
  produces an incompatible mix (e.g. an old Expo SDK with a newer React Native).
- **Minor/patch updates**: `npx expo install --fix`
- **SDK upgrade**: `npm install expo@^<new-sdk>` then `npx expo install --fix`, then
  `npm run check`. Read the Expo SDK release notes for breaking changes.

`package.json` has an `overrides` entry forcing `minimatch` to `^11.0.8`. It patches a moderate
advisory in a build-time dependency of `expo` (`@expo/fingerprint`). Remove the override once
`npm ls minimatch` shows Expo depending on a fixed version without it.

---

## Android permissions

`app.json` sets `android.permissions` to `[]` and lists `blockedPermissions` so the APK does not
request storage, vibration or "draw over other applications" permissions that Expo libraries add by
default.

`INTERNET` is still in the main manifest because debug builds load JavaScript from Metro. The
config plugin [`plugins/withOfflineRelease.js`](/plugins/withOfflineRelease.js) writes
`android/app/src/release/AndroidManifest.xml` during prebuild, which removes `INTERNET` from
release builds only. Expo Go is unaffected (it is a separate application).

If a new feature needs a permission, add it to `android.permissions`, remove it from
`blockedPermissions` and update [PRIVACY_POLICY.md](/PRIVACY_POLICY.md). Think twice: a
permission is a privacy cost for every user.

To see the final permission list of a release build:

```bash
npx expo prebuild --platform android --no-install
cd android && ./gradlew :app:processReleaseMainManifest
grep uses-permission app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml
```

---

## Publishing on F-Droid

Oftly is designed to meet the [F-Droid inclusion policy](https://f-droid.org/docs/Inclusion_Policy/):
FOSS licence, only FOSS dependencies, no proprietary Google libraries, no tracking and no
network use (so no anti-features).

- **Store listing**: F-Droid reads the title, descriptions, changelogs and images from
  [`fastlane/metadata/android/en-GB/`](/fastlane/metadata/android/en-GB/). Before submitting, add
  `images/icon.png` (512 × 512) and phone screenshots in `images/phoneScreenshots/`.
- **Build recipe**: F-Droid builds from source. The steps are the same as the release workflow:
  `npm ci`, `npx expo prebuild --platform android --no-install`, then
  `cd android && ./gradlew assembleRelease`. The offline-release plugin runs during prebuild, so
  F-Droid's build has no `INTERNET` permission either.
- **Versioning**: F-Droid detects new versions from git tags (`v1.0.0`) and `versionCode` in
  `app.json`; keep them in step (see [Updating application version notes](#updating-application-version-notes)).
- **Submission**: open a merge request against
  [fdroiddata](https://gitlab.com/fdroid/fdroiddata) with a `metadata/com.asptechinc.oftly.yml`
  file describing the build. React Native builds need Node.js in the build environment; follow
  F-Droid's current guidance for React Native applications when writing the recipe.
- **Reproducible builds** (optional): if you want F-Droid to ship your signed APK, the build
  must be reproducible; otherwise F-Droid signs the APK with its key. Users cannot switch
  between F-Droid and GitHub builds without reinstalling, because the signatures differ, so tell
  them to save a backup first.

---

## Updating application version notes

To release a new version:

1. Add an entry for the new version to [CHANGELOG.md](/CHANGELOG.md).
2. In [app.json](/app.json), update `expo.version` (e.g. `1.1.0`) and increment
   `expo.android.versionCode` by one. Google Play rejects uploads whose `versionCode` is not
   higher than the previous one.
3. Add a changelog text file for the store listing in
   [fastlane/metadata/android/en-GB/changelogs](/fastlane/metadata/android/en-GB/changelogs).
   Name it after the new **versionCode** (e.g. `2.txt`) and keep it under 500 characters.

---

## Releasing the application

The [release.yml](/.github/workflows/release.yml) workflow generates the native project with
`expo prebuild`, signs the release build with your upload key and attaches the APK and AAB to a
GitHub release.

### Create a keystore file

> Replace `keystore.jks` and `key-alias` with your desired values. Keep the keystore and its
> passwords safe; you need the same key for every future update.

```bash
keytool -genkeypair \
  -v \
  -keystore keystore.jks \
  -alias key-alias \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

### Encode the keystore file

The workflow decodes this value back into a keystore on the runner.

```bash
base64 -i keystore.jks | tr -d '\n' > keystore.base64
```

### Create environment secrets in the GitHub repository

In **Settings --> Environments**, create an environment called `release` and add these secrets to it. Do
not add them as repository secrets because the approval described in the next section only protects
secrets stored in the `release` environment.

```txt
KEYSTORE_CONTENT   # contents of keystore.base64
KEYSTORE_PASSWORD
KEY_ALIAS
KEY_PASSWORD
```

### Require approval for each release

With this, the signing key cannot be used until a reviewer agrees, even if someone manages to push a tag. In
**Settings --> Environments --> release**:

1. Tick **Required reviewers**, add yourself (and anyone else who may approve) and save.
2. Leave **Prevent self-review** off if you are the only maintainer. Otherwise, you could not approve your
   releases.
3. Untick **Allow administrators to bypass configured protection rules**.
4. Under **Deployment branches and tags**, choose **Selected branches and tags** and add a tag rule `v*`.

After you push a version tag, the workflow stops at **Waiting for review**. Open it under **Actions**,
check that the tag and commit are yours, then choose **Review deployments --> release --> Approve and
deploy**.

### Create an application release

Push a tag `v<version>` that matches `expo.version` in `app.json` and points at a commit on
`main`. The workflow fails if the tag and `app.json` disagree.

```bash
git checkout main
git tag v1.0.0
git push origin v1.0.0
```

#### Rebuild an existing tag

> Replace v1.0.0 with the actual tag version. Make sure all commits have been pushed to GitHub
> first so that the tag includes the latest changes.

If there are new commits on `main` since the tag was created, move the tag to the latest commit:

```bash
git tag -f v1.0.0 && git push origin v1.0.0 --force
```

If the tag already points at the latest commit, the force push does nothing ("Everything
up-to-date") and the release workflow does not run. Delete the tag on GitHub and push it again
instead, so GitHub sees a new tag:

```bash
git push origin :refs/tags/v1.0.0
git tag -f v1.0.0
git push origin v1.0.0
```

The existing GitHub release for the tag is updated with the new build; you do not need to delete
it first.

### Building without GitHub Actions

Build from source locally with `npx expo prebuild --platform android --no-install --clean`
followed by `./gradlew :app:assembleRelease` in `android/` (see the README). Use one signing key
consistently, whichever route you choose. The project does not use Expo's hosted EAS Build service.

---

## Application icon

### Configuring the icon in app.json

Expo generates every launcher icon size (legacy `mipmap-*` PNGs and the adaptive-icon XML) from
`app.json`, so you do not create Android resource files by hand. Add your artwork to an
`assets/` folder and reference it:

```json
{
  "expo": {
    "icon": "./assets/icon.png",
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#16233A"
      }
    }
  }
}
```

- `icon`: a 1024 × 1024 PNG, used for legacy launchers and the store.
- `adaptiveIcon.foregroundImage`: a 1024 × 1024 PNG with a **transparent** background and the
  logo padded inside the safe zone (see below).
- `adaptiveIcon.backgroundColor`: the colour shown behind the foreground; currently Oftly's
  deep navy `#16233A`, with the tally drawn in coral `#FF7F50`.

Run `npx expo prebuild --clean` (or rebuild) after changing icons.

### Adaptive icon safe zone

Android launchers apply their mask to adaptive icons:

```text
       square
    ┌───────────┐
    │           │
    │   LOGO    │
    │           │
    └───────────┘

       circle
       ╭───────╮
      /         \
     |   LOGO    |
      \         /
       ╰───────╯

    rounded square
    ╭───────────╮
    │           │
    │   LOGO    │
    │           │
    ╰───────────╯
```

Keep the important part of the logo within roughly the central two-thirds of the canvas (about
680 × 680 of a 1024 × 1024 image or 350 × 350 of a 512 × 512 one) so that no mask cuts it off.
The steps below work for any canvas size.

### Using GIMP to resize the logo

A 512×512 size logo or of any other size can be resized with GIMP while keeping the canvas at
512×512 while making the actual logo smaller by adding transparent padding around it. It can be
done using GIMP.

#### Expected result

Start with:

```text
512 × 512 PNG
┌──────────────────────────────┐
│                              │
│      ██████████████████      │
│      ██████████████████      │
│      ██████████████████      │
│                              │
└──────────────────────────────┘
```

Make it something like:

```text
512 × 512 PNG
┌──────────────────────────────┐
│                              │
│                              │
│          ████████            │
│          ████████            │
│          ████████            │
│                              │
│                              │
└──────────────────────────────┘
```

The area around the logo remains **transparent**.

Then Android puts that foreground over the background colour.

#### Step 1. Open your logo in GIMP

In GIMP:

**File --> Open**

Select your 512×512 PNG.

First check:

**Image --> Image Properties**

You should see:

```text
Width: 512 px
Height: 512 px
```

---

#### Step 2. Make sure the image has transparency

Look at the Layers panel.

Right-click your logo layer.

If you see:

**Add Alpha Channel**

click it.

If you instead see:

**Remove Alpha Channel**

then the layer already has transparency.

---

#### Step 3. Duplicate the original layer

Before changing anything, duplicate the layer to have a backup if anything goes wrong:

**Layer --> Duplicate Layer**

You'll now have something like:

```text
Layers
────────────────────
Logo copy       ← work on this
Logo            ← original backup
────────────────────
```

You can hide the original layer by clicking its eye icon.

---

#### Step 4. Scale the logo itself using Layer

Select the logo layer and use:

**Layer --> Scale Layer**

You'll get a dialogue.

If your current logo layer is 512×512, you can change it to something smaller.
350 px x 350 px is the recommended resize option.

For example:

```text
Width: 350 px
Height: 350 px
```

Make sure the **chain/link icon is locked**, so the aspect ratio stays correct.

Then click:

**Scale**

Now your logo layer is 350×350.

---

#### Step 5. Centre the smaller logo

Use:

**Layer --> Layer to Image Size**

This makes the layer's canvas 512×512 again while preserving the smaller logo.

Then use:

**Alignment Tool**

or manually position the logo in the centre.

An easier method in recent GIMP versions is:

**Tools --> Transform Tools --> Align**

Select the logo layer and align it:

```text
Horizontal: Centre
Vertical: Centre
```

You want:

```text
512 × 512 canvas

┌──────────────────────────────┐
│                              │
│                              │
│           ██████             │
│          ████████            │
│           ██████             │
│                              │
│                              │
└──────────────────────────────┘
```

---

#### Step 6. Alternatively, use GIMP's Scale Tool

Select the **Scale Tool**:

**Tools --> Transform Tools --> Scale**

Then click on your logo.

You can interactively shrink it.

For example, start with:

```text
512 × 512
```

and experiment with:

```text
400 × 400
350 × 350
300 × 300
```

until the visual size looks right.

Remember: **the actual logo doesn't necessarily need to be a particular pixel size**. What matters
is how large it appears once Android applies its launcher mask.

---

#### Step 7. Important: Don't make the white background part of the PNG

This is particularly important for adaptive icons.

Your final foreground PNG should look like:

```text
ic_launcher_foreground.png

512 × 512

┌──────────────────────────────┐
│                              │
│                              │
│           YOUR               │
│           LOGO               │
│                              │
│                              │
└──────────────────────────────┘

       transparent
```

**Not:**

```text
┌──────────────────────────────┐
│            WHITE             │
│                              │
│           LOGO               │
│                              │
│            WHITE             │
└──────────────────────────────┘
```

The background colour comes from `android.adaptiveIcon.backgroundColor` in `app.json`.

---

#### Step 8. Export it from GIMP

Once you're happy with the size:

**File --> Export As**

Name it:

```text
ic_launcher_foreground.png
```

Put it in the project's `assets/` folder and reference it from `app.json` as described in
[Configuring the icon in app.json](#configuring-the-icon-in-appjson).

When exporting, make sure you're keeping the **alpha/transparency**.

If GIMP shows an option related to saving transparency, don't remove it.

---

#### Step 9. What size should the logo be?

For a 512×512 foreground, start around:

##### Option A — moderately small

```text
Logo: ~350 × 350
Canvas: 512 × 512
```

##### Option B — noticeably smaller

```text
Logo: ~300 × 300
Canvas: 512 × 512
```

##### Option C — quite small

```text
Logo: ~250 × 250
Canvas: 512 × 512
```

---

---

## Testing GitHub workflows locally

[**`act`**](https://github.com/nektos/act) runs your `.github/workflows/` files locally inside
Docker containers, without pushing to GitHub or using Actions minutes.

### Installation

- **macOS (Homebrew)**
  ```bash
  brew install act
  ```
- **Linux**
  ```bash
  curl -s https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash
  ```
- **Windows (Chocolatey / Scoop)**
  ```bash
  choco install act
  # or
  scoop install act
  ```

### Add to path

```bash
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

### Create hidden files

Create these files in the project root directory.

.secrets

```bash
# Contents of .secrets
GITHUB_TOKEN=<github-personal-access-token>
```

### Add your user to the docker group

```bash
# Add your user to the docker group
sudo usermod -aG docker $USER

# Install 'newgrp' command
sudo apt install util-linux-extra

# Apply the group changes
newgrp docker

# Verify the fix
docker ps
```

> If changes do not take effect, log out and log back in

### Common commands

> Alternatively, the `act` command can be executed as `~/bin/act`

```bash
# List all jobs in the workspace
act -l

# Run the CI job (type check + Android bundle) as for a pull request
act pull_request -j check -W .github/workflows/ci.yml

# Run the spell check
act pull_request -W .github/workflows/typos.yml

# Dry run of the release workflow (shows steps without executing them)
act push --secret-file .secrets -n -W .github/workflows/release.yml

# If you get "DNS error" or "Name resolution failure", try host networking:
# act pull_request -j check -W .github/workflows/ci.yml --network host
```

> [!NOTE]
> Given that `act` uses Docker containers to run workflows, you will need **Docker** (or an
> alternative like Podman) installed and running. A full release build also needs the Android SDK
> inside the container, so it is easier to test releases on GitHub with a throwaway tag.

---

## Stop tracking files in Git

The command, `git rm -r --cached <name-of-file-or-directory>` will remove the specified file or
folder from Git's index (the staging area) without deleting the actual files from your computer.

> The commands must be executed in the project root directory

```bash
# e.g. stop tracking a generated android/ folder that was committed by mistake
# (it is listed in .gitignore because `expo prebuild` regenerates it)

git rm -r --cached android/

# Commit the change
git commit -m "Stop tracking generated android/ directory"
```

---

## Convert MP4 to GIF

### Install ffmpeg & gifsicle

- Linux (Ubuntu/Debian): `sudo apt update && sudo apt install ffmpeg gifsicle`
- macOS: `brew install ffmpeg gifsicle`
- Windows: Install via `winget install ffmpeg` or download from [ffmpeg.org](https://ffmpeg.org/).

```bash

ffmpeg -i input.mp4 -vf "fps=15,scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse" output.gif

# Lossy compression
gifsicle -O3 --lossy=80 output.gif -o optimised.gif
```

### Insert GIF in README.md

```html
<p align="center">
  <img src="optimised.gif" width="600" alt="Application demo" />
</p>
```
