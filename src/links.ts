import { COLORS, renderSvg, round, text } from "./theme.ts";

const SIZE = 13.5;
const HEIGHT = 30;

const INK = {
  dark: { label: COLORS.text, arrow: COLORS.accent },
  // The accent is too pale on GitHub's white background.
  light: { label: COLORS.surface, arrow: "#8a6a00" }
} as const;

export type Theme = keyof typeof INK;

/** Each link is its own picture: text drawn inside a larger one cannot be clicked separately. */
export function renderLink(label: string, theme: Theme): string {
  const ink = INK[theme];
  // Every JetBrains Mono character is 0.6 em wide.
  const x = Math.round(label.length * SIZE * 0.6) + 7;
  const y = Math.round(HEIGHT / 2 + SIZE * 0.34);
  const arrow = `<path d="M${x} ${y - 1}L${x + 8} ${y - 9}M${x + 2} ${y - 9}H${x + 8}V${y - 3}" fill="none" stroke="${ink.arrow}" stroke-width="1.3"/>`;
  return renderSvg({
    width: round(x + 25, 0),
    height: HEIGHT,
    label,
    body: text(0, y, label, { font: "mono", size: SIZE, fill: ink.label }) + arrow
  });
}
