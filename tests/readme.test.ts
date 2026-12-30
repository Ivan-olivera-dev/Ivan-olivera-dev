import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { LINKS } from "../src/profile.ts";

const readme = readFileSync("README.md", "utf8");

test("every picture in the README exists and has a description", () => {
  const files = [...readme.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(files.length, 10);
  for (const file of files) assert.ok(existsSync(file), file);
  const images = [...readme.matchAll(/<img[^>]*>/g)].map((m) => m[0]);
  assert.equal(images.length, 5);
  for (const image of images) assert.match(image, /alt="[^"]{5,}"/);
});

test("each link is its own picture, with a dark and a light version", () => {
  for (const { label, href, id } of LINKS) {
    const link = readme
      .split(`<a href="${href}">`).slice(1)
      .map((part) => part.slice(0, part.indexOf("</a>")))
      .find((part) => part.includes(`src="assets/${id}-dark.svg"`));
    assert.ok(link?.includes(`alt="${label}"`), label);
    assert.ok(link?.includes(`media="(prefers-color-scheme: light)" srcset="assets/${id}-light.svg"`), label);
  }
});

test("descriptions hold no figures that expire", () => {
  for (const [, alt] of readme.matchAll(/alt="([^"]*)"/g)) assert.ok(!/\d/.test(alt), alt);
});

test("the old dashboard is gone", () => {
  for (const old of ["shields.io", "lowlighter", "profile-card", "habits", "metrics"]) {
    assert.ok(!readme.includes(old), old);
  }
});
