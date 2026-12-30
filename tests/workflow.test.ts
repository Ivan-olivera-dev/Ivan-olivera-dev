import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const workflow = readFileSync(".github/workflows/refresh.yml", "utf8");

test("the refresh is the only workflow and needs no personal token", () => {
  assert.deepEqual(readdirSync(".github/workflows"), ["refresh.yml"]);
  assert.ok(!existsSync("assets/metrics.svg"));
  assert.ok(!workflow.includes("METRICS_TOKEN") && !workflow.includes("lowlighter"));
  assert.ok(workflow.includes("GITHUB_TOKEN: ${{ github.token }}"));
});

test("generated pictures never retrigger the workflow", () => {
  const paths = workflow.slice(workflow.indexOf("paths:"), workflow.indexOf("permissions:"));
  assert.ok(paths.includes("src/**") && !paths.includes("assets/**") && !paths.includes(".svg"));
  assert.equal(workflow.split("[skip ci]").length - 1, 1);
});

test("only the calendar is committed, after a rebase", () => {
  assert.ok(workflow.includes("git add assets/activity.svg assets/activity-narrow.svg"));
  const commit = workflow.indexOf("git commit");
  const rebase = workflow.indexOf("git pull --rebase");
  const push = workflow.indexOf("git push");
  assert.ok(commit > 0 && commit < rebase && rebase < push);
});

test("tests run before the pictures are generated", () => {
  const tests = workflow.indexOf("npm test");
  assert.ok(tests > 0 && tests < workflow.indexOf("npm run refresh"));
});
