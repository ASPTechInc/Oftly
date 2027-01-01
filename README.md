<a id="top"></a>

# Oftly

<img alt="Logo" src="assets/images/icon.png" width="120" height="120" />

[![Open Source](https://img.shields.io/badge/Open%20Source-MIT%20License-green.svg)](LICENSE)

![Continuous Integration](https://github.com/ASPTechInc/Oftly/actions/workflows/ci.yml/badge.svg)

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
  - [Dark mode](#dark-mode)
  - [Light mode](#light-mode)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Running application](#running-application)
  - [Run on an Android phone](#run-on-an-android-phone)
  - [Run on emulator or USB-connected phone (development build)](#run-on-emulator-or-usb-connected-phone-development-build)
- [Build an installable APK](#build-an-installable-apk)
- [Data and privacy](#data-and-privacy)
- [F-Droid metadata](#f-droid-metadata)
- [Contributing and documentation](#contributing-and-documentation)
- [Licence](#licence)
- [Support](#support)

---

[⬇️ Go to bottom](#bottom)

## Overview

Oftly is an Android application built with Expo, React Native and TypeScript to record recurring symptoms or events. It can be quite useful during cold and flu seasons.

---

## Features

- Starter categories: Sneezing, Coughing, Nose blowing, Hiccups
- Add categories, each with an icon; long-press any category, starter ones included, to delete it (and its events)
- One-tap event logging with timestamp and optional note, with a 5-second **Undo** for accidental taps
- SQLite persistence on the device
- Event history filterable by category, with per-category intervals
- **Add previous event** for occurrences you forgot to log, picking the category, time and note
- Edit an event's category, time (native date / time picker, plus quick ±1m/10m/1h/1d nudges) and note; delete events
- Light and dark mode: follow the phone's system setting (default) or choose Light or Dark
- Private by design: no account, no tracking, no Android permissions and no internet permission in release builds (see [PRIVACY_POLICY.md](PRIVACY_POLICY.md))
- Free and open source: MIT-licensed, with only FOSS dependencies (checked in CI) and no Google Play Services
- Today's counts (roll over automatically at midnight), category breakdown, 7-day chart and daily average
- **Backup & restore**: save a full backup file to a folder you choose or share it, then import it later (merge or replace). Oftly is excluded from automatic cloud backups, so you decide where your data goes
- CSV export through Android's share sheet (includes an ISO 8601 timestamp column for spreadsheets/analysis)
- **Settings** tab with backup, export and About (version, licence, source code, privacy policy)

---

## Screenshots

### Dark mode

|                             **Track**                             |                             **History**                             |                             **Statistics**                             |                             **Settings**                             |
| :---------------------------------------------------------------: | :-----------------------------------------------------------------: | :--------------------------------------------------------------------: | :--------------------------------------------------------------: |
| <img src="assets/screenshots/dark-theme/track-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/history-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/statistics-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/more-screen-dark.png" /> |

|                              **New category**                              |                              **Add previous event**                              |                              **Edit event**                              |                              **Import backup**                              |
| :------------------------------------------------------------------------: | :--------------------------------------------------------------------------: | :----------------------------------------------------------------------: | :-------------------------------------------------------------------------: |
| <img src="assets/screenshots/dark-theme/new-category-dialogue-dark.png" /> | <img src="assets/screenshots/dark-theme/add-past-event-dialogue-dark.png" /> | <img src="assets/screenshots/dark-theme/edit-event-dialogue-dark.png" /> | <img src="assets/screenshots/dark-theme/import-backup-dialogue-dark.png" /> |

|                                  **Undo event**                                   |
| :-------------------------------------------------------------------------------: |
| <img src="assets/screenshots/dark-theme/undo-event-toast-dark.png" width="300" /> |

### Light mode

|                              **Track**                              |                              **History**                              |                              **Statistics**                              |                              **Settings**                              |
| :-----------------------------------------------------------------: | :-------------------------------------------------------------------: | :----------------------------------------------------------------------: | :----------------------------------------------------------------: |
| <img src="assets/screenshots/light-theme/track-screen-light.png" /> | <img src="assets/screenshots/light-theme/history-screen-light.png" /> | <img src="assets/screenshots/light-theme/statistics-screen-light.png" /> | <img src="assets/screenshots/light-theme/more-screen-light.png" /> |

|                               **New category**                               |                               **Add previous event**                               |                               **Edit event**                               |                               **Import backup**                               |
| :--------------------------------------------------------------------------: | :----------------------------------------------------------------------------: | :------------------------------------------------------------------------: | :---------------------------------------------------------------------------: |
| <img src="assets/screenshots/light-theme/new-category-dialogue-light.png" /> | <img src="assets/screenshots/light-theme/add-past-event-dialogue-light.png" /> | <img src="assets/screenshots/light-theme/edit-event-dialogue-light.png" /> | <img src="assets/screenshots/light-theme/import-backup-dialogue-light.png" /> |

|                                   **Undo event**                                    |
| :---------------------------------------------------------------------------------: |
| <img src="assets/screenshots/light-theme/undo-event-toast-light.png" width="300" /> |

### Retake the screenshots

After changing the interface, run this to replace the screenshots here and in the store listing:

```bash
./scripts/take_screenshots.sh
```

It installs the release build on an Android emulator, fills it with example events and removes it afterwards.
It needs the Android SDK, Python 3 and Pillow (`python3 -m pip install Pillow`).
If a screen is added or renamed, update the list in [`scripts/screenshots_app.py`](scripts/screenshots_app.py). The
pictures for the store are chosen in [`scripts/screenshots.conf`](scripts/screenshots.conf).

---

## Project structure

```
App.tsx                        Application state, actions (record, undo, backup/import) and tab switching
src/db.ts                      SQLite schema and migrations, queries, transactional backup import
src/types.ts                   Category and event types
src/backup.ts                  Backup contents: build and validate
src/backupDb.ts                Backup file: write and read the SQLite .db file
src/backupFile.ts              Save, share and pick backup files
src/files.ts                   Shared file helpers (share sheet, folder picker, cache clean-up)
src/statistics.ts              Derived counts, intervals and 7-day totals
src/theme.ts                   Light/dark palettes and shared styles (useTheme)
src/icons.ts                   Every Lucide icon the application uses and the category icon set
src/format.ts                  Date, time and duration formatting
src/exportCsv.ts               CSV export
src/statusBarHeight.ts         Status bar height, so content starts below it
src/screens/                   Track, History, Statistics and Settings screens
src/components/                Buttons, category icon, modals (add category, add/edit event), undo toast
plugins/withOfflineRelease.js  Removes the INTERNET permission from release builds
plugins/withAccentColor.js     Gives native Android dialogues (date/time pickers) the application's accent colour
scripts/check-licenses.js      Fails if a shipped dependency is not free/open source
scripts/take_screenshots.sh    Takes the screenshots on an emulator, with example events
test/                          Test helpers: fake SQLite (Node's node:sqlite), fixtures, mocks
```

---

## Requirements

- Node.js 22.13 or newer (the tests use Node's built-in `node:sqlite`)
- npm
- Android phone with Expo Go or Android Studio/emulator

## Running application

### Run on an Android phone

1. Navigate to the project's root directory.
2. Install dependencies:

   ```bash
   npm install

   # Start Expo
   npx expo start
   ```

3. Install **Expo Go** from Google Play on your Android phone.
4. Scan the QR code shown in the terminal/browser using Expo Go.

### Run on emulator or USB-connected phone (development build)

Start the emulator e.g. `~/Android/Sdk/emulator/emulator -avd Pixel_9a &` and wait for it to boot first, then run:

```bash
npm install
npm run android  # = expo run:android
```

## Build an installable APK

Oftly builds entirely from source with free tools: no account or hosted build service is needed.
You need a JDK 17 and the Android SDK (`ANDROID_HOME` set).

```bash
npm ci
npx expo prebuild --platform android --no-install --clean   # generates android/
cd android && ./gradlew :app:assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`. Without your 
keystore it is signed with the debug key, which is fine for testing on your device.

Pushing a version tag (e.g. `v1.0.0`) runs the same steps in GitHub Actions, signs the APK and AAB
and attaches them to a GitHub release with a software bill of materials (SBOM); see
[Releasing the application](docs/DEVELOPER_NOTES.md#releasing-the-application).

> Expo's proprietary hosted EAS Build service also works, but it requires an Expo account and is not
> needed or used by this project.

## Data and privacy

- Event data is stored in the application's local SQLite database (`oftly.db`).
- No account or cloud sync is configured.
- Android's automatic cloud backup is disabled. Uninstalling the application deletes its database, so save a backup file regularly (Settings --> Export backup).
- The application does not automatically detect sneezes or coughs; each event is recorded when the user taps its button.

## F-Droid metadata

This project includes [Fastlane](https://docs.fastlane.tools/getting-started/android/metadata/)
compatible metadata. This ensures that the application's listing, descriptions and changelogs are
maintained directly within source control for FOSS repository compatibility.

Location: `fastlane/metadata/android/en-GB/`

## Contributing and documentation

- [CONTRIBUTING.md](CONTRIBUTING.md): how to set up, check and submit changes
- [docs/DEVELOPER_NOTES.md](docs/DEVELOPER_NOTES.md): architecture, dependency upgrades, releases, application icon
- [docs/BACKUP_FORMAT.md](docs/BACKUP_FORMAT.md): the published backup file specification (a SQLite `.db` file), so other programs can read and write Oftly data
- [CHANGELOG.md](CHANGELOG.md), [SECURITY.md](SECURITY.md), [PRIVACY_POLICY.md](PRIVACY_POLICY.md)
- [Other FOSS projects](docs/FOSS_PROJECTS.md) by the same developer

## Licence

Oftly is released under the [MIT Licence](LICENSE).

The project follows the [REUSE specification](https://reuse.software): source files carry SPDX
copyright and licence headers, other files are covered by [REUSE.toml](REUSE.toml) and CI runs
`reuse lint`. Each release includes a CycloneDX software bill of materials (SBOM) listing every
bundled dependency and its licence.

---

## Support

Developed by [**ASPTechnologies Incorporation**](https://github.com/ASPTechInc 'GitHub ASPTechInc').
If you find Oftly useful,
consider [Supporting the Developer](https://www.buymeacoffee.com/asptechinc). Oftly is and will
always be ad-free.

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/asptechinc)

[🔝 Back to top](#top)

<a id="bottom"></a>
