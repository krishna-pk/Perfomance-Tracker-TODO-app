const test = require("node:test");
const assert = require("node:assert/strict");
const { getUtcWeekDays, calculateStreak } = require("../utils/analyticsUtils");
const { isValidDateOnly } = require("../utils/dateUtils");

const utcDay = (date) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);

test("builds a Monday-to-Sunday UTC week around the supplied date", () => {
    const week = getUtcWeekDays(new Date("2026-12-03T12:00:00Z"));

    assert.deepEqual(week.map((day) => day.name), [
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    ]);
    assert.equal(new Date(week[0].start * 1000).toISOString(), "2026-11-30T00:00:00.000Z");
});

test("resets the current streak when the latest completion is older than yesterday", () => {
    const today = utcDay("2026-12-03");

    assert.deepEqual(calculateStreak([today - 3, today - 4], today), {
        currentStreak: 0,
        longestStreak: 2
    });
});

test("keeps a streak through yesterday and calculates the longest historical run", () => {
    const today = utcDay("2026-12-03");

    assert.deepEqual(calculateStreak([today - 1, today - 2, today - 4, today - 5, today - 6], today), {
        currentStreak: 2,
        longestStreak: 3
    });
});

test("accepts only real YYYY-MM-DD dates", () => {
    assert.equal(isValidDateOnly("2026-02-28"), true);
    assert.equal(isValidDateOnly("2026-02-30"), false);
    assert.equal(isValidDateOnly("2026-2-03"), false);
    assert.equal(isValidDateOnly(null), false);
});
