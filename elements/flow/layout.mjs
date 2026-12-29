// Where everything goes. Boxes stand in layers, each below what leads to it. In between two layers lies
// a row for the words on the arrows, which takes its own room among the lines passing through, so words
// never sit on a box or on each other. An arrow back to an earlier box goes round the side.
//
// It's all worked out "across" and "along": for one that runs downwards across is x and along is y, for
// one that runs sideways the other way round.
//
// So that it holds still while it's written, nothing already placed is ever reconsidered: which arrows
// are loops and where each box stands in its layer follow from the lines before it, and a new line only
// finds itself a place.

import { wrap, fit, widthOf } from "../kit/text.mjs";

export const TEXT = { size: 14, line: 18, small: 12, smallLine: 15 };
const PAD = { x: 14, y: 8 };
/** The longest a line of words on an arrow gets. */
const SAY = 112;
/** Between two tracks, the lines that run across between layers. */
const TRACK = 9;

/** Words in lines no longer than `room`; a word that's longer by itself is cut. */
function lines(text, room, size) {
  return String(text).split(/<br\s*\/?>|\\n/i).flatMap((part) => wrap(clean(part), room, size)).map((l) => fit(l, room, size));
}
const clean = (text) => text.replace(/<\/?[a-z][^>]*>/gi, "").replace(/\bfa[bsr]?:fa-[\w-]+\s*/g, "").replace(/#quot;|&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
const widest = (all, size) => Math.max(0, ...all.map((l) => widthOf(l, size)));

/** Each arrow is a loop if, by the arrows written before it, its end already leads to its start. */
function loops(links) {
  const next = new Map(), back = new Set();
  const reaches = (a, b, seen = new Set()) => a === b || (next.get(a) ?? []).some((n) => !seen.has(n) && seen.add(n) && reaches(n, b, seen));
  for (const l of links) {
    if (reaches(l.to, l.from)) back.add(l);
    else next.set(l.from, [...(next.get(l.from) ?? []), l.to]);
  }
  return back;
}

/** A box's layer: below everything that leads to it. One that nothing leads to sits just above what it
 *  leads to, however late it was written. */
function layers(nodes, forward) {
  const layer = new Map(nodes.map((n) => [n.id, 0]));
  for (let pass = 0; pass < nodes.length; pass++) {
    let moved = false;
    for (const l of forward) if (layer.get(l.to) <= layer.get(l.from)) { layer.set(l.to, layer.get(l.from) + 1); moved = true; }
    if (!moved) break;
  }
  const led = new Set(forward.map((l) => l.to));
  for (const n of nodes) {
    const to = forward.filter((l) => l.from === n.id).map((l) => layer.get(l.to));
    if (!led.has(n.id) && to.length) layer.set(n.id, Math.min(...to) - 1);
  }
  return layer;
}

/** How many of the arrows between two ranks an arrow from `item` would cross, standing at `p`. */
function crossings(rank, item, p, ties, others) {
  let n = 0;
  for (const [mine, far] of ties) for (const [a, b] of others) {
    if (a === item) continue;
    const here = rank.indexOf(a);
    if (b !== far && ((here >= p ? 1 : -1) * (far.at - b.at)) > 0) n++;
  }
  return n;
}

/** How far along its rank what `item` is tied to stands, from 0 to 1: what's above it, or else below. */
function leans(ranks, item, segments) {
  const tied = segments.flatMap(([a, b]) => (a === item && b.seated ? [b] : b === item && a.seated ? [a] : []));
  const over = tied.filter((f) => f.rank < item.rank), far = over.length ? over : tied;
  return far.length ? far.reduce((s, f) => s + (f.at + 0.5) / ranks[f.rank].length, 0) / far.length : 1;
}

/** Puts `item` into its rank where it crosses least, then in the order of what it comes from, after
 *  those that come from the same. */
function seat(ranks, item, segments) {
  const rank = (ranks[item.rank] ??= []);
  const ties = segments.filter(([a, b]) => (a === item && b.seated) || (b === item && a.seated)).map(([a, b]) => [item, a === item ? b : a]);
  const sides = [item.rank - 1, item.rank + 1].map((r) => ({
    ties: ties.filter(([, far]) => far.rank === r),
    others: segments.filter(([a, b]) => a.seated && b.seated && a !== item && b !== item && Math.min(a.rank, b.rank) === Math.min(r, item.rank) && Math.max(a.rank, b.rank) === Math.max(r, item.rank)).map(([a, b]) => (a.rank === item.rank ? [a, b] : [b, a])),
  }));
  const mine = leans(ranks, item, segments);
  let wants = 0;
  rank.forEach((other, i) => { if (leans(ranks, other, segments) <= mine + 1e-6) wants = i + 1; });
  let best = null;
  for (let p = 0; p <= rank.length; p++) {
    // Boxes of one group stay together, and groups keep the order they came in.
    if (item.group >= 0 && (rank.slice(0, p).some((i) => i.group > item.group) || rank.slice(p).some((i) => i.group >= 0 && i.group < item.group))) continue;
    const cost = sides.reduce((s, side) => s + crossings(rank, item, p, side.ties, side.others), 0) * 10 + Math.abs(p - wants);
    if (!best || cost < best.cost) best = { p, cost };
  }
  rank.splice(best?.p ?? rank.length, 0, item);
  rank.forEach((i, at) => { i.at = at; });
  item.seated = true;
}

/** The nearest places to the wished for ones that keep the order and the room between. */
function settle(rank, wish, gapOf) {
  const offset = [];
  let sum = 0;
  rank.forEach((item, i) => { if (i) sum += rank[i - 1].after + gapOf(rank[i - 1], item) + item.before; offset.push(sum); });
  const blocks = [];
  rank.forEach((item, i) => {
    const [to, weight] = wish(item);
    let block = { sum: (to - offset[i]) * weight, weight, n: 1 };
    while (blocks.length && blocks.at(-1).sum / blocks.at(-1).weight >= block.sum / block.weight) {
      const b = blocks.pop();
      block = { sum: b.sum + block.sum, weight: b.weight + block.weight, n: b.n + block.n };
    }
    blocks.push(block);
  });
  let i = 0;
  for (const b of blocks) for (let k = 0; k < b.n; k++, i++) rank[i].c = b.sum / b.weight + offset[i];
}

function across(ranks, gapOf) {
  for (const rank of ranks) settle(rank, () => [0, 1], gapOf);
  const pull = (item, sides, firm) => {
    let sum = 0, weight = 0;
    for (const side of sides) for (const far of item[side]) { const w = far.node ? 1 : firm; sum += far.c * w; weight += w; }
    return weight ? [sum / weight, item.node ? weight : weight * firm] : [item.c, 0.1];
  };
  const down = ranks, up = [...ranks].reverse();
  for (const [order, sides] of [[down, ["above"]], [up, ["below"]], [down, ["above"]], [up, ["below"]], [down, ["above"]], [down, ["above", "below"]]]) {
    for (const rank of order) settle(rank, (i) => pull(i, sides, 3), gapOf);
  }
  // A box with several ways out stands in the middle of where they go.
  for (const rank of up) settle(rank, (i) => (i.node && i.below.length > 1 ? [i.below.reduce((s, f) => s + f.c, 0) / i.below.length, 4] : [i.c, 1]), gapOf);
  // Last, the passing lines pull themselves straight.
  for (const order of [down, up, down]) for (const rank of order) settle(rank, (i) => (i.node ? [i.c, 4] : pull(i, ["above", "below"], 12)), gapOf);
}

/** Is there room for `item` at `c`? A passing line can do with a little less than it was given. */
function free(rank, item, c, gapOf) {
  const l = rank[item.at - 1], r = rank[item.at + 1], spare = item.say ? 0.1 : 6;
  return (!l || l.c + l.after + gapOf(l, item) + item.before <= c + spare) && (!r || c + item.after + gapOf(item, r) + r.before <= r.c + spare);
}

export function layout(model, { wrapAt, gap, sideways = false, rise = 32 }) {
  const { nodes, links } = model;
  const back = loops(links);
  const layer = layers(nodes, links.filter((l) => !back.has(l)));
  const groupOf = new Map();
  model.groups.forEach((g, i) => g.members.forEach((m) => groupOf.set(m, i)));
  const gapOf = (a, b) => (a.node && b.node ? gap : 12) + (a.group !== b.group && (a.group >= 0 || b.group >= 0) ? 24 : 0);

  const items = new Map();
  for (const n of nodes) {
    const text = lines(n.label, wrapAt, TEXT.size);
    if (!text.length) text.push("");
    const w = Math.max(40, widest(text, TEXT.size) + PAD.x * 2), h = text.length * TEXT.line + PAD.y * 2;
    const half = (sideways ? h : w) / 2;
    items.set(n.id, { node: n, rank: layer.get(n.id) * 2, group: groupOf.get(n.id) ?? -1, text, w, h, before: half, after: half, deep: sideways ? w : h, above: [], below: [] });
  }
  const make = (rank, group) => ({ rank, group, before: 0, after: 0, deep: 0, above: [], below: [] });

  // Every arrow as a chain of places, one in each rank it passes. A short way back runs beside the way
  // there; a long one goes round.
  const chains = [], round = [], segments = [];
  for (const link of links) {
    const a = items.get(link.from), b = items.get(link.to);
    if (back.has(link) && a.rank - b.rank !== 2) { round.push({ link, from: a, to: b }); continue; }
    const [top, bottom] = a.rank < b.rank ? [a, b] : [b, a];
    const chain = [top];
    const group = top.group === bottom.group ? top.group : -1;
    for (let r = top.rank + 1; r < bottom.rank; r++) chain.push(make(r, group));
    chain.push(bottom);
    for (let i = 1; i < chain.length; i++) segments.push([chain[i - 1], chain[i]]);
    chains.push({ link, chain, flipped: top !== a });
  }
  const ranks = [];
  for (const { chain } of chains) for (const item of chain) if (!item.seated) seat(ranks, item, segments);
  for (const item of items.values()) if (!item.seated) seat(ranks, item, segments);
  for (let r = 0; r < ranks.length; r++) ranks[r] ??= [];

  // The words go beside their arrow, on the outer side of a fork.
  const words = (link) => {
    const text = link.label ? lines(link.label, SAY, TEXT.small).slice(0, 2) : [];
    return text.length ? { text, w: widest(text, TEXT.small), h: text.length * TEXT.smallLine } : null;
  };
  const room = (item, say, left) => {
    item.say = say; item.left = left;
    const [near, far] = sideways ? [2, say.h + 6] : [2, say.w + 9];
    [item.before, item.after] = left ? [far, near] : [near, far];
    item.deep = sideways ? say.w + 12 : say.h;
  };
  for (const { link, chain } of chains) {
    const say = words(link);
    if (!say) continue;
    const item = chain[1], siblings = chains.filter((c) => c.chain[0] === chain[0] && c.link.label).map((c) => c.chain[1]);
    room(item, say, siblings.length > 1 && siblings.every((s) => s.at >= item.at));
  }
  // A way back leaves by the side if its box is the last of its layer, else downwards first.
  const sided = new Set();
  for (const way of round) {
    way.say = words(way.link);
    way.side = ranks[way.from.rank].at(-1) === way.from && !sided.has(way.from);
    if (way.side) { sided.add(way.from); continue; }
    const r = way.from.rank + 1;
    const item = make(r, -1);
    item.seated = true;
    item.at = (ranks[r] ??= []).push(item) - 1;
    way.via = item;
    item.above.push(way.from);
    if (way.say) room(item, way.say, false);
  }
  for (let r = 0; r < ranks.length; r++) ranks[r] ??= [];
  for (const [a, b] of segments) { a.below.push(b); b.above.push(a); }
  across(ranks, gapOf);

  // Straighten: a passing line stands right over where it's going, or right under where it came from,
  // or failing that just beside whatever is in its way.
  for (const { chain } of chains) {
    const inner = chain.slice(1, -1), [top, end] = [chain[0], chain.at(-1)];
    const goals = end.above.length > 1 ? [top.c, end.c] : [end.c, top.c];
    const beside = inner.flatMap((i) => {
      const [l, r] = [ranks[i.rank][i.at - 1], ranks[i.rank][i.at + 1]];
      return [...(l ? [l.c + l.after + gapOf(l, i)] : []), ...(r ? [r.c - r.before - gapOf(i, r)] : [])];
    }).sort((a, b) => Math.abs(a - end.c) - Math.abs(b - end.c));
    const goal = inner.length && [...goals, ...inner.map((i) => i.c), ...beside].find((c) => inner.every((i) => free(ranks[i.rank], i, c, gapOf)));
    if (goal !== undefined) for (const i of inner) i.c = goal;
  }

  const least = Math.min(...ranks.flat().map((i) => i.c - i.before));
  for (const item of ranks.flat()) item.c -= least;

  // Ways back to one box share a lane. The shortest lane is nearest in, each beyond all it passes.
  const lanes = [...Map.groupBy(round, (w) => w.to).values()].map((ways) => ({ ways, lo: ways[0].to.rank - 1, hi: Math.max(...ways.map((w) => w.from.rank)) + 1 }));
  lanes.sort((a, b) => a.hi - a.lo - (b.hi - b.lo));
  lanes.forEach((lane, n) => {
    let at = Math.max(...ranks.slice(Math.max(0, lane.lo), lane.hi + 1).flat().map((i) => i.c + i.after)) + 16;
    for (const w of lane.ways) if (w.side && w.say) at = Math.max(at, w.from.c + w.from.after + (sideways ? w.say.h : w.say.w) + 16);
    for (const l of lanes.slice(0, n)) if (l.lo <= lane.hi && lane.lo <= l.hi) at = Math.max(at, l.at + 14);
    lane.at = at;
    for (const way of lane.ways) Object.assign(way, { lane: at, direct: ranks[way.to.rank].at(-1) === way.to });
  });

  // ---- The tracks: where lines run across, between one rank and the next -------------------------
  const runs = ranks.map(() => []);
  /** A run across below rank `r`, from `a` to `b`; ones with the same key may share a track. */
  const run = (r, a, b, key) => {
    const one = { lo: Math.min(a, b), hi: Math.max(a, b), key, track: 0 };
    if (one.hi - one.lo < 0.5) return one;
    const taken = new Set(runs[r].filter((o) => o.key !== key && o.lo < one.hi + 6 && one.lo < o.hi + 6).map((o) => o.track));
    const same = runs[r].find((o) => o.key === key);
    one.track = same && !taken.has(same.track) ? same.track : 0;
    while (taken.has(one.track)) one.track++;
    runs[r].push(one);
    return one;
  };

  const twoWay = new Set(links.filter((l) => links.some((o) => o.from === l.to && o.to === l.from)));
  const inner = (box, c) => Math.min(box.c + box.before - 12, Math.max(box.c - box.before + 12, c));
  const fits = (box, c) => Math.abs(inner(box, c) - c) < 0.5;
  for (const wire of chains) {
    const { chain, link, flipped } = wire;
    const top = chain[0], end = chain.at(-1);
    const alone = top.below.length === 1, only = end.above.length === 1;
    const next = chain[1] === end ? (only && alone ? top.c : end.c) : chain[1].c;
    // It leaves straight down where it can, from the middle otherwise.
    const start = twoWay.has(link) ? inner(top, chain[1].node ? top.c + (flipped ? 14 : -14) : next) : (alone || Math.abs(next - top.c) < 14) && fits(top, next) ? next : top.c;
    const prev = chain.length > 2 ? chain.at(-2).c : start;
    const finish = twoWay.has(link) ? inner(end, chain.length > 2 ? prev : end.c + (flipped ? 14 : -14)) : (only || Math.abs(prev - end.c) < 14) && fits(end, prev) ? prev : end.c;
    wire.cs = [start, ...chain.slice(1, -1).map((i) => i.c), finish];
    wire.runs = wire.cs.slice(1).map((c, i) => {
      const r = chain[i].rank, even = r % 2 === 0;
      return run(r, wire.cs[i], c, even ? `from:${link.from}` : `to:${link.to}`);
    });
  }
  for (const way of round) {
    const { from, to, lane } = way;
    if (!way.side) {
      way.out = run(from.rank, from.c, way.via.c, `from:${way.link.from}`);
      way.along = run(way.via.rank, way.via.c, lane, `back:${way.link.from}>${way.link.to}`);
    }
    if (!way.direct && to.rank > 0) way.in = run(to.rank - 1, lane, to.c + to.before / 2, `to:${way.link.to}`);
  }

  // ---- Along: the ranks, one after the other -----------------------------------------------------
  const opens = new Set(model.groups.map((g) => Math.min(...g.members.map((m) => items.get(m).rank))));
  // A way back into the first layer comes round above it.
  let y = round.some((w) => !w.direct && w.to.rank === 0) ? 24 : 0;
  if (opens.has(0)) y += 30;
  const depth = ranks.map((rank) => Math.max(0, ...rank.map((i) => i.deep)));
  const start = [], track = [];
  const need = (r) => (runs[r]?.length ? Math.max(...runs[r].map((o) => o.track)) + 1 : 0);
  for (let l = 0; l * 2 < ranks.length; l++) {
    const r = l * 2;
    start[r] = y;
    y += depth[r];
    if (r + 1 >= ranks.length) break;
    const a = need(r), say = depth[r + 1], b = need(r + 1);
    // Sideways, the arrows need a little more length to be seen.
    const least = sideways ? 36 : rise;
    let tall;
    if (!say) {
      const all = a + b;
      tall = Math.max(least, least - 10 + all * TRACK);
      const first = y + (tall - (all - 1) * TRACK) / 2 - 2;
      track[r] = first; track[r + 1] = first + a * TRACK;
      start[r + 1] = first + a * TRACK - TRACK / 2;
    } else {
      track[r] = y + 9;
      start[r + 1] = y + (a ? 9 + (a - 1) * TRACK + 7 : 5);
      track[r + 1] = start[r + 1] + say + 6;
      tall = Math.max(least, start[r + 1] - y + say + (b ? 6 + (b - 1) * TRACK + 14 : 10));
    }
    y += tall + (opens.has(r + 2) ? 30 : 0);
  }
  const bend = (r, o) => (track[r] ?? (start[r] ?? 0) + depth[r] + 16) + o.track * TRACK;

  // ---- Points -----------------------------------------------------------------------------------
  const xy = (c, m) => (sideways ? [m, c] : [c, m]);
  const along = (box) => { const top = start[box.rank] + (depth[box.rank] - box.deep) / 2; return [top, top + box.deep, top + box.deep / 2]; };
  const boxes = new Map(nodes.map((n) => {
    const i = items.get(n.id), [top] = along(i);
    const [x, y_] = xy(i.c - i.before, top);
    return [n.id, { x, y: y_, w: i.w, h: i.h, lines: i.text }];
  }));
  /** Where the words go: beside the line, in the room kept for them. */
  const sayAt = (item, say) => {
    const mid = start[item.rank] + depth[item.rank] / 2;
    if (sideways) return { lines: say.text, x: mid, y: item.c + (item.left ? -1 : 1) * (say.h / 2 + 3) - (say.text.length - 1) * TEXT.smallLine / 2, anchor: "middle" };
    return { lines: say.text, x: item.c + (item.left ? -6 : 6), y: mid - (say.text.length - 1) * TEXT.smallLine / 2, anchor: item.left ? "end" : "start" };
  };

  const wires = chains.map(({ link, chain, cs, runs: across_, flipped }) => {
    let pts = [[cs[0], along(chain[0])[1]]];
    for (let i = 1; i < cs.length; i++) {
      const m = bend(chain[i - 1].rank, across_[i - 1]);
      pts.push([cs[i - 1], m], [cs[i], m]);
    }
    pts.push([cs.at(-1), along(chain.at(-1))[0]]);
    if (flipped) pts = pts.reverse();
    return { link, points: pts.map(([c, m]) => xy(c, m)), label: chain[1].say ? sayAt(chain[1], chain[1].say) : null };
  });
  for (const way of round) {
    const { link, from, to, lane, say } = way;
    const pts = [];
    let label = null;
    if (way.side) {
      const [, , mid] = along(from), edge = from.c + from.after;
      pts.push([edge, mid], [lane, mid]);
      if (say) label = sideways ? { lines: say.text, x: along(from)[1] + 6, y: edge + say.h / 2 + 2, anchor: "start" } : { lines: say.text, x: edge + 6, y: mid - 9 - (say.text.length - 1) * TEXT.smallLine, anchor: "start" };
    } else {
      pts.push([from.c, along(from)[1]], [from.c, bend(from.rank, way.out)], [way.via.c, bend(from.rank, way.out)], [way.via.c, bend(way.via.rank, way.along)], [lane, bend(way.via.rank, way.along)]);
      if (way.via.say) label = sayAt(way.via, way.via.say);
    }
    const [top, , mid] = along(to);
    if (way.direct) pts.push([lane, mid], [to.c + to.after, mid]);
    else {
      const m = to.rank > 0 ? bend(to.rank - 1, way.in) : top - 16, c = to.c + to.before / 2;
      pts.push([lane, m], [c, m], [c, top]);
    }
    wires.push({ link, points: pts.map(([c, m]) => xy(c, m)), label });
  }

  // ---- Groups: a ground behind their boxes, where nobody else stands on it -----------------------
  const frames = [];
  const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const g of model.groups) {
    const mine = g.members.map((m) => boxes.get(m));
    const x = Math.min(...mine.map((b) => b.x)) - 10, top = Math.min(...mine.map((b) => b.y)) - 26;
    const title = fit(clean(g.title), 180, TEXT.small);
    const frame = { id: g.id, title, x, y: top, w: Math.max(widthOf(title, TEXT.small) + 20, Math.max(...mine.map((b) => b.x + b.w)) + 10 - x), h: Math.max(...mine.map((b) => b.y + b.h)) + 10 - top };
    if (nodes.some((n) => !g.members.includes(n.id) && hits(frame, boxes.get(n.id))) || frames.some((f) => hits(frame, f))) continue;
    frames.push(frame);
  }

  let low = 0, high = 0;
  // Its size, with what sticks out to the left or above brought in.
  const xs = [], ys = [];
  for (const b of [...boxes.values(), ...frames]) { xs.push(b.x, b.x + b.w); ys.push(b.y, b.y + b.h); }
  for (const w of wires) {
    for (const [a, b] of w.points) { xs.push(a); ys.push(b); }
    if (w.label) for (const l of w.label.lines) {
      const wide = widthOf(l, TEXT.small), left = w.label.x - (w.label.anchor === "end" ? wide : w.label.anchor === "middle" ? wide / 2 : 0);
      xs.push(left, left + wide);
    }
  }
  // A pixel to spare, so that no outline is shaved off at an edge.
  low = Math.min(0, ...xs) - 1; high = Math.min(0, ...ys) - 1;
  for (const b of [...boxes.values(), ...frames]) { b.x -= low; b.y -= high; }
  for (const w of wires) { w.points = w.points.map(([a, b]) => [a - low, b - high]); if (w.label) { w.label.x -= low; w.label.y -= high; } }
  return { boxes, wires, frames, width: Math.max(...xs) - low + 1, height: Math.max(...ys) - high + 2 };
}
