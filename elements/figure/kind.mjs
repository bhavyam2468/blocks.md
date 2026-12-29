// Drawings for physics and geometry, from TikZ. What's common starts from a finished drawing (shelf.mjs);
// anything else is written from nothing.

import shelf from "./shelf.mjs";
import { shapes } from "./shapes.mjs";
import { run } from "./tikz.mjs";

function read(code, { done = false } = {}) {
  const { code: out, faults, items } = run(code, { done });
  const empty = !items.length;
  if (done && empty && !faults.length) faults.push({ line: 0, say: "Nothing is drawn. Write \\draw and \\node statements.", hides: true });
  return { code: out, model: { items }, faults: faults.slice(0, 4), empty };
}

const FORCE = /\\draw\[->, very thick\][^;]*;/g, LABEL = /node\s*(?:\[[^\]]*\])?\s*\{(?:[^{}]|\{[^{}]*\})*\}/;
/** A finished drawing's arrows keep their directions, whatever the model made of them: it turns friction
 *  round nearly every time. Their letters stay its own. Asked about something going up, it may be right. */
function hold(code, from, asked) {
  const own = code.match(FORCE) ?? [], right = from.match(FORCE) ?? [];
  if (own.length !== right.length || /\bup(ward|hill|wards)?\b/i.test(asked)) return code;
  let i = 0;
  return code.replace(FORCE, (was) => { const good = right[i++], letter = LABEL.exec(was)?.[0].replace(/^node\s*(\[[^\]]*\])?\s*/, ""); return letter ? good.replace(LABEL, (l) => l.replace(/\{[^]*\}$/, () => letter)) : good; });
}

export default {
  name: "figure",
  about: "a drawing for physics or geometry: forces, inclines, pulleys, springs, circuits, rays, lenses, triangles, vectors",
  words: ["force", "forces", "free body", "incline", "pulley", "spring", "pendulum", "circuit", "lens", "ray", "triangle", "vector", "geometry", "tikz", "physics", "angle"],
  lang: "latex",
  card: `You write TikZ for one clean drawing inside a chat answer, in physics or geometry. The app picks colours, thickness, fonts and the size itself. Write only the TikZ statements, no explanation.
- Every statement starts with \\draw, \\fill, \\node or \\coordinate and ends with ;
- Give each important place a name with \\coordinate first, and use the names.
- x goes to the right and y goes up. Weight always points straight down.
- Label each arrow where it ends: node[above] {$F$}. Labels are a letter or a word or two.
- No titles, no formulas, no coordinate axes unless they're asked for.`,
  opening: "",
  temperature: 0.1,
  note: (text) => `% ${text}`,
  read,
  shapes,
  shelf,
  hold,
  keep: "Its arrows already point the right way: change their letters, never their numbers.",
  aside: true,
  moves: "picture",
};
