// The linter: reads all of the code so far, puts right what has only one meaning, and says what hasn't.

import { Wrong } from "./maths.mjs";
import { build } from "./model.mjs";
import { defined, mend, statements, trees } from "./lines.mjs";

/** Pairs that are already whole in a list still being written. */
const PAIRS = /\(\s*-?[\d.]+\s*,\s*-?[\d.]+\s*\)/g;

export function read(code, { done = true } = {}) {
  const raw = String(code).split("\n");
  const half = !done && raw.at(-1) !== "";
  const whole = half ? raw.slice(0, -1) : raw;
  const lines = whole.map(mend);
  const known = defined(lines);
  const list = [], faults = [];
  const take = (text, line, strict) => {
    try {
      for (const st of statements(text)) list.push({ ...st, ...trees(st, known), line });
    } catch (e) {
      if (!(e instanceof Wrong)) throw e;
      if (strict) faults.push({ line, say: e.message, hides: false });
    }
  };
  lines.forEach((text, i) => take(text, i, true));
  if (half) {
    const pairs = /^\s*(\w+\s*=\s*)?[[(]/.test(raw.at(-1)) ? raw.at(-1).match(PAIRS) : null;
    if (pairs) take(pairs.join(", "), lines.length, false);
  }
  const built = build(list, { done });
  faults.push(...built.faults);
  // A bare expression is y = it.
  for (const s of list) if (s.prefix && /^[^=<>]*$/.test(lines[s.line] ?? "=")) lines[s.line] = lines[s.line].replace(/^(\s*(?:[*•]\s+|\d+[.)]\s+)?)/, "$1y = ");
  const { model } = built;
  model.writing = !done;
  const nothing = !model.curves.length && !model.regions.length && !model.points.length && !model.segments.length;
  if (done && nothing && !faults.length) faults.push({ line: lines.length, say: "There is nothing to draw. Write at least one equation, function of x or point.", hides: true });
  if (done && nothing) for (const f of faults) f.hides = true;
  faults.sort((a, b) => a.line - b.line);
  if (half) lines.push(raw.at(-1));
  return { code: lines.join("\n"), model, faults, empty: nothing && !(half && /[=<>(]/.test(raw.at(-1))) };
}
