import test from "node:test";
import assert from "node:assert/strict";
import { fetchActivity } from "../src/github-client.ts";

const period = { from: "2026-12-28", to: "2026-12-30" };
const payload = (collection: unknown) => ({ data: { user: { contributionsCollection: collection } } });
const weeks = [
  { contributionDays: [{ date: "2026-12-27", contributionCount: 9 }, { date: "2026-12-28", contributionCount: 4 }] },
  { contributionDays: [{ date: "2026-12-29", contributionCount: 0 }, { date: "2026-12-30", contributionCount: 1 }] }
];

test("fetchActivity asks for the period and returns its days and the private total", async (t) => {
  const calls: RequestInit[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    calls.push(init);
    return new Response(JSON.stringify(payload({ restrictedContributionsCount: 3, contributionCalendar: { weeks } })));
  });
  const activity = await fetchActivity("Ivan-olivera-dev", period, "token");
  assert.deepEqual(activity, {
    days: [{ date: "2026-12-28", count: 4 }, { date: "2026-12-29", count: 0 }, { date: "2026-12-30", count: 1 }],
    private: 3
  });
  assert.deepEqual(JSON.parse(String(calls[0].body)).variables, {
    login: "Ivan-olivera-dev", from: "2026-12-28T00:00:00Z", to: "2026-12-30T23:59:59Z"
  });
});

test("without a token nothing is requested and activity is unavailable", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response("{}"));
  assert.equal(await fetchActivity("Ivan-olivera-dev", period, ""), null);
  assert.equal(request.mock.callCount(), 0);
});

const json = (value: unknown) => new Response(JSON.stringify(value));
const complete = { restrictedContributionsCount: 0, contributionCalendar: { weeks } };
const calendar = (...dates: string[]) => () =>
  json(payload({ ...complete, contributionCalendar: { weeks: [{ contributionDays: dates.map((date) => ({ date, contributionCount: 1 })) }] } }));
const failures: Record<string, () => Response> = {
  "an HTTP error": () => new Response("nope", { status: 502 }),
  "a missing user": () => json({ data: { user: null } }),
  "a partial GraphQL error": () => json({ ...payload(complete), errors: [{ message: "x" }] }),
  "an empty calendar": () => json(payload({ ...complete, contributionCalendar: { weeks: [] } })),
  "malformed days": () =>
    json(payload({ ...complete, contributionCalendar: { weeks: [{ contributionDays: [{ date: "2026-12-28", contributionCount: "4" }] }] } })),
  "a missing private total": () => json(payload({ contributionCalendar: { weeks } })),
  "a gap in the calendar": calendar("2026-12-28", "2026-12-30"),
  "a repeated day": calendar("2026-12-28", "2026-12-28", "2026-12-29", "2026-12-30"),
  "days out of order": calendar("2026-12-29", "2026-12-28", "2026-12-30"),
  "a late start": calendar("2026-12-29", "2026-12-30"),
  "an early end": calendar("2026-12-28"),
  "more private contributions than contributions": () => json(payload({ ...complete, restrictedContributionsCount: 6 })),
  "invalid JSON": () => new Response("<html>")
};

for (const [name, response] of Object.entries(failures)) {
  test(`${name} makes activity unavailable`, async (t) => {
    t.mock.method(globalThis, "fetch", async () => response());
    t.mock.method(console, "warn", () => {});
    assert.equal(await fetchActivity("Ivan-olivera-dev", period, "token"), null);
  });
}

test("the current day may still be missing just after midnight", async (t) => {
  t.mock.method(globalThis, "fetch", async () => calendar("2026-12-28", "2026-12-29")());
  assert.equal((await fetchActivity("Ivan-olivera-dev", period, "token"))?.days.length, 2);
});

test("a network failure makes activity unavailable", async (t) => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("offline"); });
  t.mock.method(console, "warn", () => {});
  assert.equal(await fetchActivity("Ivan-olivera-dev", period, "token"), null);
});
