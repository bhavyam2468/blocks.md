// Every element there is, by name. An element is one folder with a kind.mjs; CONTRIBUTING.md builds one from nothing.
//
//   elements                 name -> element
//   register(element)        one of your own, or one that takes the place of ours
//   named(word)              the element a word stands for: its name, its language, or a word people use for it

import chart from "./chart/kind.mjs";
import dial from "./dial/kind.mjs";
import figure from "./figure/kind.mjs";
import flow from "./flow/kind.mjs";
import glyph from "./glyph/kind.mjs";
import graph from "./graph/kind.mjs";
import logic from "./logic/kind.mjs";
import molecule from "./molecule/kind.mjs";
import note from "./note/kind.mjs";
import table from "./table/kind.mjs";

export const elements = new Map();
const NEEDS = ["name", "about", "lang", "read", "shapes"];

export function register(element) {
  const missing = NEEDS.filter((k) => !element?.[k]);
  if (missing.length) throw new Error(`An element needs ${missing.join(", ")}.`);
  if (!/^[a-z]+$/.test(element.name)) throw new Error("An element's name is one word in lower case.");
  elements.set(element.name, { words: [], note: (t) => t, ...element });
}
for (const e of [chart, graph, flow, figure, logic, molecule, table, note, dial, glyph]) register(e);

const LANGS = { mermaid: "flow", desmos: "graph", tikz: "figure", verilog: "logic", smiles: "molecule" };
export const named = (word = "") => elements.get(word.toLowerCase()) ?? elements.get(LANGS[word.toLowerCase()]) ?? null;
