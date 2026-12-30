import { readFile } from "node:fs/promises";
import { renderCover } from "./cover.ts";
import { renderLink } from "./links.ts";
import { LINKS } from "./profile.ts";
import type { Portrait } from "./types.ts";

/** The pictures that do not change every day, by file name. */
export async function staticPictures(): Promise<Record<string, string>> {
  const file = await readFile(new URL("../assets/portrait.json", import.meta.url), "utf8");
  const portrait = JSON.parse(file) as { wide: Portrait; narrow: Portrait };
  const pictures: Record<string, string> = {
    "cover.svg": renderCover(portrait.wide, false),
    "cover-narrow.svg": renderCover(portrait.narrow, true)
  };
  for (const { id, label } of LINKS) {
    pictures[`${id}-dark.svg`] = renderLink(label, "dark");
    pictures[`${id}-light.svg`] = renderLink(label, "light");
  }
  return pictures;
}
