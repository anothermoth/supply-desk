import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

// Performance budget: the built JS must stay under this many gzipped KB.
const BUDGET_KB = 120;
const dir = "web/dist/assets";
const total = readdirSync(dir).filter((f) => f.endsWith(".js"))
  .reduce((n, f) => n + gzipSync(readFileSync(`${dir}/${f}`)).length, 0);
const kb = total / 1024;
console.log(`JS gzip: ${kb.toFixed(1)} KB (budget ${BUDGET_KB} KB)`);
process.exit(kb > BUDGET_KB ? 1 : 0);
