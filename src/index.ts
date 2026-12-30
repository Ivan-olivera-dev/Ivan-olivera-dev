import { activityWindow } from "./activity.ts";
import { fetchActivity } from "./github-client.ts";
import { USERNAME } from "./profile.ts";
import { refreshActivity } from "./refresh.ts";

const outcome = await refreshActivity({
  root: process.cwd(),
  fetch: () => fetchActivity(USERNAME, activityWindow(new Date()))
});
// The pictures are safe, but the daily run must not look healthy while the calendar ages.
if (outcome === "kept") process.exitCode = 1;
