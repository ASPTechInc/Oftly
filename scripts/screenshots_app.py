# SPDX-FileCopyrightText: Copyright © 2026-2027 ASPTechnologies Incorporation
#
# SPDX-License-Identifier: MIT
"""Opens every screen of Oftly in turn with example events, for scripts/take_screenshots.sh."""

import random
import sqlite3
import tempfile
from datetime import datetime, timedelta
from pathlib import Path

from screen_driver import (
    APP,
    NotFound,
    adb,
    back,
    dark_mode,
    find,
    hide_keyboard,
    run,
    shell,
    start,
    take_picture,
    tap,
    wait_for,
)

NOW = datetime(2026, 12, 13, 10)
DATABASE = f'/data/data/{APP}/files/SQLite/oftly.db'
BACKUP_NAME = 'oftly-example.backup'
BACKUP = f'/sdcard/Download/{BACKUP_NAME}'
CATEGORIES = [
    ('Coughing', '😷', None, 1),
    ('Headaches', '🤕', None, 0),
    ('Hiccups', '🫧', 'repeat', 1),
    ('Nose blowing', '👃', None, 1),
    ('Sneezing', '🤧', None, 1),
]
NOTES = ['', '', '', 'after running', 'dusty room', 'outdoors', 'after eating']


def example_events():
    """(category, time, note) for about three weeks, always the same ones."""
    today = [
        ('Coughing', 27, 'after running'),
        ('Sneezing', 64, 'outdoors'),
        ('Coughing', 92, ''),
        ('Sneezing', 211, 'dusty room'),
    ]
    events = [(name, NOW - timedelta(minutes=ago, seconds=ago % 50), note) for name, ago, note in today]
    chance = random.Random(4)
    for day in range(1, 24):
        for _ in range(chance.randint(7, 14)):
            name = chance.choices([c[0] for c in CATEGORIES], [8, 1, 1, 5, 7])[0]
            time = (NOW - timedelta(days=day)).replace(hour=7) + timedelta(seconds=chance.randrange(54000))
            events.append((name, time, chance.choice(NOTES)))
    return sorted(events, key=lambda event: event[1])


def milliseconds(time):
    return int(time.timestamp() * 1000)


def fill_database(folder):
    """Replaces what is in the application's database with the example events."""
    shell(f'am force-stop {APP}')
    local = folder / 'oftly.db'
    for suffix in ('', '-wal', '-shm'):
        adb('pull', DATABASE + suffix, str(local) + suffix)
    with sqlite3.connect(local) as database:
        database.execute('DELETE FROM events')
        database.execute('DELETE FROM categories')
        database.executemany('INSERT INTO categories (name, emoji, icon, isDefault) VALUES (?, ?, ?, ?)', CATEGORIES)
        ids = dict(database.execute('SELECT name, id FROM categories'))
        database.executemany(
            'INSERT INTO events (categoryId, occurredAt, note) VALUES (?, ?, ?)',
            [(ids[name], milliseconds(time), note) for name, time, note in example_events()],
        )
    database.execute('PRAGMA wal_checkpoint(TRUNCATE)')
    database.close()
    # Written over the old file, so it keeps its owner
    adb('push', str(local), '/data/local/tmp/oftly.db')
    shell(f'cat /data/local/tmp/oftly.db > {DATABASE}; rm -f {DATABASE}-wal {DATABASE}-shm /data/local/tmp/oftly.db')


def write_backup(folder):
    """A backup file to import, as docs/BACKUP_FORMAT.md describes it."""
    local = folder / BACKUP_NAME
    with sqlite3.connect(local) as database:
        database.executescript("""
            CREATE TABLE meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
            CREATE TABLE categories (name TEXT NOT NULL, emoji TEXT NOT NULL, isDefault INTEGER NOT NULL, icon TEXT);
            CREATE TABLE events (category TEXT NOT NULL, occurredAt INTEGER NOT NULL, note TEXT NOT NULL);
        """)
        database.executemany(
            'INSERT INTO meta VALUES (?, ?)',
            [('app', 'Oftly'), ('format', '1'), ('exportedAt', '2026-12-13T10:00:00.000Z')],
        )
        database.executemany('INSERT INTO categories (name, emoji, icon, isDefault) VALUES (?, ?, ?, ?)', CATEGORIES)
        database.executemany(
            'INSERT INTO events VALUES (?, ?, ?)',
            [(name, milliseconds(time), note) for name, time, note in example_events()],
        )
    database.close()
    adb('push', str(local), BACKUP)


def choose_backup():
    """Finds the backup in Android's file screen."""
    tap('Import backup', pause=3)
    if find(BACKUP_NAME) is None:
        tap('Show roots')
        tap('Downloads', pause=2)
    tap(BACKUP_NAME, pause=2)
    if find('MERGE') is None and find('Merge') is None:
        raise NotFound('the backup was not accepted')


def take_pictures():
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        # The first start makes the database
        start(pause=5)
        fill_database(folder)
        write_backup(folder)
        for theme in ('light', 'dark'):
            dark_mode(theme == 'dark')

            def picture(name, theme=theme):
                take_picture(f'{theme}-theme/{name}-{theme}')

            start(pause=4)
            wait_for('Record coughing')
            picture('track-screen')
            tap('Add previous event')
            picture('add-past-event-dialogue')
            back()
            tap('New category')
            hide_keyboard()
            picture('new-category-dialogue')

            start(pause=4)
            tap('History')
            picture('history-screen')
            tap('Coughing', index=1)
            hide_keyboard()
            picture('edit-event-dialogue')

            start(pause=4)
            tap('Statistics')
            picture('statistics-screen')
            tap('Settings')
            picture('more-screen')
            choose_backup()
            picture('import-backup-dialogue')

            # Last, because it adds an event
            start(pause=4)
            tap('Record coughing', pause=0.6)
            picture('undo-event-toast')
            fill_database(folder)
        shell(f'rm -f {BACKUP}')


if __name__ == '__main__':
    run(take_pictures)
