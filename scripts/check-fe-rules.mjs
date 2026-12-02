import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { scan } from "./fe-rules.mjs";

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist") continue;
    const p = join(dir, name);
    statSync(p).isDirectory() ? walk(p, acc) : acc.push(p);
  }
  return acc;
}
const files = ["packages", "web"].flatMap((d) => walk(d)).filter((f) => /\.(tsx?|css)$/.test(f))
  .map((path) => ({ path, text: readFileSync(path, "utf8") }));
const problems = scan(files);
for (const p of problems) console.error(`${p.rule}: ${p.file} — ${p.why}`);
console.log(`${files.length} files checked, ${problems.length} problem(s).`);
process.exit(problems.length ? 1 : 0);
