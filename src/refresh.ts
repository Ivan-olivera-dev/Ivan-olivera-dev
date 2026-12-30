import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { renderActivity } from "./activity.ts";
import type { Activity } from "./types.ts";

interface RefreshOptions {
  root: string;
  fetch: () => Promise<Activity | null>;
  log?: (message: string) => void;
}

/** Redraws the calendar. When GitHub is unavailable the previous pictures stay as they are. */
export async function refreshActivity({ root, fetch, log = console.log }: RefreshOptions): Promise<"written" | "kept"> {
  const activity = await fetch();
  if (!activity) {
    log("GitHub activity unavailable; keeping the previous calendar.");
    return "kept";
  }
  // Render both before writing either, so a failure cannot leave them out of step.
  const pictures = { "activity.svg": renderActivity(activity, false), "activity-narrow.svg": renderActivity(activity, true) };
  for (const [name, svg] of Object.entries(pictures)) await writeFile(join(root, "assets", name), svg);
  log("Calendar updated.");
  return "written";
}
