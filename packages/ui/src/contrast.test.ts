import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// jsdom cannot compute rendered colors, so axe's contrast rule is off in component tests.
// This test covers it at the source: every text/background token pair must meet WCAG AA (4.5:1).
const css = readFileSync(join(__dirname, "tokens.css"), "utf8");
const token = (name: string) => css.match(new RegExp(`--sd-color-${name}:\\s*(#[0-9a-fA-F]{6})`))![1]!;
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi! + 0.05) / (lo! + 0.05); };

describe("design token contrast (WCAG AA)", () => {
  const pairs: [string, string][] = [
    ["text", "bg"], ["text", "surface"], ["muted", "bg"], ["muted", "surface"],
    ["primary-text", "primary"], ["primary", "bg"], ["success", "bg"], ["warning-text", "warning-bg"],
  ];
  it.each(pairs)("%s on %s", (fg, bg) => {
    expect(ratio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });
});
