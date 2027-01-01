# Privacy policy

Last updated: 10-12-2026

Oftly is a free and open source software (FOSS) Android application for logging recurring
symptoms or events, such as sneezing, coughing or hiccups. This privacy policy explains what data
the application handles and how.

## Summary

- Oftly does not require an account or sign-in.
- Oftly does not contain analytics, advertising or crash-reporting trackers.
- Everything you record is stored only on your device.
- Oftly does not use the internet; release builds do not even have the internet permission.
- Oftly is excluded from Android's automatic cloud backup.
- Data leaves the application only when you choose to export or back it up.

## Data we process

Oftly stores the information you enter, in a local SQLite database (`oftly.db`) inside the
application's private storage:

- Categories you track (name and emoji), including the built-in defaults.
- Events: the category, the date and time it occurred and any optional note you add.

Because you may use Oftly to record symptoms, this information can be health-related. It is
never sent to the developer or to any third party by the application.

## Backups and exports

You are in control of every copy of your data. Oftly opts out of Android's automatic cloud
backup, so your records are not copied to Google or any other cloud service by the application or the
operating system.

From the **Settings** tab you can:

- **Export backup**: Writes a backup file (a SQLite `.db` file containing all categories and events)
  into a folder you pick using Android's file picker.
- **Share backup file** and **Export CSV**: Write the file to the application's temporary cache and open
  Android's share sheet, where you choose the destination (for example email, a messaging application or a
  cloud drive). Older temporary export files are deleted the next time you export.
- **Import backup**: Reads a backup file you pick and adds it to (or replaces) the data on this
  device. The file is only read; nothing is uploaded.

Once you save or share a file, it is handled by the folder, application or service you chose, under its privacy policy. Backup and CSV files are not encrypted, so keep them somewhere private.

Android 12 and newer may still copy application data during a direct device-to-device transfer that you
start yourself when setting up a new phone; this does not involve a cloud backup.

## Permissions

Oftly does not request any Android permissions. It has no access to your contacts, location,
camera, microphone, files or other personal data. When you save or import a backup, you pick the
folder or file yourself in Android's system file picker and Oftly can only access what you
picked.

Release builds have no **Internet** permission. Development builds include it only so developers
can load the application from their computer; Oftly makes no network requests in either case. Tapping a
link in the About section (source code, privacy policy) opens it in your web browser.

## Data retention and deletion

- Delete individual events from the **History** tab.
- Long-press a custom category to delete it together with all of its events.
- Importing a backup with **Replace** deletes your current events and custom categories first.
- Uninstalling Oftly or clearing its storage in Android settings deletes all of its data from
  the device. Save a backup first if you want to keep a copy.

## Children

Oftly is a general-purpose tracking tool. It does not collect any personal information from
anyone, including children.

## Medical disclaimer

Oftly is not a medical device and does not diagnose, detect or treat any condition. Events are
recorded only when you tap a button; the application does not detect sneezes, coughs or other events
automatically.

## Open source transparency

You can inspect the source code to verify how data is handled because Oftly is FOSS:

- Repository: https://github.com/ASPTechInc/Oftly

## Changes to this policy

This policy may be updated over time to reflect application changes. The latest version is always kept in
the official repository.

## Contact

For privacy questions or concerns, open an issue at
https://github.com/ASPTechInc/Oftly/issues (please do not include your personal data in it).
