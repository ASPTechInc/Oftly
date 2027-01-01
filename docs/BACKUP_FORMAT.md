# Oftly backup file format

**Current version: format 1** (SQLite database).

This document specifies the file that Oftly writes with **Settings --> Export backup** or
**Share backup file** and reads with **Settings --> Import backup**. It is published so that other
programs can read your Oftly data and produce files that Oftly can import. Your data is never
locked into the application.

The key words "MUST", "SHOULD" and "MAY" are used as described in
[RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

## File

- A backup is a single [SQLite 3 database file](https://www.sqlite.org/fileformat.html). It can
  be opened with any SQLite tool, such as the `sqlite3` command-line program or DB Browser for
  SQLite.
- Oftly names files `oftly-backup-YYYY-MM-DD.db`. The name has no meaning; readers MUST NOT rely
  on it and Oftly recognises a backup by its contents.
- Backups are not encrypted. Anyone with the file can read it.
- The file has its simple tables. It is not a copy of Oftly's internal database, whose layout
  may change between versions.

## Tables

The same statements are in [backup-format.schema.sql](backup-format.schema.sql), which can be run
with `sqlite3` to create an empty backup file.

```sql
CREATE TABLE meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
CREATE TABLE categories (name TEXT NOT NULL, emoji TEXT NOT NULL, isDefault INTEGER NOT NULL, icon TEXT);
CREATE TABLE events (category TEXT NOT NULL, occurredAt INTEGER NOT NULL, note TEXT NOT NULL);
```

### meta

One row per key. Values are text.

| Key          | Required | Meaning                                                         |
| ------------ | -------- | --------------------------------------------------------------- |
| `app`        | yes      | Always `Oftly`. Identifies the file.                            |
| `format`     | yes      | Format version, `1` for this specification.                     |
| `exportedAt` | no       | When the file was written, ISO 8601 in UTC. Informational only. |

### categories

| Column      | Meaning                                                                          |
| ----------- | -------------------------------------------------------------------------------- |
| `name`      | 1–40 characters after trimming whitespace. Unique, ignoring case.                |
| `emoji`     | Shown when the category has no usable `icon`. Empty means `📌`. At most 16 UTF-16 code units. |
| `isDefault` | `1` for Oftly's starter categories (sorted first), otherwise `0`.                |
| `icon`      | Optional. A [Lucide](https://lucide.dev/icons/) icon name such as `heart-pulse`: lowercase letters, digits and `-`, at most 40 characters. `NULL` or a name the reader doesn't offer means show `emoji`. |

### events

| Column       | Meaning                                                                       |
| ------------ | ----------------------------------------------------------------------------- |
| `category`   | Name of the event's category, matched to `categories.name` ignoring case.     |
| `occurredAt` | When it happened, in milliseconds since 1970-01-01T00:00:00Z. Greater than 0. |
| `note`       | Free text, may be empty. At most 2000 UTF-16 code units.                      |

Events reference categories **by name**, not by a database id, so a backup can be restored on any
device. Times are absolute (UTC); the device's time zone is applied only when displaying them.

## Example

```sql
INSERT INTO meta VALUES ('app', 'Oftly'), ('format', '1'), ('exportedAt', '2026-12-10T09:30:00.000Z');
INSERT INTO categories (name, emoji, isDefault, icon) VALUES ('Hiccups', '🫧', 1, 'repeat'), ('Sneezing', '🤧', 1, NULL);
INSERT INTO events VALUES ('Sneezing', 1765358400000, 'dusty room'), ('Hiccups', 1765362000000, '');
```

## Rules for writers

A programme that writes Oftly backups:

- MUST create the three tables above as ordinary tables (not views).
- MUST set `format` to the highest version whose rules it follows (currently `1`).
- SHOULD list every category used by an event in `categories`.
- SHOULD write events in chronological order (Oftly does), though readers MUST NOT depend on it.
- MAY add other tables or columns; readers ignore them.

## Rules for readers

A programme that reads Oftly backups (Oftly's reader is `readBackupDatabase` in
[`src/backupDb.ts`](../src/backupDb.ts), which checks the data with `validateBackup` in
[`src/backup.ts`](../src/backup.ts)):

- MUST reject the file if it is not a SQLite database, lacks one of the three tables, `app` is not
  `Oftly` or `format` is not a positive integer.
- MUST reject the file if `format` is **greater** than the highest version it understands, rather
  than guessing. Oftly tells the user to update the application.
- SHOULD read only the three tables and not run views or triggers from a file it did not write.
- SHOULD trim whitespace from names and notes and treat category names case-insensitively.
- SHOULD keep the first of any categories whose names differ only in case.
- SHOULD create a category (emoji `📌`) for an event whose category is not listed.
- SHOULD round `occurredAt` to a whole number of milliseconds.
- MUST accept a `categories` table without the `icon` column, which is optional. Oftly gives
  restored starter categories their icon if they still have their original name and emoji.

## Importing into Oftly

Oftly imports a backup in a single database transaction, so either everything is imported or
nothing changes. The user chooses:

- **Merge**: adds categories and events to the existing data, skipping any event identical to an
  existing one (same category, time and note). Importing the same file twice is harmless.
- **Replace**: deletes all events and categories first, then imports, so afterwards Oftly holds
  exactly what the backup contains.

## Versioning

The format number changes only when a change would make older readers misread a file, such as
renaming, removing or changing the meaning of a field. Adding an optional field does not change it.

Each new version is added to this document and noted in the [CHANGELOG](../CHANGELOG.md).

| Format | Oftly version | Changes                                 |
| ------ | ------------- | --------------------------------------- |
| 1      | 1.0.0         | Initial format: a SQLite database file. |

## Related: CSV export

**Settings --> Export CSV** writes a spreadsheet-friendly copy of events. It is for analysis only and
cannot be imported. Use a backup file to move data between devices or programs.
