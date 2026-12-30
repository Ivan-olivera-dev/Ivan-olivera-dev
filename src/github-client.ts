import type { Activity, Day, Period } from "./types.ts";

const QUERY = `
  query($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        restrictedContributionsCount
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
      }
    }
  }
`;

/** Every level is optional because the API response is untrusted. */
interface ActivityResponse {
  errors?: unknown[];
  data?: {
    user?: {
      contributionsCollection?: {
        restrictedContributionsCount?: unknown;
        contributionCalendar?: { weeks?: Array<{ contributionDays?: Array<{ date?: unknown; contributionCount?: unknown }> }> };
      };
    } | null;
  };
}

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;
const isDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * A partial calendar would show a wrong total, so every day must be there once and in order. Only
 * the last one may be missing: GitHub can take a while to open a new day.
 */
function isComplete(days: Day[], { from, to }: Period): boolean {
  const start = Date.parse(from);
  const expected = (Date.parse(to) - start) / 86_400_000 + 1;
  return (days.length === expected || days.length === expected - 1)
    && days.every(({ date }, i) => date === new Date(start + i * 86_400_000).toISOString().slice(0, 10));
}

function parse(body: ActivityResponse, { from, to }: Period): Activity {
  if (body.errors?.length) throw new Error("GitHub answered with errors");
  const collection = body.data?.user?.contributionsCollection;
  const hidden = collection?.restrictedContributionsCount;
  if (!isCount(hidden)) throw new Error("the private total is missing");
  const days: Day[] = [];
  for (const week of collection?.contributionCalendar?.weeks ?? []) {
    for (const { date, contributionCount: count } of week.contributionDays ?? []) {
      if (!isDay(date) || !isCount(count)) throw new Error("a day is malformed");
      // GitHub pads the first and last week with days outside the period.
      if (date >= from && date <= to) days.push({ date, count });
    }
  }
  if (!days.length || !isComplete(days, { from, to })) throw new Error("the calendar is incomplete");
  if (hidden > days.reduce((sum, day) => sum + day.count, 0)) throw new Error("the private total exceeds the total");
  return { days, private: hidden };
}

/**
 * Daily contributions of a public profile. Private ones are counted, without details, because the
 * profile shares them. Returns null when anything is missing, so callers never draw invented data.
 */
export async function fetchActivity(
  login: string,
  period: Period,
  token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
): Promise<Activity | null> {
  if (!token) return null;
  try {
    const response = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "ivan-olivera-dev-profile"
      },
      body: JSON.stringify({
        query: QUERY,
        variables: { login, from: `${period.from}T00:00:00Z`, to: `${period.to}T23:59:59Z` }
      }),
      signal: AbortSignal.timeout(30_000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parse((await response.json()) as ActivityResponse, period);
  } catch (error) {
    console.warn(`Could not read GitHub activity: ${error instanceof Error ? error.message : "unknown error"}`);
    return null;
  }
}
