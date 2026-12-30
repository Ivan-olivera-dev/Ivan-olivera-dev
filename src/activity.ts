import { COLORS, renderSvg, round, text } from "./theme.ts";
import type { Activity, Day, Period } from "./types.ts";

const WEEKS = 26;
const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** From an empty day to the busiest ones. */
const SHADES = ["#171615", "#45433f", "#8f8d85", COLORS.bright, COLORS.accent];

const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);
/** Days since Monday, in UTC like the calendar GitHub returns. */
const weekday = (time: number) => (new Date(time).getUTCDay() + 6) % 7;

/** The current week and the 25 before it. */
export function activityWindow(now: Date): Period {
  const today = Date.parse(isoDay(now.getTime()));
  return { from: isoDay(today - (weekday(today) + 7 * (WEEKS - 1)) * DAY_MS), to: isoDay(today) };
}

/** Square root, so that one exceptional day does not flatten the rest. */
function shade(count: number, peak: number): string {
  return count === 0 ? SHADES[0] : SHADES[1 + Math.min(3, Math.floor(Math.sqrt(count / peak) * 4))];
}

function renderCalendar(days: Day[], x: number, y: number, width: number, labelSize: number): string {
  const first = Date.parse(days[0].date);
  const monday = first - weekday(first) * DAY_MS;
  const pitch = width / WEEKS;
  const size = pitch * 0.76;
  const peak = Math.max(1, ...days.map((day) => day.count));
  const cells: string[] = [];
  const months: string[] = [];
  for (const { date, count } of days) {
    const time = Date.parse(date);
    const row = weekday(time);
    const left = x + Math.floor((time - monday) / (7 * DAY_MS)) * pitch;
    cells.push(`<rect class="day" x="${round(left)}" y="${round(y + row * pitch)}" width="${round(size)}" height="${round(size)}" rx="${round(size * 0.22)}" fill="${shade(count, peak)}"/>`);
    const day = new Date(time);
    if (row === 0 && day.getUTCDate() <= 7) {
      months.push(text(left, y + 7 * pitch + labelSize * 1.45, MONTHS[day.getUTCMonth()], { font: "mono", size: labelSize, fill: COLORS.muted, className: "month" }));
    }
  }
  // Name a month that began before the window, if its label fits before the next one.
  const firstLabel = days.findIndex(({ date }) => weekday(Date.parse(date)) === 0 && Number(date.slice(8)) <= 7);
  if (firstLabel >= 7 * 3) {
    months.unshift(text(x, y + 7 * pitch + labelSize * 1.45, MONTHS[new Date(first).getUTCMonth()], { font: "mono", size: labelSize, fill: COLORS.muted, className: "month" }));
  }
  return cells.join("") + months.join("");
}

export function renderActivity(activity: Activity, narrow: boolean): string {
  const total = activity.days.reduce((sum, day) => sum + day.count, 0).toLocaleString("en-US");
  const hidden = activity.private.toLocaleString("en-US");
  const label = `${total} contributions in the last six months`
    + (activity.private > 0 ? `, ${hidden} of them in private repositories` : "");
  const note = activity.private > 0 ? `${hidden} of them private` : "";

  if (narrow) {
    return renderSvg({
      width: 600,
      height: 376,
      card: true,
      label,
      body: [
        `<text x="33" y="74" font-family="display" fill="${COLORS.bright}"><tspan font-size="64">${total}</tspan><tspan font-size="40" dx="10">contributions</tspan></text>`,
        text(35, 126, "in six months", { font: "italic", size: 40, fill: COLORS.accent }),
        note && text(564, 124, note, { font: "mono", size: 22, fill: COLORS.muted, anchor: "end" }),
        renderCalendar(activity.days, 36, 172, 528, 22)
      ].join("\n")
    });
  }
  return renderSvg({
    width: 896,
    height: 236,
    card: true,
    label,
    body: [
      text(44, 100, total, { font: "display", size: 66, fill: COLORS.bright }),
      text(47, 140, "contributions", { font: "display", size: 28, fill: COLORS.bright }),
      text(47, 172, "in six months", { font: "italic", size: 28, fill: COLORS.accent }),
      note && text(48, 202, note, { font: "mono", size: 13.5, fill: COLORS.muted }),
      renderCalendar(activity.days, 364, 46, 484, 12)
    ].join("\n")
  });
}
