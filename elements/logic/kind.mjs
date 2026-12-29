// Circuits of logic gates, from Verilog, and they work: press an input and the ones run on through the wires.

import { arc } from "../kit/draw.mjs";
import { DOT, LINE, NAME, THIN, turn } from "../kit/look.mjs";
import { fit, widthOf } from "../kit/text.mjs";
import { layout, SIZE } from "./layout.mjs";
import { GATES, read as verilog, signals } from "./verilog.mjs";

const TURN = 6, LONGEST = 90, PAD = 6;
const f = (n) => +n.toFixed(2);

function read(code, { done = false } = {}) {
  const { code: out, faults, ...model } = verilog(code, { done });
  const empty = !model.gates.length && !(model.inputs.length && !done);
  if (done && empty && !faults.length) faults.push({ line: 0, say: "There are no gates. Write lines such as nand g1(out, a, b);", hides: true });
  return { code: out, model, faults, empty };
}

/** A wire's way with its corners rounded. */
function bent(points) {
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  points.slice(1).forEach(([x, y], i) => {
    const [px, py] = points[i], next = points[i + 2];
    if (!next) { d += `L${f(x)} ${f(y)}`; return; }
    const r = Math.min(TURN, Math.hypot(x - px, y - py) / 2, Math.hypot(next[0] - x, next[1] - y) / 2), back = Math.hypot(x - px, y - py) || 1, on = Math.hypot(next[0] - x, next[1] - y) || 1;
    const a = [x - ((x - px) / back) * r, y - ((y - py) / back) * r], b = [x + ((next[0] - x) / on) * r, y + ((next[1] - y) / on) * r];
    d += `L${f(a[0])} ${f(a[1])}Q${f(x)} ${f(y)} ${f(b[0])} ${f(b[1])}`;
  });
  return d;
}
/** The shape every textbook gives a gate, `w` by `h` from (x, y). */
function body(type, x, y, w, h) {
  const p = (a, b) => `${f(x + a * w)} ${f(y + b * h)}`;
  if (type === "not" || type === "buf") return `M${p(0.14, 0.1)}L${p(1, 0.5)}L${p(0.14, 0.9)}Z`;
  if (type === "and" || type === "nand") return `M${p(0.06, 0)}L${p(0.5, 0)}C${p(0.78, 0)} ${p(1, 0.22)} ${p(1, 0.5)}C${p(1, 0.78)} ${p(0.78, 1)} ${p(0.5, 1)}L${p(0.06, 1)}Z`;
  return `M${p(0, 0)}C${p(0.5, 0)} ${p(0.8, 0.12)} ${p(1, 0.5)}C${p(0.8, 0.88)} ${p(0.5, 1)} ${p(0, 1)}C${p(0.2, 0.68)} ${p(0.2, 0.32)} ${p(0, 0)}Z`;
}
/** How far in the back of a gate is at `t` of its height, for the wires that end on it. */
const inset = (type, t) => (/x?n?or$/.test(type) ? 0.15 * 4 * t * (1 - t) : /^(not|buf)$/.test(type) ? 0.14 : 0.06);

function shapes(model, { width, state = {}, done } = {}) {
  const set = { ...model.now, ...state }, on = signals(model, set);
  const names = [...model.inputs, ...model.outputs.map((o) => o.name)], room = (all) => PAD + Math.min(LONGEST, Math.max(0, ...all.map((n) => widthOf(n, NAME)))) + 10;
  const at = layout(model, { stretch: width, lead: room(model.inputs), trail: room(model.outputs.map((o) => o.name)) });
  const out = [], lit = (net) => on[net] === 1;
  const wire = (net) => ({ ink: lit(net) ? "hot" : 0.34, width: lit(net) ? LINE : THIN });
  const near = new Map(); // a wire -> what it's joined to, that comes into focus with it
  for (const n of at.nodes) for (const net of [n.net, ...n.ins]) if (typeof net === "string") near.set(net, [...(near.get(net) ?? []), n.id]);
  const pin = new Map(at.nodes.flatMap((n) => n.pins.map((p) => [`${f(p.x)} ${f(p.y)}`, n])));
  // Ones over noughts, so that a wire that's on is never cut by one that isn't.
  for (const w of [...at.wires].sort((a, b) => lit(a.net) - lit(b.net))) {
    w.paths.forEach((points, i) => {
      const [x, y] = points.at(-1), n = pin.get(`${f(x)} ${f(y)}`), ends = n && n.kind !== "output" ? points.with(-1, [x + SIZE.gate * inset(n.kind, (y - (n.y - n.h / 2)) / n.h), y]) : points;
      out.push({ type: "path", id: `w:${w.net}:${w.at}:${i}`, d: bent(ends), ...wire(w.net), group: near.get(w.net), after: done ? turn(w.at * 2 + 1) : 0, grow: true });
    });
    w.dots.forEach(([x, y], i) => out.push({ type: "dot", id: `j:${w.net}:${w.at}:${i}`, x, y, r: 2.6, fill: lit(w.net) ? "hot" : 0.34, group: near.get(w.net), after: turn(w.at * 2 + 1) }));
  }
  for (const n of at.nodes) {
    const top = n.y - n.h / 2, after = turn(at.nodes.indexOf(n));
    if (n.kind === "input" || n.kind === "output") {
      const one = lit(n.kind === "input" ? n.net : n.ins[0]), press = n.kind === "input" && { sets: { [n.name]: 1 - +one }, cursor: "pointer" };
      out.push({ type: "rect", id: n.id, x: n.x, y: top, w: n.w, h: n.h, r: 8, fill: one ? "hot" : "paper", ink: one ? "hot" : 0.34, width: THIN, group: n.id, after, ...press });
      out.push({ type: "text", id: `${n.id}=`, x: n.x + n.w / 2, y: n.y + 0.5, text: one ? "1" : "0", size: NAME, weight: 500, ink: one ? "paper" : "ink", group: n.id, after, ...press });
      const left = n.kind === "input";
      out.push({ type: "text", id: `${n.id}:name`, x: left ? n.x - 8 : n.x + n.w + 8, y: n.y + 0.5, text: fit(n.name, LONGEST, NAME), size: NAME, anchor: left ? "end" : "start", ink: "ink", group: n.id, after });
      continue;
    }
    const plain = { nand: "and", nor: "or", xnor: "xor" }[n.kind] ?? n.kind, w = SIZE.gate, look = { ink: "ink", width: THIN, group: n.id, after };
    out.push({ type: "path", id: n.id, d: body(plain, n.x, top, w, n.h), fill: "paper", ...look });
    if (plain === "xor") out.push({ type: "path", id: `${n.id}:x`, d: `M${f(n.x - 5)} ${f(top)}C${f(n.x + 0.2 * w - 5)} ${f(top + n.h * 0.32)} ${f(n.x + 0.2 * w - 5)} ${f(top + n.h * 0.68)} ${f(n.x - 5)} ${f(top + n.h)}`, ...look });
    if (n.w > w) out.push({ type: "path", id: `${n.id}:o`, d: arc(n.x + w + DOT, n.y, DOT, 0, 360), fill: "paper", ...look });
    n.pins.forEach((p, i) => { if (typeof p.net === "number") out.push({ type: "text", id: `${n.id}:${i}`, x: n.x - 9, y: p.y, text: String(p.net), size: 11, ink: "soft", group: n.id }); });
  }
  const says = `A circuit with ${model.gates.length} gate${model.gates.length === 1 ? "" : "s"}. ${names.map((n) => `${n} is ${on[n]}`).join(", ")}.`;
  const last = at.nodes.at(-1);
  return { height: Math.ceil(at.h + PAD * 2), wide: Math.ceil(at.w), room: { x: 0, y: 0, w: at.w, h: at.h + PAD * 2 }, most: 520, shapes: out.map((s) => down(s, PAD)), groups: [...at.nodes.filter((n) => n.kind === "input"), ...at.nodes.filter((n) => n.kind !== "input")].map((n) => n.id), says, ...(!done && last && { pen: { x: last.x + last.w, y: last.y + PAD } }) };
}
/** A shape, `by` further down. */
function down(s, by) {
  if (s.type === "path") { let i = 0; return { ...s, d: s.d.replace(/-?\d+(?:\.\d+)?/g, (n) => (i++ % 2 ? String(f(+n + by)) : n)) }; }
  return { ...s, y: s.y + by };
}

export default {
  name: "logic",
  about: "a circuit of logic gates that works: press its inputs and see the ones and noughts run through",
  words: ["gate", "gates", "nand", "nor", "xor", "adder", "multiplexer", "decoder", "verilog", "boolean", "digital", "combinational"],
  lang: "verilog",
  card: `You write structural Verilog for one circuit of logic gates shown inside a chat answer. The app draws it, and the person can press its inputs. Write only the code.
- First input and output with the names, then the gates.
- Gates: ${GATES.join(", ")}. The output comes first, then the inputs: nand g1(out, a, b);
- assign with ~ & | ^ and brackets works too, and is drawn as gates.
- One bit for each name. No buses, no clocks, no always, no module inside another.
- Leave out nothing: every wire a gate uses is set by another gate or is an input.`,
  opening: "",
  temperature: 0.1,
  note: (text) => `// ${text}`,
  read, shapes,
  /** What every named wire carries, for a template that says or checks it (blocks/template). */
  values: (model, set) => Object.fromEntries(Object.entries(signals(model, set)).filter(([n]) => /^[A-Za-z_]\w*$/.test(n))),
  moves: "picture",
};
