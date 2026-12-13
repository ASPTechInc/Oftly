// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { at } from "../../test/fixtures";
import {
  DAY_MS,
  addDays,
  ago,
  dayStart,
  duration,
  errorMessage,
  formatDate,
  formatLongDate,
  formatRelativeDay,
  formatTime,
} from "../format";

describe("addDays", () => {
  it("returns local midnight a number of days later or earlier", () => {
    expect(addDays(at(2026, 6, 15, 13, 30), 1)).toBe(at(2026, 6, 16));
    expect(addDays(at(2026, 6, 15, 13, 30), -1)).toBe(at(2026, 6, 14));
    expect(addDays(at(2026, 6, 15, 13, 30), 0)).toBe(at(2026, 6, 15));
  });

  it("crosses month and year ends", () => {
    expect(addDays(at(2026, 1, 1), -1)).toBe(at(2025, 12, 31));
    expect(addDays(at(2026, 2, 28), 1)).toBe(at(2026, 3, 1));
  });

  it("follows calendar days across daylight-saving changes", () => {
    // 29 March 2026 is 23 hours long in Europe/London; 25 October 2026 is 25 hours long.
    expect(addDays(at(2026, 3, 30), -1)).toBe(at(2026, 3, 29));
    expect(at(2026, 3, 30) - addDays(at(2026, 3, 30), -1)).toBe(23 * 3_600_000);
    expect(addDays(at(2026, 10, 25), 1)).toBe(at(2026, 10, 26));
    expect(addDays(at(2026, 10, 25), 1) - at(2026, 10, 25)).toBe(25 * 3_600_000);
  });
});

describe("formatLongDate", () => {
  it("writes the weekday, day with ordinal suffix, month and year", () => {
    expect(formatLongDate(at(2026, 12, 13, 9))).toBe("Sunday 13th December, 2026");
    expect(formatLongDate(at(2026, 6, 15))).toBe("Monday 15th June, 2026");
  });

  it.each([
    [1, "1st"],
    [2, "2nd"],
    [3, "3rd"],
    [4, "4th"],
    [11, "11th"],
    [12, "12th"],
    [13, "13th"],
    [21, "21st"],
    [22, "22nd"],
    [23, "23rd"],
    [24, "24th"],
    [30, "30th"],
    [31, "31st"],
  ])("uses the right suffix for day %i", (day, expected) => {
    expect(formatLongDate(at(2026, 1, day))).toContain(` ${expected} January, 2026`);
  });
});

describe("dayStart", () => {
  it("returns local midnight of the same day", () => {
    expect(dayStart(at(2026, 6, 15, 13, 45, 10))).toBe(at(2026, 6, 15));
  });

  it("is unchanged for a timestamp already at midnight", () => {
    expect(dayStart(at(2026, 6, 15))).toBe(at(2026, 6, 15));
  });

  it("handles the last millisecond of a day", () => {
    expect(dayStart(at(2026, 6, 16) - 1)).toBe(at(2026, 6, 15));
  });

  it("uses local midnight on daylight-saving change days", () => {
    // Tests run in Europe/London: clocks go forward on 29 March 2026.
    expect(dayStart(at(2026, 3, 29, 12))).toBe(at(2026, 3, 29));
    expect(dayStart(at(2026, 10, 25, 12))).toBe(at(2026, 10, 25));
  });
});

describe("duration", () => {
  it.each([
    [0, "0s"],
    [999, "0s"],
    [1000, "1s"],
    [59_999, "59s"],
    [60_000, "1m 0s"],
    [61_000, "1m 1s"],
    [3_599_000, "59m 59s"],
    [3_600_000, "1h 0m"],
    [3_660_000, "1h 1m"],
    [86_399_000, "23h 59m"],
    [86_400_000, "1d 0h"],
    [90_061_000, "1d 1h"],
    [10 * DAY_MS, "10d 0h"],
  ])("formats %i ms as %s", (ms, expected) => {
    expect(duration(ms)).toBe(expected);
  });

  it("clamps negative durations to 0s", () => {
    expect(duration(-5000)).toBe("0s");
  });
});

describe("ago", () => {
  it.each([
    [0, "just now"],
    [59_999, "just now"],
    [60_000, "1m ago"],
    [119_999, "1m ago"],
    [125_000, "2m ago"],
    [59 * 60_000 + 59_000, "59m ago"],
    [3_600_000 + 30_000, "1h 0m ago"],
    [2 * DAY_MS + 5 * 3_600_000, "2d 5h ago"],
  ])("labels %i ms as %s", (ms, expected) => {
    expect(ago(ms)).toBe(expected);
  });
});

describe("formatTime / formatDate", () => {
  it("formats as day, short month and year, and a 12-hour time", () => {
    const ts = at(2026, 12, 13, 14, 33, 38);
    expect(`${formatDate(ts)} · ${formatTime(ts)}`).toBe("13 Dec, 2026 · 2:33:38 PM");
  });

  it.each([
    [0, 0, 0, "12:00:00 AM"],
    [9, 5, 7, "9:05:07 AM"],
    [11, 59, 59, "11:59:59 AM"],
    [12, 0, 0, "12:00:00 PM"],
    [23, 59, 7, "11:59:07 PM"],
  ])("shows %i:%i:%i as %s, without a leading zero on the hour", (hour, minute, second, expected) => {
    expect(formatTime(at(2026, 6, 15, hour, minute, second))).toBe(expected);
  });

  it("uses three-letter month names, and no leading zero on the day", () => {
    expect(formatDate(at(2026, 1, 5))).toBe("5 Jan, 2026");
    expect(formatDate(at(2026, 9, 30))).toBe("30 Sep, 2026");
  });

  it("does not depend on the device's language", () => {
    const spy = jest.spyOn(Date.prototype, "toLocaleDateString").mockReturnValue("Dec 13, 2026");
    const ts = at(2026, 12, 13, 14, 33, 38);
    expect(formatDate(ts)).toBe("13 Dec, 2026");
    spy.mockRestore();
  });
});

describe("formatRelativeDay", () => {
  const now = at(2026, 6, 15, 18);

  it("labels times today", () => {
    const ts = at(2026, 6, 15, 0, 0, 0);
    expect(formatRelativeDay(ts, now)).toBe(`Today · ${formatTime(ts)}`);
  });

  it("labels times yesterday, including both ends of the day", () => {
    for (const ts of [at(2026, 6, 14), at(2026, 6, 14, 12), at(2026, 6, 15) - 1]) {
      expect(formatRelativeDay(ts, now)).toBe(`Yesterday · ${formatTime(ts)}`);
    }
  });

  it("uses the full date for anything older", () => {
    const ts = at(2026, 6, 14) - 1;
    expect(formatRelativeDay(ts, now)).toBe(`${formatDate(ts)} · ${formatTime(ts)}`);
  });

  it("labels yesterday correctly the day after the clocks go forward", () => {
    // 29 March 2026 had only 23 hours, so "24 hours before today" falls on 28 March.
    const afterSpringForward = at(2026, 3, 30, 12);
    const twoDaysAgoLate = at(2026, 3, 28, 23, 30);
    expect(formatRelativeDay(twoDaysAgoLate, afterSpringForward)).toBe(
      `${formatDate(twoDaysAgoLate)} · ${formatTime(twoDaysAgoLate)}`,
    );
    expect(formatRelativeDay(at(2026, 3, 29, 0, 0), afterSpringForward)).toMatch(/^Yesterday · /);
  });

  it("labels yesterday correctly the day after the clocks go back", () => {
    // 25 October 2026 had 25 hours, so its first hour is more than 24 hours before today.
    const afterFallBack = at(2026, 10, 26, 12);
    expect(formatRelativeDay(at(2026, 10, 25, 0, 30), afterFallBack)).toMatch(/^Yesterday · /);
    expect(formatRelativeDay(at(2026, 10, 25) - 1, afterFallBack)).not.toMatch(/^Yesterday/);
  });

  it("treats times later today (e.g. an edited event) as today", () => {
    const ts = at(2026, 6, 15, 23, 59);
    expect(formatRelativeDay(ts, now)).toMatch(/^Today · /);
  });
});

describe("errorMessage", () => {
  it("uses the message of an Error", () => {
    expect(errorMessage(new Error("Disk full"), "fallback")).toBe("Disk full");
  });

  it("falls back for errors without a message", () => {
    expect(errorMessage(new Error(""), "fallback")).toBe("fallback");
  });

  it.each([["a string"], [42], [null], [undefined], [{ message: "not an Error" }]])(
    "falls back for non-Error value %p",
    value => {
      expect(errorMessage(value, "fallback")).toBe("fallback");
    },
  );
});
