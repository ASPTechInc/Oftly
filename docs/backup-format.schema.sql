-- SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
--
-- SPDX-License-Identifier: MIT

-- Tables of an Oftly backup file, format 1 (a SQLite database).
-- Specification: docs/BACKUP_FORMAT.md
--
-- To create an empty backup that Oftly can import:
--   sqlite3 oftly-backup.db < backup-format.schema.sql
--   sqlite3 oftly-backup.db "INSERT INTO meta VALUES ('app', 'Oftly'), ('format', '1');"

CREATE TABLE meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
CREATE TABLE categories (name TEXT NOT NULL, emoji TEXT NOT NULL, isDefault INTEGER NOT NULL, icon TEXT);
CREATE TABLE events (category TEXT NOT NULL, occurredAt INTEGER NOT NULL, note TEXT NOT NULL);
