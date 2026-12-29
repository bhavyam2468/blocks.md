// A flowchart: Mermaid, as the model knows it, drawn while it's written. The reader (read.mjs) is the
// linter; here the whole is looked over, and the layout (layout.mjs) is turned into shapes.

import { read as readAll } from "./read.mjs";
import { layout, TEXT } from "./layout.mjs";

/** Words that only say where a flow begins or stops: its lines say that already. */
const EDGE_WORDS = /^(start|begin|end|stop|finish)( (the )?process)?[.!]?$/i;
/** As tall as it gets inside a reply: past that it's moved by hand. */
const TALLEST = 560;
/** The room between layers when that's what it takes to fit. */
const CLOSE = 24;
/** Ways to fit a wide one in, loosest first: how long a line in a box gets, and the room between boxes. */
const SQUEEZE = [{ wrapAt: 180, gap: 24 }, { wrapAt: 130, gap: 20 }, { wrapAt: 104, gap: 14 }];

/** The same arrow twice is one; two that differ only in their words say both. */
function once(links) {
  const had = new Map();
  for (const l of links) {
    if (l.from === l.to) continue;
    const key = `${l.from}>${l.to}`, first = had.get(key);
    if (!first) had.set(key, { ...l });
    else if (l.label && !first.label.split(", ").includes(l.label)) first.label = first.label ? `${first.label}, ${l.label}` : l.label;
  }
  return [...had.values()];
}

/** A line with an arrow that was already there, word for word, is left empty. */
function unrepeated(code) {
  const seen = new Set();
  return code.split("\n").map((line) => {
    const key = line.trim().replace(/;$/, "");
    if (!/--|==|-\.|~~~/.test(key) || /^(subgraph|end)\b/.test(key)) return line;
    if (seen.has(key)) return "";
    seen.add(key);
    return line;
  }).join("\n");
}

export function read(code, { done = true } = {}) {
  const complete = done || code.endsWith("\n");
  const got = readAll(code, { done });
  const fixed = complete ? unrepeated(got.code) : got.code;
  const { flow } = got;
  let links = once(flow.links);
  let nodes = [...flow.nodes.values()];

  // "Start" and "End" aren't steps, unless an arrow to or from one carries an answer.
  const idle = new Set(nodes.filter((n) => EDGE_WORDS.test(n.label.trim()) && !links.some((l) => l.label && (l.from === n.id || l.to === n.id))).map((n) => n.id));
  if (idle.size < nodes.length - 1) {
    nodes = nodes.filter((n) => !idle.has(n.id));
    links = links.filter((l) => !idle.has(l.from) && !idle.has(l.to));
  }

  const ways = new Map(nodes.map((n) => [n.id, new Set()])), touched = new Set();
  for (const l of links) { ways.get(l.from).add(l.to); touched.add(l.from).add(l.to); }

  const faults = [...flow.faults];
  if (done) {
    const all = [...flow.nodes.values()];
    if (all.length < 2 || !flow.links.length) {
      if (!faults.length) faults.push({ line: 0, say: "There is no flowchart here: join boxes with arrows, like A[first step] --> B[next step].", hides: true });
    } else {
      const linked = new Set(flow.links.flatMap((l) => [l.from, l.to]));
      for (const n of nodes) {
        if (!linked.has(n.id)) faults.push({ line: n.line, say: `No arrow leads to or from "${n.label}": join it to another box or leave it out.` });
        else if (n.shape === "ask" && /\?\s*$/.test(n.label) && ways.get(n.id).size === 1) faults.push({ line: n.line, say: `"${n.label}" has only one way out: add an arrow for the other answer, or make it a step in square brackets.` });
      }
    }
    faults.sort((a, b) => a.line - b.line);
  }

  const model = {
    dir: flow.dir === "LR" || flow.dir === "RL" ? "LR" : "TD",
    // A question is a box two ways leave. While it's written, a diamond is taken at its word.
    nodes: nodes.map(({ id, label, shape, named }) => ({ id, label: named ? label : label.replace(/_+/g, " ").trim(), ask: ways.get(id).size > 1 ? shape === "ask" || /\?\s*$/.test(label) : !done && shape === "ask" })),
    links,
    groups: flow.groups.map((g) => ({ id: g.id, title: g.title, members: g.members.filter((m) => ways.has(m)) })).filter((g) => g.members.length),
  };
  return { code: fixed, model, faults, empty: !model.nodes.length };
}

/** The layout for this place: the way it was asked for (down, or sideways) as loose as it fits, then the
 *  other way, then whichever would have to be made smallest the least (the stage does that). */
function fitted(model, width, tall = TALLEST) {
  const down = SQUEEZE.flatMap((how) => [how, { ...how, rise: CLOSE }]), sideways = SQUEEZE.slice(0, 2).map((how) => ({ ...how, sideways: true }));
  let best = null;
  for (const how of model.dir === "LR" ? [...sideways, ...down] : [...down, ...sideways]) {
    const at = layout(model, how), k = Math.min(1, width / at.width, tall / at.height);
    if (k === 1) return at;
    if (!best || k > best.k + 0.02) best = { at, k };
  }
  return best.at;
}

const said = (model) => {
  const into = new Set(model.links.map((l) => l.to)), out = new Set(model.links.map((l) => l.from));
  const first = model.nodes.find((n) => !into.has(n.id)) ?? model.nodes[0];
  const last = model.nodes.filter((n) => !out.has(n.id));
  const questions = model.nodes.filter((n) => n.ask).length;
  return `A flowchart of ${model.nodes.length} ${model.nodes.length === 1 ? "step" : "steps"}${questions ? `, ${questions} of them ${questions === 1 ? "a question" : "questions"}` : ""}, from "${first.label}"${last.length === 1 && last[0] !== first ? ` to "${last[0].label}"` : ""}.`;
};

const n1 = (v) => Math.round(v * 10) / 10;
/** A line through the points with its corners rounded. Every corner is in the path even where the line
 *  runs straight on, so that one with as many points can glide into another. */
function through(points) {
  let d = `M${n1(points[0][0])} ${n1(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const toA = Math.hypot(a[0] - b[0], a[1] - b[1]), toC = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const r = Math.min(10, toA / 2, toC / 2);
    const towards = (p, l) => (l ? [b[0] + ((p[0] - b[0]) * r) / l, b[1] + ((p[1] - b[1]) * r) / l] : b);
    const [s, e] = [towards(a, toA), towards(c, toC)];
    d += `L${n1(s[0])} ${n1(s[1])}Q${n1(b[0])} ${n1(b[1])} ${n1(e[0])} ${n1(e[1])}`;
  }
  const end = points.at(-1);
  return `${d}L${n1(end[0])} ${n1(end[1])}`;
}

export function shapes(model, { width, tall, round = 10 }) {
  if (!model.nodes.length) return { height: 0, shapes: [], controls: [], groups: [], says: "" };
  const at = fitted(model, width, tall ?? undefined);
  // Too wide for the place: it starts with its first box in sight, and no gap at either side.
  const first = at.boxes.get(model.nodes[0].id);
  const dx = at.width <= width ? 0 : Math.min(0, Math.max(width - at.width, width / 2 - (first.x + first.w / 2)));
  const out = [], x = (v) => n1(v + dx);
  // What a box brings into focus when pointed at: itself, the arrows leaving it and where they go.
  const near = new Map(model.nodes.map((n) => [n.id, [n.id]]));
  for (const l of model.links) { near.get(l.to).push(l.from); if (l.both) near.get(l.from).push(l.to); }

  for (const f of at.frames) {
    out.push({ id: `frame:${f.id}`, type: "rect", x: x(f.x), y: n1(f.y), w: n1(f.w), h: n1(f.h), r: round, fill: 0.03 });
    out.push({ id: `name:${f.id}`, type: "text", x: x(f.x + 10), y: n1(f.y + 13), text: f.title, size: TEXT.small, ink: "soft", anchor: "start" });
  }
  for (const { link, points, label } of at.wires) {
    const key = `${link.from}>${link.to}`, group = [link.from];
    const pts = points.map(([a, b]) => [a + dx, b]);
    out.push({
      id: `edge:${key}`, type: "path", d: through(pts), ink: "soft", width: link.thick ? 2.5 : 1.5, group,
      ...(link.head && { arrow: link.both ? "both" : "end" }),
      ...(link.dash ? { dash: "4 4" } : { grow: true }),
    });
    if (label) label.lines.forEach((text, i) => out.push({ id: `say:${key}:${i}`, type: "text", x: x(label.x), y: n1(label.y + i * TEXT.smallLine), text, size: TEXT.small, ink: "soft", anchor: label.anchor, halo: true, group, after: 120 }));
  }
  for (const n of model.nodes) {
    const b = at.boxes.get(n.id), group = near.get(n.id);
    out.push({ id: `box:${n.id}`, type: "rect", x: x(b.x), y: n1(b.y), w: n1(b.w), h: n1(b.h), r: round, group, after: 100, ...(n.ask ? { ink: "hot", width: 1.5, fill: "paper" } : { fill: 0.06 }) });
    b.lines.forEach((text, i) => out.push({ id: `word:${n.id}:${i}`, type: "text", x: x(b.x + b.w / 2), y: n1(b.y + b.h / 2 + (i - (b.lines.length - 1) / 2) * TEXT.line), text, size: TEXT.size, ink: "ink", group, after: 100 }));
  }
  return { height: Math.ceil(at.height), wide: Math.ceil(at.width), most: TALLEST, room: { x: Math.min(0, dx), y: 0, w: at.width, h: at.height }, shapes: out, controls: [], groups: model.nodes.map((n) => n.id), says: said(model) };
}

export default {
  name: "flow",
  about: "a process, steps with decisions, how the parts of a system connect, a tree of kinds or choices",
  words: ["flowchart", "diagram", "mermaid", "process", "pipeline", "steps", "architecture", "tree", "state", "mindmap"],
  lang: "mermaid",
  card: `You write the code for one thing that is shown inside a chat answer. An app draws it, and picks every colour, shape and font itself. Write only the code, no explanation.
Write a Mermaid flowchart.
- The first line is flowchart TD, or flowchart LR for a short chain of stages.
- One arrow on each line, in the order things happen.
- Give each box a short id, and its label the first time it appears.
- At most 20 boxes, and at most five words in a label. A label with brackets or quotes in it goes inside double quotes.
- Braces only for a real question, and then two or more arrows leave it, each named with its answer. Everything else is a step in square brackets.
- No boxes that only say where it starts or ends.
- No styles, classes or comments.`,
  opening: "",
  temperature: 0.2,
  note: (text) => `%% ${text}`,
  read,
  shapes,
  moves: "picture",
};
