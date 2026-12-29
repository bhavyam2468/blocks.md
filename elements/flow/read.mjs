// The whole of the code read, line by line: Mermaid's flowcharts, and its state diagrams and mind maps,
// which are flows too. The reader is the linter: what it can put right it does, in the code; what it
// can't becomes a fault the model is told about.

import { idFrom, statements, straight, written } from "./mermaid.mjs";

/** About as many boxes as can be taken in. */
export const MOST = 28;
/** Lines that only say how it should look, or what to do on a click: ours is the look. */
const IGNORED = /^\s*(style|classDef|class|click|linkStyle|accTitle|accDescr|direction|title|section)\b(?!\s*([-=]{2}|-\.|->|\[|\(|\{|&))/i;
const HEADER = /^\s*(?:graph|flowchart|flow chart)(?:-elk)?(?![\w-])\s*(TD|TB|BT|LR|RL)?\s*;?/i;
const STATES = /^\s*stateDiagram(-v2)?\s*$/i, MIND = /^\s*mindmap\s*$/i;
const OTHER = /^\s*(sequenceDiagram|classDiagram|erDiagram|gantt|pie|journey|gitGraph|timeline|quadrantChart|C4Context|sankey|xychart)/i;

export function read(code, { done = true } = {}) {
  const lines = code.split("\n");
  const flow = { dir: null, kind: "flowchart", nodes: new Map(), links: [], groups: [], faults: [] };
  const open = [], mind = [];
  let front = false, note = false, headed = false, full = false;
  const fault = (line, say, hides) => flow.faults.push({ line, say, ...(hides && { hides }) });

  function node(n, line) {
    if (n.id === "[*]") return null;
    let had = flow.nodes.get(n.id);
    if (!had) {
      if (flow.groups.some((g) => g.id === n.id)) return { id: n.id }; // an arrow to a whole group
      if (flow.nodes.size >= MOST) { if (!full) fault(line, `That is ${MOST} boxes, as many as fit: end the flowchart here.`); full = true; return null; }
      had = { id: n.id, label: n.label ?? n.id, shape: n.shape ?? "box", line, named: n.label !== undefined };
      flow.nodes.set(n.id, had);
      open.at(-1)?.members.push(n.id);
    } else if (n.label !== undefined) Object.assign(had, { label: n.label, shape: n.shape, named: true });
    return had;
  }

  /** A state diagram's `[*]` is where it starts, or where it ends. */
  const state = (n, first) => (n.id === "[*]" ? { id: first ? "start_" : "end_", label: first ? "Start" : "End" } : n);

  for (let i = 0; i < lines.length; i++) {
    const partial = !done && i === lines.length - 1;
    let line = straight(lines[i]).replace(/\r$/, "");
    const bare = line.trim();
    if (!bare) continue;
    if (bare === "---" && !headed && !flow.nodes.size) { front = !front; continue; }
    if (front || bare.startsWith("%%") || /^(```|#|\/\/)/.test(bare)) continue;
    if (note) { note = !/^end note/i.test(bare); continue; }

    if (!headed && !flow.nodes.size) {
      if (OTHER.test(bare)) { if (!partial) fault(i, "Only a flowchart can be drawn here: start with flowchart TD and join boxes with arrows.", true); break; }
      if (STATES.test(bare)) { flow.kind = "states"; headed = true; continue; }
      if (MIND.test(bare)) { flow.kind = "mind"; headed = true; flow.dir = "LR"; continue; }
      const head = HEADER.exec(line);
      if (head) {
        headed = true;
        flow.dir = head[1]?.toUpperCase() ?? null;
        line = line.slice(head[0].length);
        if (!line.trim()) continue;
      } else if (partial && /^(g|f|s|m)\w*\s*\w*$/i.test(bare)) continue;
    }
    if (flow.kind === "mind") { if (!partial) branch(line, i); continue; }
    if (IGNORED.test(line)) continue;
    if (/^\s*note\s+(left|right|over)\b/i.test(line)) { note = !line.includes(":"); continue; }

    const sub = /^\s*subgraph\b\s*(.*?)\s*;?\s*$/i.exec(line) ?? (flow.kind === "states" ? /^\s*state\s+(.*?)\s*\{\s*$/.exec(line) : null);
    if (sub) {
      if (partial) continue;
      const titled = /^([^\s["]+)\s*\[\s*"?(.*?)"?\s*\]?$/.exec(sub[1]);
      const title = (titled?.[2] ?? sub[1].replace(/^"|"$/g, "")).trim();
      const group = { id: titled?.[1] ?? idFrom(title), title, members: [] };
      open.push(group); flow.groups.push(group);
      continue;
    }
    if (/^\s*(end|\})\s*;?\s*$/.test(line)) { open.pop(); continue; }
    if (flow.kind === "states") {
      const as = /^\s*state\s+"([^"]*)"\s+as\s+(\S+)/.exec(line) ?? /^\s*([\w.]+)\s*:\s*(.+)$/.exec(line);
      if (as) { if (!partial) { const [, a, b] = as, long = line.includes(" as "); node({ id: long ? b : a, label: long ? a : b }, i); } continue; }
      if (/^\s*(state\s|--\s*$)/.test(line)) continue;
    }

    const listed = /^\s*(\d+[.)]|[-*•])\s+(?=[\p{L}"[])/u.exec(line);
    const got = statements(listed ? line.slice(listed[0].length) : line, partial);
    if (got.lost && !partial && !got.statements.some((c) => c.links.length)) {
      fault(i, "That line isn't Mermaid. Write one arrow on a line, like a box, then -->, then a box.");
      continue;
    }
    for (const chain of got.statements) {
      let from = null;
      chain.groups.forEach((group, at) => {
        const here = group.map((n) => node(flow.kind === "states" ? state(n, at === 0 && !!chain.links.length) : n, i)).filter(Boolean);
        const l = chain.links[at - 1];
        if (l && from) for (const a of from) for (const b of here) flow.links.push({ ...l, from: a.id, to: b.id, line: i });
        from = here;
      });
    }
    const fixed = got.fixed || got.lost || !!listed;
    if (fixed && !partial && flow.kind === "flowchart" && got.statements.length) lines[i] = `${/^\s*/.exec(lines[i])[0]}${headed && lines[i].match(HEADER) ? `${lines[i].match(HEADER)[0].trim()} ` : ""}${written(got.statements)}`;
  }

  function branch(line, i) {
    const depth = line.match(/^\s*/)[0].length;
    let text = line.trim().replace(/^[-*]\s+/, "").replace(/::.*$/, "");
    const shaped = /^[\w-]*?\s*(\(\(|\{\{|\)\)|\(|\[|\))(.*?)(\)\)|\}\}|\(\(|\)|\]|\()?$/.exec(text);
    if (shaped) text = shaped[2];
    text = text.replace(/^"|"$/g, "").replace(/\*\*/g, "").trim();
    if (!text) return;
    while (mind.length && mind.at(-1).depth >= depth) mind.pop();
    const n = node({ id: `m${i}`, label: text }, i);
    if (!n) return;
    if (mind.length) flow.links.push({ from: mind.at(-1).id, to: n.id, head: false, label: "", line: i });
    mind.push({ depth, id: n.id });
  }

  // The first box of a chart without its first line gets it in front, so that lines stay lines.
  if (!headed && flow.nodes.size) {
    const at = Math.min(...[...flow.nodes.values()].map((n) => n.line));
    if (done || at < lines.length - 1) lines[at] = `flowchart TD; ${lines[at].trimStart()}`;
  }
  joinGroups(flow);
  return { code: lines.join("\n"), flow };
}

/** An arrow to or from a whole group goes to its first box, or from its last. */
function joinGroups(flow) {
  const groups = new Map(flow.groups.map((g) => [g.id, g]));
  flow.links = flow.links.map((l) => {
    const from = flow.nodes.has(l.from) ? l.from : groups.get(l.from)?.members.at(-1);
    const to = flow.nodes.has(l.to) ? l.to : groups.get(l.to)?.members[0];
    return from && to && { ...l, from, to };
  }).filter(Boolean);
  // A box named before the group of the same name turned up.
  for (const id of groups.keys()) if (flow.nodes.get(id)?.named === false) flow.nodes.delete(id);
  flow.links = flow.links.filter((l) => flow.nodes.has(l.from) && flow.nodes.has(l.to));
}
