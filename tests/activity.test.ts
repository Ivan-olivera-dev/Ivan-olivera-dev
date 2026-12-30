import test from "node:test";
import assert from "node:assert/strict";
import { activityWindow, renderActivity } from "../src/activity.ts";
import type { Activity, Day } from "../src/types.ts";

function days(from: string, to: string, count: (date: string) => number): Day[] {
  const out: Day[] = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += 86_400_000) {
    const date = new Date(t).toISOString().slice(0, 10);
    out.push({ date, count: count(date) });
  }
  return out;
}

const busy: Activity = {
  days: days("2026-07-06", "2026-12-30", (d) => (d === "2026-11-17" ? 100 : d === "2026-11-18" ? 1 : 0)),
  private: 60
};

test("the window covers 26 calendar weeks and starts on a Monday", () => {
  assert.deepEqual(activityWindow(new Date("2026-12-30T09:00:00Z")), { from: "2026-07-06", to: "2026-12-30" });
  assert.deepEqual(activityWindow(new Date("2026-12-28T00:00:00Z")), { from: "2026-07-06", to: "2026-12-28" });
  assert.deepEqual(activityWindow(new Date("2026-12-27T23:59:59Z")), { from: "2026-06-29", to: "2026-12-27" });
});

for (const narrow of [false, true]) {
  test(`${narrow ? "phone" : "desktop"} calendar draws one cell per day with the live totals`, () => {
    const svg = renderActivity(busy, narrow);
    assert.equal(svg.match(/<rect class="day"/g)?.length, busy.days.length);
    assert.ok(svg.includes(">101<") && svg.includes(">60 of them private<"));
    assert.ok(svg.includes('aria-label="101 contributions in the last six months, 60 of them in private repositories"'));
    assert.equal(svg.match(/class="day"[^>]*fill="#d0a215"/g)?.length, 1, "only the peak day is gold");
    assert.equal(svg.match(/class="day"[^>]*fill="#45433f"/g)?.length, 1, "a quiet day is still visible");
  });
}

test("months are labelled once, on their first Monday", () => {
  const svg = renderActivity(busy, false);
  const months = [...svg.matchAll(/class="month"[^>]*>(\w+)</g)].map((m) => m[1]);
  assert.deepEqual(months, ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
});

test("a window starting mid-month names its first month when there is room", () => {
  const months = (from: string, to: string) =>
    [...renderActivity({ days: days(from, to, () => 1), private: 0 }, true).matchAll(/class="month"[^>]*>(\w+)</g)].map((m) => m[1]);
  assert.deepEqual(months("2026-03-09", "2026-08-31"), ["Mar", "Apr", "May", "Jun", "Jul", "Aug"]);
  assert.deepEqual(months("2026-03-23", "2026-09-14"), ["Apr", "May", "Jun", "Jul", "Aug", "Sep"], "two columns are too narrow");
});

test("on phones the word follows the figure in the same line of text, so they cannot overlap", () => {
  const svg = renderActivity(busy, true);
  assert.match(svg, /<text [^>]*><tspan [^>]*>101<\/tspan><tspan [^>]*>contributions<\/tspan><\/text>/);
});

test("thousands are separated and a zero private count is left out", () => {
  const svg = renderActivity({ days: [{ date: "2026-12-28", count: 1201 }], private: 0 }, false);
  assert.ok(svg.includes(">1,201<"));
  assert.ok(!svg.includes("private"));
});

test("a period without activity shows zero and no highlighted day", () => {
  const svg = renderActivity({ days: days("2026-07-06", "2026-12-30", () => 0), private: 0 }, false);
  // Embedded fonts are base64 and may contain any letters, so look at the drawing only.
  const drawing = svg.slice(svg.indexOf("</style>"));
  assert.ok(drawing.includes(">0<") && !drawing.includes("NaN"));
  assert.ok(!/class="day"[^>]*fill="#d0a215"/.test(svg));
});
