// Circuits of gates, from Verilog: the part of it that says which gate is joined to which. No clocks, no buses.
//
//   read(code, { done }) -> { code, faults, inputs: [name], outputs: [name], gates: [{ id, type, out, ins, line }], says }
//   signals(model, set) -> { every wire's name: 0 or 1 }     set: the inputs' values, 0 where there's none

import { closest } from "../chart/python.mjs";

export const GATES = ["and", "or", "nand", "nor", "xor", "xnor", "not", "buf"];
const WORDS = [...GATES, "module", "endmodule", "input", "output", "wire", "assign"];
const NAME = /^[A-Za-z_]\w*$/, MOST = 60;
class Wrong extends Error {}
const wrong = (say) => { throw new Wrong(say); };

const OF = { and: (v) => +v.every(Boolean), or: (v) => +v.some(Boolean), xor: (v) => v.reduce((a, b) => a ^ b, 0), buf: ([v]) => v };
const INVERTED = { nand: "and", nor: "or", xnor: "xor", not: "buf" };
const TURNED = { and: "nand", or: "nor", xor: "xnor", nand: "and", nor: "or", xnor: "xor" };
export const worth = (type, values) => (INVERTED[type] ? 1 - OF[INVERTED[type]](values) : OF[type](values));

/** The code as statements { text, line }, comments gone. A forgotten semicolon is put where a new statement clearly starts. */
function statements(lines, done) {
  const out = [];
  let text = "", from = 0, long = false;
  const starts = new RegExp(`^\\s*(${WORDS.join("|")})\\b`);
  const end = () => { if (text.trim()) out.push({ text: text.trim().replace(/\s+/g, " "), line: from }); text = ""; };
  lines.forEach((raw, n) => {
    let l = "";
    for (let i = 0; i < raw.length; i++) {
      if (long) { if (raw.startsWith("*/", i)) { long = false; i++; } continue; }
      if (raw.startsWith("/*", i)) { long = true; i++; continue; }
      if (raw.startsWith("//", i)) break;
      l += raw[i];
    }
    if (text.trim() && starts.test(l) && !/[,(]\s*$/.test(text) && text.split("(").length === text.split(")").length) {
      const last = lines.findLastIndex((x, i) => i < n && x.replace(/\/\/.*$/, "").trim());
      if (!/^\s*endmodule/.test(text)) lines[last] = lines[last].replace(/(\s*\/\/.*)?$/, (c) => `;${c}`);
      end();
    }
    for (const c of l) {
      if (!text.trim() && c.trim()) { text = ""; from = n; }
      if (c === ";") end(); else text += c;
    }
    if (/^\s*endmodule\s*$/.test(text)) end();
    text += "\n";
  });
  if (done) end();
  return out;
}

/** What stands behind `assign … =`, as a tree: a name, 0, 1 or { type, of }. */
function expression(text) {
  const all = text.match(/~\^|\^~|~&|~\||&&|\|\||1'b[01]|[A-Za-z_]\w*|[~!&|^()]|\S/g) ?? [];
  let i = 0;
  const LEVELS = [["|", "||", "~|"], ["^", "~^", "^~"], ["&", "&&", "~&"]], TYPE = { "|": "or", "||": "or", "~|": "nor", "^": "xor", "~^": "xnor", "^~": "xnor", "&": "and", "&&": "and", "~&": "nand" };
  const level = (n) => {
    if (n === LEVELS.length) return one();
    let a = level(n + 1);
    while (LEVELS[n].includes(all[i])) {
      const type = TYPE[all[i++]], b = level(n + 1);
      a = a.type === type && !a.whole && OF[type] ? { type, of: [...a.of, b] } : { type, of: [a, b] };
    }
    return a;
  };
  const one = () => {
    const t = all[i++];
    if (t === "~" || t === "!") { const a = one(); return TURNED[a.type] ? { ...a, type: TURNED[a.type], whole: true } : { type: "not", of: [a] }; }
    if (t === "(") { const a = level(0); if (all[i++] !== ")") wrong('A ")" is missing.'); return a.type ? { ...a, whole: true } : a; }
    if (/^1'b[01]$/.test(t ?? "")) return { value: +t.at(-1) };
    if (t && NAME.test(t)) return { name: t };
    return wrong(t === "?" || !t ? "Only ~ & | ^ and brackets can stand behind assign." : `"${t}" can't stand there. Use ~ & | ^ and brackets.`);
  };
  const tree = level(0);
  if (i < all.length) wrong(`"${all[i]}" can't stand there. Use ~ & | ^ and brackets, one bit for each name.`);
  return tree;
}

export function read(code, { done = true } = {}) {
  const lines = code.split("\n"), faults = [], inputs = [], outputs = [], wires = new Set(), gates = [], same = new Map();
  const names = (list) => list.split(",").map((s) => s.trim()).filter(Boolean).map((s) => (/^\[/.test(s) ? wrong("Give every bit a name of its own: there are no buses.") : NAME.test(s) ? s : wrong(`"${s}" isn't a name.`)));
  const known = (n) => inputs.includes(n) || outputs.includes(n) || wires.has(n) || gates.some((g) => g.out === n);
  const driven = (n) => { if (inputs.includes(n)) wrong(`${n} is an input, a gate can't set it.`); if (gates.some((g) => g.out === n) || same.has(n)) wrong(`${n} is set twice.`); };
  const add = (id, type, out, ins, line) => {
    if (gates.length >= MOST) wrong(`That's more than ${MOST} gates. Show a smaller part of it.`);
    let own = id, n = 2;
    while (gates.some((g) => g.id === own)) own = `${id}_${n++}`;
    gates.push({ id: own, type, out, ins, line });
  };
  /** A tree as gates, the last of them setting `out`. */
  const build = (tree, out, line) => {
    if (tree.name || "value" in tree) { if (out === null) return tree.name ?? tree.value; if (tree.name) same.set(out, tree.name); else add(out, "buf", out, [tree.value], line); return out; }
    const own = out ?? `${line}.${gates.length}`, ins = tree.of.map((t) => build(t, null, line));
    add(out ?? own, tree.type, own, ins, line);
    return own;
  };
  for (const { text, line } of statements(lines, done)) {
    try {
      let [, word, rest] = /^(\w+)\s*([^]*)$/.exec(text) ?? wrong(`"${text.slice(0, 30)}" isn't Verilog.`);
      if (!WORDS.includes(word)) {
        const near = closest(word, WORDS);
        if (!near) wrong(`There is no gate named ${word}. There are: ${GATES.join(", ")}. assign works too.`);
        lines[line] = lines[line].replace(word, near);
        word = near;
      }
      if (word === "endmodule") continue;
      if (word === "module") {
        let to = null;
        for (const part of (/\(([^]*)\)/.exec(rest)?.[1] ?? "").split(",").map((s) => s.trim()).filter(Boolean)) {
          const [, way, n] = /^(?:(input|output)\s+)?(?:wire\s+)?(.+)$/.exec(part);
          if (way) to = way === "input" ? inputs : outputs;
          if (to) to.push(...names(n));
        }
      } else if (word === "input" || word === "output") { const to = word === "input" ? inputs : outputs; for (const n of names(rest.replace(/^(wire|reg)\s+/, ""))) if (!to.includes(n)) to.push(n); } else if (word === "wire") for (const n of names(rest)) wires.add(n);
      else if (word === "assign") {
        const [, out, what] = /^(\w+)\s*=\s*([^]+)$/.exec(rest) ?? wrong("assign needs a name, = and what it's worth.");
        driven(out);
        build(expression(what), out, line);
      } else {
        for (const [, id, pins] of rest.matchAll(/(?:^|,)\s*(\w*)\s*\(([^()]*)\)/g)) {
          const [out, ...ins] = names(pins.replace(/1'b([01])/g, "_$1_"));
          if (!out || !ins.length) wrong(`${word} needs its output first, then its inputs: ${word} ${id || "g1"}(out, a, b);`);
          if ((word === "not" || word === "buf") ? ins.length > 1 : ins.length < 2) wrong(`${word} takes ${word === "not" || word === "buf" ? "one input" : "two inputs or more"}.`);
          driven(out);
          add(id || out, word, out, ins.map((n) => (n === "_0_" ? 0 : n === "_1_" ? 1 : n)), line);
        }
        if (!/\([^()]*\)/.test(rest)) wrong(`${word} needs its wires in brackets: ${word} g1(out, a, b);`);
      }
    } catch (e) {
      if (!(e instanceof Wrong)) throw e;
      faults.push({ line, say: e.message, hides: true });
      break;
    }
  }
  const real = (n) => { for (let i = 0; same.has(n) && i < 20; i++) n = same.get(n); return n; };
  for (const g of gates) g.ins = g.ins.map((n) => (typeof n === "string" ? real(n) : n));
  // While it's being written, what isn't there yet is simply not drawn.
  const there = (n) => typeof n === "number" || inputs.includes(n) || gates.some((g) => g.out === n);
  if (done && !faults.length) {
    for (const g of gates) for (const n of g.ins) if (!there(n)) { const near = known(n) ? null : closest(n, [...inputs, ...gates.map((o) => o.out)]); faults.push({ line: g.line, say: `Nothing sets ${n}.${near ? ` Is it ${near}?` : ""}`, hides: true }); }
    for (const o of outputs) if (!there(real(o))) faults.push({ line: 0, say: `Nothing sets the output ${o}.`, hides: true });
    if (gates.length && !outputs.length) faults.push({ line: 0, say: "Name the outputs: output S, C;", hides: true });
    if (gates.length && !inputs.length) faults.push({ line: 0, say: "Name the inputs: input A, B;", hides: true });
    for (const i of inputs) if (!gates.some((g) => g.ins.includes(i)) && !outputs.some((o) => real(o) === i)) faults.push({ line: 0, say: `The input ${i} goes nowhere.`, hides: true });
  }
  // In the order the current takes; what's left over goes round in a circle.
  const order = [], left = [...gates];
  for (let went = true; went && left.length;) {
    went = false;
    for (let i = 0; i < left.length; i++) if (left[i].ins.every((n) => typeof n === "number" || inputs.includes(n) || order.some((g) => g.out === n))) { order.push(left.splice(i--, 1)[0]); went = true; }
  }
  if (done && left.length && !faults.length) faults.push({ line: left[0].line, say: `${left[0].out} depends on itself. Circuits that remember can't be shown here.`, hides: true });
  return { code: lines.join("\n"), faults, inputs, outputs: outputs.map((name) => ({ name, net: real(name) })).filter((o) => there(o.net) && !left.some((g) => g.out === o.net)), gates: order };
}

export function signals({ inputs, outputs, gates }, set = {}) {
  const at = {};
  for (const n of inputs) at[n] = +Boolean(+(set[n] ?? 0));
  for (const g of gates) at[g.out] = worth(g.type, g.ins.map((n) => (typeof n === "number" ? n : at[n])));
  for (const o of outputs) at[o.name] = at[o.net];
  return at;
}
