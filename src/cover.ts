import { NAME } from "./profile.ts";
import { COLORS, escapeXml, renderSvg, round, text } from "./theme.ts";
import type { Portrait } from "./types.ts";

const LEVELS = 9;
/** Row height over font size of the ASCII portrait. */
const LEADING = 1.08;
/** Width over font size of a JetBrains Mono character. */
const ADVANCE = 0.6;

const LAYOUTS = {
  wide: { width: 896, face: 700, top: 112, name: { size: 170, y: 190 }, below: 84 },
  narrow: { width: 600, face: 560, top: 106, name: { size: 112, y: 158 }, below: 124 }
} as const;

/** One group per brightness level keeps a portrait of 20,000 characters light. */
function renderFace({ rows, levels }: Portrait, x: number, y: number, cell: number, rowHeight: number): string {
  const groups: string[] = [];
  for (let level = 0; level < LEVELS; level++) {
    const lines: string[] = [];
    rows.forEach((row, j) => {
      const line = [...row].map((char, i) => (levels[j][i] === String(level) ? char : " ")).join("").trimEnd();
      if (!line) return;
      const start = line.length - line.trimStart().length;
      lines.push(`<text x="${round(x + start * cell, 2)}" y="${round(y + (j + 0.8) * rowHeight, 2)}">${escapeXml(line.slice(start))}</text>`);
    });
    if (!lines.length) continue;
    const opacity = 0.2 + 0.8 * ((level + 1) / LEVELS) ** 1.15;
    groups.push(`<g fill-opacity="${round(opacity, 2)}">${lines.join("")}</g>`);
  }
  return `<g id="face" font-family="ascii" font-size="${round(cell / ADVANCE, 3)}" fill="url(#light)" xml:space="preserve">${groups.join("\n")}</g><!-- /face -->`;
}

/** Background-coloured silhouette, so that the head stands in front of the name. */
function renderHead({ head }: Portrait, x: number, y: number, cell: number, rowHeight: number): string {
  const rows = head.map((span, j) =>
    span && `<rect x="${round(x + span[0] * cell + 3)}" y="${round(y + j * rowHeight)}" width="${round((span[1] - span[0]) * cell - 6)}" height="${round(rowHeight + 0.6)}"/>`);
  return `<g id="head" fill="${COLORS.bg}">${rows.filter(Boolean).join("")}</g>`;
}

export function renderCover(portrait: Portrait, narrow: boolean): string {
  const { width, face, top, name, below } = LAYOUTS[narrow ? "narrow" : "wide"];
  const left = (width - face) / 2;
  const cell = face / portrait.columns;
  const rowHeight = (cell / ADVANCE) * LEADING;
  // The portrait has faded out by this height.
  const foot = Math.round(top + rowHeight * portrait.rows.length * 0.86);
  const height = foot + below;

  const body = [
    text(width / 2, name.y, NAME, { font: "display", size: name.size, fill: COLORS.bright, anchor: "middle", spacing: round(-name.size / 29) }),
    renderHead(portrait, left, top, cell, rowHeight),
    renderFace(portrait, left, top, cell, rowHeight)
  ];
  if (narrow) {
    const mono = { font: "mono", size: 22 } as const;
    body.push(
      text(36, 46, "Software Engineer", { ...mono, fill: COLORS.text }),
      text(width - 36, 46, "Valencia", { ...mono, fill: COLORS.text, anchor: "end" }),
      text(34, foot + 42, "I design and build complete systems", { font: "italic", size: 34, fill: COLORS.bright }),
      text(36, foot + 84, "Backend, web and infrastructure", { ...mono, fill: COLORS.accent })
    );
  } else {
    const label = { font: "mono", size: 14, fill: COLORS.text } as const;
    const phrase = { font: "italic", size: 34, fill: COLORS.bright } as const;
    body.push(
      text(40, 44, "Software Engineer", label),
      text(width - 40, 44, "Valencia, Spain", { ...label, anchor: "end" }),
      text(38, height - 92, "I design and build", phrase),
      text(38, height - 56, "complete systems", phrase),
      text(40, height - 30, "Backend, web and infrastructure", { font: "mono", size: 13.5, fill: COLORS.accent })
    );
  }

  return renderSvg({
    width,
    height,
    card: true,
    label: `${NAME}, Software Engineer in Valencia, Spain, with his portrait in fine ASCII`,
    defs: `<linearGradient id="light" gradientUnits="userSpaceOnUse" x1="${left + face * 0.1}" x2="${left + face * 0.9}" y1="0" y2="0"><stop offset=".36" stop-color="${COLORS.bright}"/><stop offset=".62" stop-color="${COLORS.accent}"/></linearGradient>`,
    body: body.join("\n")
  });
}
