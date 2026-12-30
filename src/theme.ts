import { readFileSync } from "node:fs";

/** Same palette as ivanolivera.dev. `line` is for borders only, never for text. */
export const COLORS = {
  bg: "#080707",
  surface: "#100f0f",
  line: "#302f2d",
  muted: "#888782",
  mid: "#97968e",
  text: "#cecdc3",
  bright: "#dfded8",
  accent: "#d0a215"
} as const;

/** GitHub shows README pictures without network access, so each one carries its fonts.
 * The keys are font-family names: never use a generic one such as "serif". */
const FONTS = {
  mono: { file: "jetbrains-mono-latin-400-normal", weight: 400, style: "normal", fallback: "monospace" },
  ascii: { file: "jetbrains-mono-latin-700-normal", weight: 700, style: "normal", fallback: "monospace" },
  display: { file: "newsreader-latin-200-normal", weight: 200, style: "normal", fallback: "serif" },
  italic: { file: "newsreader-latin-200-italic", weight: 200, style: "italic", fallback: "serif" }
} as const;

export type Font = keyof typeof FONTS;
export const FONT_NAMES = Object.keys(FONTS) as Font[];

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function round(value: number, digits = 1): number {
  return Number(value.toFixed(digits));
}

interface TextStyle {
  font: Font;
  size: number;
  fill: string;
  anchor?: "start" | "middle" | "end";
  spacing?: number;
  className?: string;
}

export function text(x: number, y: number, value: string, style: TextStyle): string {
  const { font, size, fill, anchor = "start", spacing, className } = style;
  const extra = (spacing ? ` letter-spacing="${spacing}"` : "") + (className ? ` class="${className}"` : "");
  return `<text x="${round(x)}" y="${round(y)}" font-family="${font}" font-size="${size}" fill="${fill}" text-anchor="${anchor}"${extra}>${escapeXml(value)}</text>`;
}

function fontRules(font: Font): string {
  const { file, weight, style, fallback } = FONTS[font];
  const data = readFileSync(new URL(`../assets/fonts/${file}.woff2`, import.meta.url)).toString("base64");
  return `@font-face{font-family:${font};font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${data}) format("woff2")}`
    + `[font-family="${font}"]{font-family:${font},${fallback};font-weight:${weight};font-style:${style}}`;
}

interface Picture {
  width: number;
  height: number;
  /** Description for screen readers. */
  label: string;
  body: string;
  defs?: string;
  /** Dark rounded card behind the content; without it the picture is transparent. */
  card?: boolean;
}

export function renderSvg({ width, height, label, body, defs = "", card = false }: Picture): string {
  const used = FONT_NAMES.filter((font) => body.includes(`font-family="${font}"`));
  const plate = card
    ? `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="14" fill="${COLORS.bg}" stroke="${COLORS.line}"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}">
<style>${used.map(fontRules).join("")}text{font-variant-ligatures:none;text-rendering:geometricPrecision}#face text{white-space:pre}</style>
<defs>${defs}</defs>${plate}
${body}
</svg>
`;
}
