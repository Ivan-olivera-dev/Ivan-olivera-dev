// Draws the pictures that do not change every day: the cover and the links.
// Run after editing src/ or assets/portrait.json: `npm run build`.
import { writeFile } from "node:fs/promises";
import { staticPictures } from "../src/pictures.ts";

for (const [name, svg] of Object.entries(await staticPictures())) {
  await writeFile(new URL(`../assets/${name}`, import.meta.url), svg);
  console.log(`${name}  ${Math.round(Buffer.byteLength(svg) / 1024)} KB`);
}
