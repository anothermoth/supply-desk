// The frontend rules from .claude/skills/frontend-best-practices, as code. Skills tell the AI what to do;
// this checker is how we find out whether it (or a person) actually did.
export const RULES = [
  { id: "no-raw-colors", why: "Colors come from design tokens (packages/ui/src/tokens.css).", test: (s) => /#[0-9a-fA-F]{3,8}\b/.test(s), skip: (f) => f.endsWith("tokens.css") || /\.test\.tsx?$/.test(f) },
  { id: "no-any", why: "Use real types or unknown.", test: (s) => /:\s*any\b|\bas any\b|<any>/.test(s), skip: (f) => !/\.tsx?$/.test(f) },
  { id: "no-dangerous-html", why: "No raw HTML injection.", test: (s) => s.includes("dangerouslySetInnerHTML"), skip: (f) => !/\.tsx$/.test(f) },
  { id: "img-needs-alt", why: "Every <img> needs alt text (empty alt for decorative).", test: (s) => /<img\b(?![^>]*\balt=)[^>]*>/.test(s), skip: (f) => !/\.tsx$/.test(f) },
  { id: "no-click-on-div", why: "Clickable things are buttons or links, so keyboards work.", test: (s) => /<(div|span)\b[^>]*\bonClick=/.test(s), skip: (f) => !/\.tsx$/.test(f) },
  { id: "fetch-only-at-edge", why: "Network calls go through @sd/core's api client.", test: (s) => /\bfetch\(/.test(s), skip: (f) => !/\.tsx?$/.test(f) || /main\.tsx$|\.test\.tsx?$|packages\/core\/src\/api\.ts$/.test(f) },
];

export function scan(files) {
  const out = [];
  for (const { path, text } of files) {
    for (const r of RULES) {
      if (r.skip(path)) continue;
      if (r.test(text)) out.push({ rule: r.id, file: path, why: r.why });
    }
  }
  return out;
}
