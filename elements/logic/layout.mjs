// Where everything in a circuit goes. Columns from the inputs to the outputs, each gate one further than what feeds
// it; a wire that passes a column gets a place in it like a gate, so that it never runs through one. Between two
// columns each wire that has to climb gets an upright of its own.
//
//   layout(model, { stretch }) -> { w, h, nodes: [{ id, kind, x, y, w, h, net, pins: [{ net, x, y }], out: { x, y } }],
//                                   wires: [{ net, at, paths: [[[x, y], …]], dots: [[x, y]] }] }

export const SIZE = { gate: 42, pin: 13, box: 28, bubble: 7 };
const TRACK = 9, CHANNEL = 26, APART = 16, LANE = 13, PASSES = 14;

const inverted = (t) => /^(nand|nor|xnor|not)$/.test(t);

export function layout({ inputs, outputs, gates }, { stretch = 0, lead = 30, trail = 30 } = {}) {
  const col = new Map(inputs.map((n) => [n, 0])), nodes = inputs.map((n) => ({ id: `i:${n}`, name: n, kind: "input", net: n, col: 0, w: SIZE.box, h: 26, ins: [] }));
  for (const g of gates) {
    const c = 1 + Math.max(0, ...g.ins.map((n) => col.get(n) ?? 0));
    col.set(g.out, c);
    nodes.push({ id: `g:${g.id}`, kind: g.type, net: g.out, col: c, w: SIZE.gate + (inverted(g.type) ? SIZE.bubble : 0), h: Math.max(32, g.ins.length * SIZE.pin + 8), ins: [...g.ins] });
  }
  const last = 1 + Math.max(0, ...nodes.map((n) => n.col));
  for (const o of outputs) nodes.push({ id: `o:${o.name}`, name: o.name, kind: "output", net: null, col: last, w: SIZE.box, h: 26, ins: [o.net] });

  // Lanes for the wires that go past.
  const lanes = new Map();
  for (const n of [...nodes]) for (const net of n.ins) if (typeof net === "string") for (let c = (col.get(net) ?? 0) + 1; c < n.col; c++) if (!lanes.has(`${net}@${c}`)) { const lane = { id: `l:${net}@${c}`, kind: "lane", net, col: c, w: SIZE.gate, h: LANE, ins: [net] }; lanes.set(`${net}@${c}`, lane); nodes.push(lane); }
  const columns = Array.from({ length: last + 1 }, (_, c) => nodes.filter((n) => n.col === c));
  const from = new Map(); // net@column -> what it leaves from there
  for (const n of nodes) if (n.net && n.kind !== "output") from.set(`${n.net}@${n.col}`, n);
  const source = (n, net) => from.get(`${net}@${n.col - 1}`);
  const sinks = new Map(nodes.map((n) => [n, []]));
  for (const n of nodes) for (const net of n.ins) { const s = typeof net === "string" && source(n, net); if (s) sinks.get(s).push(n); }

  // Each column in the order of what it's joined to, there and back a few times; then as straight as it goes.
  for (const c of columns) c.forEach((n, i) => { n.y = i * 40; });
  const mean = (all) => all.reduce((t, v) => t + v, 0) / all.length;
  const wish = (n, side) => { const all = side < 0 ? n.ins.map((net) => typeof net === "string" && source(n, net)).filter(Boolean) : sinks.get(n); return all.length ? mean(all.map((o) => o.y)) : n.y; };
  const settle = (c) => { // as near as can be to where each wants to be, none on another
    const heaps = [];
    for (const n of c) {
      let heap = { all: [n], at: n.want, size: 0 };
      const gap = (a, b) => (a.h + b.h) / 2 + (a.kind === "lane" && b.kind === "lane" ? 4 : a.kind === "lane" || b.kind === "lane" ? 7 : APART);
      const offsets = (h) => { let y = 0; return h.all.map((m, i) => (i ? (y += gap(h.all[i - 1], m)) : 0)); };
      const put = (h) => { const o = offsets(h); h.at = mean(h.all.map((m, i) => m.want - o[i])); h.size = o.at(-1); };
      put(heap);
      while (heaps.length) { const p = heaps.at(-1); if (p.at + p.size + gap(p.all.at(-1), heap.all[0]) <= heap.at + 1e-6) break; heaps.pop(); heap = { all: [...p.all, ...heap.all] }; put(heap); }
      heaps.push(heap);
      heap.offsets = offsets(heap);
    }
    for (const h of heaps) h.all.forEach((n, i) => { n.y = h.at + h.offsets[i]; });
  };
  for (let pass = 0; pass < PASSES; pass++) {
    const side = pass % 2 ? 1 : -1, sorts = pass < PASSES - 5;
    for (const c of side < 0 ? columns : [...columns].reverse()) {
      if (side < 0 ? c === columns[0] : c === columns.at(-1)) { if (pass < 2) { c.forEach((n) => { n.want = n.y; }); settle(c); } continue; }
      c.forEach((n) => { n.want = pass >= PASSES - 2 ? (wish(n, -1) + wish(n, 1)) / 2 : wish(n, side); });
      if (sorts && !(c === columns[0] || c === columns.at(-1))) c.sort((a, b) => a.want - b.want);
      settle(c);
    }
  }
  if (columns.length > 1) { for (const n of columns.at(-1)) n.want = wish(n, -1); columns.at(-1).sort((a, b) => a.want - b.want); settle(columns.at(-1)); } // an output stands right behind its gate
  const top = Math.min(...nodes.map((n) => n.y - n.h / 2)), h = Math.max(...nodes.map((n) => n.y + n.h / 2)) - top;
  for (const n of nodes) { n.y -= top; }

  // Its inputs in the order their wires come in from above. Two of one gate don't care which is which.
  for (const n of nodes) {
    const order = n.ins.map((net) => ({ net, from: typeof net === "string" ? source(n, net)?.y ?? n.y : n.y }));
    if (n.kind !== "output" && n.kind !== "lane") order.sort((a, b) => a.from - b.from);
    n.pins = order.map(({ net }, i) => ({ net, y: n.y + (i - (order.length - 1) / 2) * SIZE.pin }));
  }

  // The space between two columns: every wire that has to climb there gets an upright.
  const channels = columns.slice(1).map((c, i) => {
    const nets = new Map();
    for (const n of c) for (const p of n.pins) {
      const s = typeof p.net === "string" && from.get(`${p.net}@${i}`);
      if (!s) continue;
      if (!nets.has(p.net)) nets.set(p.net, { net: p.net, s, to: [] });
      nets.get(p.net).to.push({ n, p });
    }
    for (const w of nets.values()) for (const t of w.to) if (Math.abs(t.p.y - w.s.y) < 1.5 && t.n.kind === "lane") t.n.y = t.p.y = w.s.y;
    const climbs = [...nets.values()].filter((w) => w.to.some((t) => Math.abs(t.p.y - w.s.y) > 0.5));
    // A wire coming in at the height another leaves at has to turn off first, or they'd look like one.
    const before = (a, b) => b.to.some((t) => Math.abs(t.p.y - a.s.y) < 6);
    const order = [], left = climbs.sort((a, b) => b.s.y - a.s.y);
    while (left.length) { const at = left.findIndex((w) => !left.some((o) => o !== w && before(o, w))); order.push(left.splice(Math.max(0, at), 1)[0]); }
    order.forEach((w, k) => { w.track = k; });
    return { nets: [...nets.values()], tracks: order.length };
  });

  const wide = columns.map((c) => Math.max(...c.map((n) => (n.kind === "lane" ? 0 : n.w)), 0));
  const natural = lead + trail + wide.reduce((a, b) => a + b, 0) + channels.reduce((a, c) => a + CHANNEL + c.tracks * TRACK, 0);
  const more = Math.max(0, Math.min((stretch - natural) / Math.max(1, channels.length), 34));
  let x = lead;
  const wires = [];
  columns.forEach((c, i) => {
    for (const n of c) { n.x = x; n.laneTo = x + wide[i]; for (const p of n.pins) p.x = x; }
    x += wide[i];
    const ch = channels[i];
    if (!ch) return;
    const room = CHANNEL + ch.tracks * TRACK + more, x0 = x, first = x0 + (room - (ch.tracks - 1) * TRACK) / 2;
    for (const w of ch.nets) {
      const sx = w.s.kind === "lane" ? w.s.x : w.s.x + w.s.w, sy = w.s.y, tx = first + (w.track ?? 0) * TRACK, ys = w.to.map((t) => t.p.y);
      const wire = { net: w.net, at: i, paths: w.to.map((t) => { const end = [x0 + room, t.p.y]; return Math.abs(t.p.y - sy) < 0.5 ? [[sx, sy], end] : [[sx, sy], [tx, sy], [tx, t.p.y], end]; }), dots: [] };
      const up = ys.filter((y) => y < sy - 0.5), down = ys.filter((y) => y > sy + 0.5), straight = ys.length - up.length - down.length;
      if ((up.length > 0) + (down.length > 0) + (straight > 0) > 1) wire.dots.push([tx, sy]);
      for (const y of [...up.filter((v) => v > Math.min(...up)), ...down.filter((v) => v < Math.max(...down))]) wire.dots.push([tx, y]);
      wires.push(wire);
    }
    x += room;
  });
  return { w: x + trail, h, nodes: nodes.filter((n) => n.kind !== "lane"), wires };
}
