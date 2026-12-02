import { describe, expect, it } from "vitest";
import { scan } from "./fe-rules.mjs";

const hits = (path, text) => scan([{ path, text }]).map((p) => p.rule);

describe("frontend rules checker", () => {
  it("flags raw colors outside tokens", () => {
    expect(hits("web/src/A.tsx", 'style={{ color: "#ff0000" }}')).toContain("no-raw-colors");
    expect(hits("packages/ui/src/tokens.css", "--c: #ff0000;")).toEqual([]);
  });
  it("flags any, raw HTML, alt-less images, and clickable divs", () => {
    expect(hits("a.ts", "const x: any = 1")).toContain("no-any");
    expect(hits("a.tsx", "<div dangerouslySetInnerHTML={{__html: h}} />")).toContain("no-dangerous-html");
    expect(hits("a.tsx", '<img src="a.png" />')).toContain("img-needs-alt");
    expect(hits("a.tsx", '<img src="a.png" alt="" />')).toEqual([]);
    expect(hits("a.tsx", "<div onClick={go}>x</div>")).toContain("no-click-on-div");
  });
  it("allows fetch only at the edge", () => {
    expect(hits("web/src/hooks.ts", "fetch('/x')")).toContain("fetch-only-at-edge");
    expect(hits("web/src/main.tsx", "fetch('/x')")).toEqual([]);
  });
});
