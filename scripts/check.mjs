// Looks over every block in library/ and says which aren't right. Run by `npm test`.
import fs from "node:fs";
import path from "node:path";
import { lint } from "../src/lint.mjs";
import { open } from "../src/read.mjs";

const root = path.join(import.meta.dirname, "..", "library"), all = fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith(".md") && !f.endsWith("README.md")).map((f) => ({ f, text: fs.readFileSync(path.join(root, f), "utf8") }));
let bad = 0;
for (const one of all) {
  const { wrong } = lint(one.text, { others: all.filter((o) => o !== one).map((o) => open(o.text)) });
  if (wrong.length) { bad++; console.log(`${one.f}\n${wrong.map((w) => `  ${w}`).join("\n")}`); }
}
console.log(`${all.length} blocks looked over, ${bad} not right.`);
process.exitCode = bad ? 1 : 0;
