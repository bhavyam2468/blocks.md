// Finds the blocks a question may be about, by its words, so that only those few are shown to a model. With many more
// blocks, or questions put very differently, find them by meaning instead: embed about and asks of each one with any
// embeddings model, and keep what comes closest.
//
//   find(question, library, { most, loose }) -> [id], the nearest first     loose: for somebody looking around
//   settable(tpl) -> ["v: a number from 5 to 50 m/s (Speed)"]
//   offered(question, library) -> what to add to a model's instructions, or ""

import { open } from "./read.mjs";

/** This share of the words of its title, or of one of the ways it's asked for. */
const ENOUGH = 0.6;
const SMALL = new Set("a an and are as at be between by can could do does draw explain for from give has have how i in is it its make me my need of on or please should show tell that the their them then there these this to up use using vs was what when where which who why will with work works would you your".split(" "));
const wordsOf = (text) => new Set((String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => !SMALL.has(w) && (w.length > 1 || /\d/.test(w))).map((w) => w.replace(/ies$/, "y").replace(/(?<=\w{2}[^s])s$/, "").replace(/(?<=\w{4})ing$/, "")));

const kept = new WeakMap();
function indexed(library) {
  if (kept.has(library)) return kept.get(library);
  const all = Object.entries(library).map(([id, text]) => { const tpl = open(text); return { id, tpl, ways: [tpl.head.title, ...tpl.head.asks ?? []].map(wordsOf).filter((w) => w.size) }; }), n = new Map();
  for (const { ways } of all) for (const w of new Set(ways.flatMap((s) => [...s]))) n.set(w, (n.get(w) ?? 0) + 1);
  const out = { all, rare: new Map([...n].map(([w, c]) => [w, Math.log(1 + (all.length + 1) / c)])) };
  kept.set(library, out);
  return out;
}
export function find(question, library, { most = 3, loose = false } = {}) {
  const { all, rare } = indexed(library), asked = wordsOf(question);
  const score = ({ ways }) => Math.max(0, ...ways.map((way) => { let had = 0, sum = 0, count = 0; for (const w of way) { const k = rare.get(w) ?? 0; sum += k; if (asked.has(w)) { had += k; count++; } } return loose || count > 1 || way.size === 1 ? had / sum : 0; }));
  return all.map((x) => ({ id: x.id, score: score(x) })).filter((x) => x.score >= (loose ? 0.3 : ENOUGH)).sort((a, b) => b.score - a.score).slice(0, most).map((x) => x.id);
}
const written = (v) => (Array.isArray(v) ? `[${v.join(",")}]` : /\s/.test(String(v)) || v === "" ? `"${v}"` : String(v));
export const settable = (tpl) => tpl.inputs.filter((i) => i.type !== "steps").map((i) => {
  const can = { switch: "0 or 1", slider: `a number from ${i.min} to ${i.max}${i.unit ? ` ${i.unit}` : ""}`, choice: i.options?.map((o) => `"${o}"`).join(" or "), numbers: `up to ${i.most} numbers, as [5,3,8]`, words: `up to ${i.most} letters, in quotes` }[i.type];
  return `${i.name}: ${can}${i.label !== i.name && i.type !== "switch" ? ` (${i.label})` : ""}`;
});
export function offered(question, library) {
  const some = find(question, library);
  if (!some.length) return "";
  return `These are finished and checked. When one shows what you need, use it instead of drawing it yourself, with the values from the question:\n${some.map((id) => { const { head, inputs } = open(library[id]), tpl = open(library[id]); return `\`\`\`live ${id}\n${inputs.filter((i) => i.type !== "steps").map((i) => `${i.name}=${written(i.value)}`).join("\n")}\n\`\`\`\n${head.about} It can be set: ${settable(tpl).join("; ")}.`; }).join("\n\n")}`;
}
