// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { at, makeEvent, newestFirst } from "../../test/fixtures";
import { computeStats } from "../statistics";

const SNEEZE = { categoryId: 1, categoryName: "Sneezing" };
const COUGH = { categoryId: 2, categoryName: "Coughing" };

describe("computeStats", () => {
  const now = at(2026, 6, 15, 18); // Monday 15 June 2026, 18:00

  it("returns zeros for no events", () => {
    const s = computeStats([], now);
    expect(s.todayTotal).toBe(0);
    expect(s.weekTotal).toBe(0);
    expect(s.todayCount.size).toBe(0);
    expect(s.lastAt.size).toBe(0);
    expect(s.intervalById.size).toBe(0);
    expect(s.weekTotals.size).toBe(0);
    expect(s.week).toHaveLength(7);
    expect(s.week.every(d => d.total === 0)).toBe(true);
  });

  it("counts today's events overall and per category", () => {
    const events = newestFirst([
      makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 0, 0) }),
      makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 9) }),
      makeEvent({ ...COUGH, occurredAt: at(2026, 6, 15, 17, 59) }),
      makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15) - 1 }), // yesterday 23:59:59.999
    ]);
    const s = computeStats(events, now);
    expect(s.todayTotal).toBe(3);
    expect(s.todayCount.get(1)).toBe(2);
    expect(s.todayCount.get(2)).toBe(1);
  });

  it("counts the whole of a 25-hour day as today when the clocks go back", () => {
    // 25 October 2026 is 25 hours long in Europe/London.
    const lateOnFallBackDay = at(2026, 10, 25, 23, 50);
    const events = newestFirst([
      makeEvent({ ...SNEEZE, occurredAt: at(2026, 10, 25, 0, 30) }),
      makeEvent({ ...SNEEZE, occurredAt: at(2026, 10, 25, 23, 30) }),
    ]);
    expect(computeStats(events, lateOnFallBackDay).todayTotal).toBe(2);
  });

  it("does not count tomorrow's first hour as today when the clocks go forward", () => {
    // 29 March 2026 is 23 hours long; an event just after midnight belongs to 30 March.
    const events = newestFirst([makeEvent({ ...SNEEZE, occurredAt: at(2026, 3, 30, 0, 30) })]);
    expect(computeStats(events, at(2026, 3, 29, 12)).todayTotal).toBe(0);
  });

  it("records the latest time per category", () => {
    const events = newestFirst([
      makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 10, 8) }),
      makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 14, 8) }),
      makeEvent({ ...COUGH, occurredAt: at(2026, 5, 1, 8) }),
    ]);
    const s = computeStats(events, now);
    expect(s.lastAt.get(1)).toBe(at(2026, 6, 14, 8));
    expect(s.lastAt.get(2)).toBe(at(2026, 5, 1, 8));
  });

  it("measures the interval since the previous event in the same category only", () => {
    const s1 = makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 8) });
    const c1 = makeEvent({ ...COUGH, occurredAt: at(2026, 6, 15, 9) });
    const s2 = makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 10) });
    const s3 = makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 10, 30) });
    const c2 = makeEvent({ ...COUGH, occurredAt: at(2026, 6, 15, 12) });

    const s = computeStats(newestFirst([s1, c1, s2, s3, c2]), now);
    expect(s.intervalById.has(s1.id)).toBe(false); // first of its category
    expect(s.intervalById.has(c1.id)).toBe(false);
    expect(s.intervalById.get(s2.id)).toBe(2 * 3_600_000);
    expect(s.intervalById.get(s3.id)).toBe(30 * 60_000);
    expect(s.intervalById.get(c2.id)).toBe(3 * 3_600_000);
  });

  it("gives an interval of 0 for events at the same moment", () => {
    const a = makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 8) });
    const b = makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 8) });
    const s = computeStats(newestFirst([a, b]), now);
    expect(s.intervalById.get(b.id)).toBe(0);
    expect(s.intervalById.has(a.id)).toBe(false);
  });

  describe("week", () => {
    it("covers the current calendar week, Sunday to Saturday", () => {
      const s = computeStats([], now);
      expect(s.week.map(d => d.start)).toEqual([14, 15, 16, 17, 18, 19, 20].map(d => at(2026, 6, d)));
      expect(s.week.map(d => new Date(d.start).getDay())).toEqual([0, 1, 2, 3, 4, 5, 6]);
      expect(s.week[1].label).toBe(
        new Date(at(2026, 6, 15)).toLocaleDateString([], { weekday: "short", day: "numeric" }),
      );
    });

    it("starts the week on today when today is Sunday", () => {
      const s = computeStats([], at(2026, 6, 14, 9));
      expect(s.week[0].start).toBe(at(2026, 6, 14));
      expect(s.week[6].start).toBe(at(2026, 6, 20));
    });

    it("buckets events into the right day and ignores other weeks", () => {
      const events = newestFirst([
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 13, 23, 59) }), // Saturday before: excluded
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 14, 0, 0) }), // first moment of the week
        makeEvent({ ...COUGH, occurredAt: at(2026, 6, 14, 12) }),
        makeEvent({ ...COUGH, occurredAt: at(2026, 6, 15, 10) }),
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 11) }),
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 20, 23, 59, 59) }), // last moment of the week
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 21, 0, 0) }), // next Sunday: excluded
      ]);
      const s = computeStats(events, now);
      expect(s.week.map(d => d.total)).toEqual([2, 2, 0, 0, 0, 0, 1]);
      expect(s.weekTotal).toBe(5);
      expect(s.weekTotals.get(1)).toBe(3);
      expect(s.weekTotals.get(2)).toBe(2);
    });

    it("counts the rolling 7 days ending today separately", () => {
      const events = newestFirst([
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 8, 23, 59) }), // 8 days ago: excluded
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 9, 0, 0) }),
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 13, 12) }),
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 11) }),
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 16, 9) }), // tomorrow: excluded
      ]);
      expect(computeStats(events, now).last7Total).toBe(3);
    });

    it("still includes older events in lastAt and intervals", () => {
      const old = makeEvent({ ...SNEEZE, occurredAt: at(2026, 1, 1) });
      const recent = makeEvent({ ...SNEEZE, occurredAt: at(2026, 6, 15, 9) });
      const s = computeStats(newestFirst([old, recent]), now);
      expect(s.weekTotal).toBe(1);
      expect(s.intervalById.get(recent.id)).toBe(at(2026, 6, 15, 9) - at(2026, 1, 1));
    });

    it("keeps days aligned to local midnight across a daylight-saving change", () => {
      // Clocks go forward in Europe/London at 01:00 on Sunday 29 March 2026 (a 23-hour day).
      const dstNow = at(2026, 3, 31, 12);
      const events = newestFirst([
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 3, 29, 0, 30) }),
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 3, 29, 23, 30) }),
        makeEvent({ ...SNEEZE, occurredAt: at(2026, 3, 30, 0, 30) }),
      ]);
      const s = computeStats(events, dstNow);
      expect(s.week.map(d => d.start)).toEqual([
        at(2026, 3, 29),
        at(2026, 3, 30),
        at(2026, 3, 31),
        at(2026, 4, 1),
        at(2026, 4, 2),
        at(2026, 4, 3),
        at(2026, 4, 4),
      ]);
      expect(s.week.map(d => d.total)).toEqual([2, 1, 0, 0, 0, 0, 0]);
    });
  });
});
