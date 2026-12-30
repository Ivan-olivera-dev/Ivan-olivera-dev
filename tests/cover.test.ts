import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderCover } from "../src/cover.ts";
import type { Portrait } from "../src/types.ts";

const portraits = JSON.parse(readFileSync("assets/portrait.json", "utf8")) as { wide: Portrait; narrow: Portrait };

for (const [variant, narrow] of [["wide", false], ["narrow", true]] as const) {
  test(`${variant} cover draws the name first and the head in front of it`, () => {
    const svg = renderCover(portraits[variant], narrow);
    const name = svg.indexOf(">Iván Olivera<");
    const head = svg.indexOf('id="head"');
    const face = svg.indexOf('id="face"');
    assert.ok(name > 0 && name < head && head < face);
    for (const copy of ["Software Engineer", "Valencia", "complete systems", "Backend, web and infrastructure"]) {
      assert.ok(svg.includes(copy), copy);
    }
  });

  test(`${variant} portrait keeps every character of the artwork`, () => {
    const svg = renderCover(portraits[variant], narrow);
    const start = svg.indexOf('id="face"');
    const face = svg.slice(start, svg.indexOf("<!-- /face -->", start));
    const drawn = [...face.matchAll(/<text [^>]*>([^<]*)<\/text>/g)]
      .map((m) => m[1].replace(/&\w+;/g, "#").replaceAll(" ", ""))
      .join("").length;
    const source = portraits[variant].rows.join("").replaceAll(" ", "").length;
    assert.ok(source > 5000);
    assert.equal(drawn, source);
  });
}
