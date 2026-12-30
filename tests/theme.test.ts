import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { FONT_NAMES, escapeXml, renderSvg, text } from "../src/theme.ts";
import { LINKS } from "../src/profile.ts";
import { renderLink } from "../src/links.ts";
import { staticPictures } from "../src/pictures.ts";

test("text is escaped for XML", () => {
  assert.equal(escapeXml(`<a & "b" 'c'>`), "&lt;a &amp; &quot;b&quot; &apos;c&apos;&gt;");
  assert.ok(text(0, 0, "<&>", { font: "mono", size: 10, fill: "#fff" }).includes("&lt;&amp;&gt;"));
});

test("only the fonts a picture uses are embedded", () => {
  const body = text(0, 0, "x", { font: FONT_NAMES[0], size: 10, fill: "#fff" });
  const svg = renderSvg({ width: 10, height: 10, label: "x", body });
  assert.equal(svg.split("@font-face").length - 1, 1);
});

test("the portrait falls back to another fixed-width font", () => {
  const body = text(0, 0, "x", { font: "ascii", size: 10, fill: "#fff" });
  assert.ok(renderSvg({ width: 10, height: 10, label: "x", body }).includes('[font-family="ascii"]{font-family:ascii,monospace;'));
});

test("the published cover and links are what the generator draws", async () => {
  for (const [name, svg] of Object.entries(await staticPictures())) {
    assert.equal(readFileSync(`assets/${name}`, "utf8"), svg, `${name} is outdated: run npm run build`);
  }
});

test("no embedded font takes the name of a generic family, which would show a system font", () => {
  for (const font of FONT_NAMES) {
    assert.ok(!["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "math", "emoji"].includes(font), font);
  }
});

test("links use readable ink in each GitHub theme", () => {
  assert.equal(LINKS.length, 3);
  for (const { label } of LINKS) {
    assert.ok(renderLink(label, "dark").includes("#cecdc3"));
    assert.ok(renderLink(label, "light").includes("#100f0f"));
    assert.ok(renderLink(label, "dark").includes(`aria-label="${label}"`));
  }
});

test("every generated picture is self-contained and has no active content", () => {
  const files = readdirSync("assets").filter((name) => name.endsWith(".svg")).sort();
  assert.deepEqual(files, [
    "activity-narrow.svg", "activity.svg", "cover-narrow.svg", "cover.svg", "email-dark.svg", "email-light.svg",
    "linkedin-dark.svg", "linkedin-light.svg", "web-dark.svg", "web-light.svg"
  ]);
  for (const file of files) {
    const svg = readFileSync(`assets/${file}`, "utf8");
    for (const banned of ["<script", "<foreignObject", "<image", "href", "onload"]) {
      assert.ok(!svg.includes(banned), `${file} contains ${banned}`);
    }
    for (const part of svg.split("url(").slice(1)) {
      assert.ok(part.startsWith("data:font/woff2") || part.startsWith("#"), `${file} loads something external`);
    }
    assert.ok(Buffer.byteLength(svg) < 300_000, `${file} is too heavy`);
  }
});
