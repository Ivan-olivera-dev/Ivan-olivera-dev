import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { refreshActivity } from "../src/refresh.ts";

const NAMES = ["activity.svg", "activity-narrow.svg"];

async function workspace(t: TestContext, previous: boolean) {
  const root = await mkdtemp(join(tmpdir(), "profile-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "assets"));
  if (previous) for (const name of NAMES) await writeFile(join(root, "assets", name), "<svg>previous</svg>");
  return root;
}

test("live activity replaces both pictures", async (t) => {
  const root = await workspace(t, true);
  const fetch = async () => ({ days: [{ date: "2026-12-28", count: 7 }], private: 2 });
  assert.equal(await refreshActivity({ root, fetch, log: () => {} }), "written");
  for (const name of NAMES) {
    const svg = await readFile(join(root, "assets", name), "utf8");
    assert.ok(svg.startsWith("<svg") && svg.includes(">7<") && svg.includes(">2 of them private<"));
  }
});

test("unavailable activity keeps both previous pictures", async (t) => {
  const root = await workspace(t, true);
  const logs: string[] = [];
  assert.equal(await refreshActivity({ root, fetch: async () => null, log: (m) => logs.push(m) }), "kept");
  for (const name of NAMES) assert.equal(await readFile(join(root, "assets", name), "utf8"), "<svg>previous</svg>");
  assert.deepEqual(logs, ["GitHub activity unavailable; keeping the previous calendar."]);
});

test("the daily run fails visibly when GitHub cannot be read", () => {
  const env = { ...process.env, GITHUB_TOKEN: "", GH_TOKEN: "" };
  const run = spawnSync(process.execPath, ["--experimental-strip-types", "src/index.ts"], { env, encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.equal(run.stdout, "GitHub activity unavailable; keeping the previous calendar.\n");
});

test("without data or a previous picture nothing is invented", async (t) => {
  const root = await workspace(t, false);
  assert.equal(await refreshActivity({ root, fetch: async () => null, log: () => {} }), "kept");
  assert.deepEqual(await readdir(join(root, "assets")), []);
});
