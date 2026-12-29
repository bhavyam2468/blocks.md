// Graphs of functions and curves, from lines of plain maths as you'd type them into Desmos. A letter with a
// value is a slider. It can be moved and zoomed: the part of the plane that's in view is worked out anew
// for every frame, so lines keep their thickness and curves never end.

import { label, labelWidth, plain } from "../kit/label.mjs";
import { AREA, DOT, HAIR, LINE, NAME, NEAR, SHADES, SMALL, turn } from "../kit/look.mjs";
import { say, ticks } from "../kit/scale.mjs";
import { widthOf } from "../kit/text.mjs";
import { area, clip, contour, features, frame, path, trace } from "./curves.mjs";
import { read } from "./reader.mjs";
import { crossings, field, home, of, reach, scope, walker } from "./view.mjs";

const WIDE = 560, SHAPE = 0.62, MARK = 78;
/** The pointer sticks to a zero, a peak or a crossing from this near. */
const CATCH = 8, REACH = 60;

const homes = new WeakMap(); // a model -> its first view, by size: that takes a moment to work out
function start(model, w, h) {
  const key = `${w}x${h}`, all = homes.get(model) ?? homes.set(model, {}).get(model);
  return (all[key] ??= home(model, w, h));
}

const GREEK = [[1, "π"], [1 / 2, "π/2"], [1 / 3, "π/3"], [1 / 4, "π/4"]];
/** The marks along x: round numbers, or parts of π when that's what the curves go by. */
function across(model, v, w) {
  const about = Math.max(2, Math.min(6, w / MARK));
  if (!model.trig || v.x1 - v.x0 > 200) return ticks(v.x0, v.x1, about).at.map((x) => [x, say(x, ticks(v.x0, v.x1, about).step)]);
  const step = [...GREEK].reverse().map(([k]) => k * Math.PI).concat([2, 4, 5, 10, 20].map((k) => k * Math.PI)).find((s) => (v.x1 - v.x0) / s <= about + 0.5) ?? 20 * Math.PI, out = [];
  for (let i = Math.ceil(v.x0 / step); i * step <= v.x1; i++) {
    const q = Math.round((i * step) / (Math.PI / 12)), g = (a, b) => (b ? g(b, a % b) : a), d = g(Math.abs(q), 12) || 1, top = Math.abs(q) / d, low = 12 / d;
    out.push([i * step, q ? `${q < 0 ? "−" : ""}${top === 1 ? "" : top}π${low > 1 ? `/${low}` : ""}` : "0"]);
  }
  return out;
}

/** One curve in this view, as runs of points. */
function runs(model, c, set, v, w) {
  if (c.type === "implicit") { const F = field(model, c, set); return contour((X, Y) => F(v.x(X), v.y(Y)), v); }
  if (c.type === "param" || c.type === "polar") { const at = walker(model, c, set), [a, b] = reach(model, c); return clip(trace((p) => { const q = at(p); return q && [v.X(q[0]), v.Y(q[1])]; }, a, b, 240, v), v); }
  const f = of(model, c, set), put = c.type === "x" ? (p) => { const q = f(p); return Number.isFinite(q) ? [v.X(q), v.Y(p)] : null; } : (p) => { const q = f(p); return Number.isFinite(q) ? [v.X(p), v.Y(q)] : null; };
  const [a, b] = c.type === "x" ? [v.y0, v.y1] : [v.x0, v.x1];
  return clip(trace(put, a, b, Math.ceil(w / 5), v), v);
}
const point = (x, y, fine) => `(${say(x, fine)}, ${say(y, fine)})`;

function shapes(model, { width, tall, done, state = {}, before, view, held, point: hand }) {
  const named = model.curves.filter((c) => c.label && !c.guide), several = model.curves.length > 1 && named.length > 0;
  // A name stands where its curve ends: in a column at the right, or beside it where it runs off the top.
  const wide = start(model, Math.round(Math.min(tall ? 1600 : WIDE, width)), 300), leaves = (c) => { if (c.type !== "y") return false; const y = of(model, c, state)(wide.x1); return !(y >= wide.y0 && y <= wide.y1); };
  const names = named.filter((c) => !leaves(c)).map((c) => labelWidth(label(c.label), SMALL)), side = several && names.length ? Math.min(width * 0.34, Math.max(...names) + 18) : 0;
  const W = Math.min(tall ? 1600 : WIDE, width) - side, H = Math.round(tall ? Math.max(120, tall - 6) : Math.min(W, WIDE) * SHAPE);
  const first = frame(start(model, Math.round(W), H), W, H), k = view?.k ?? 1, away = Boolean(view && (view.k !== 1 || view.x || view.y));
  const v = away ? frame({ x0: first.x(-view.x / k), x1: first.x((W - view.x) / k), y0: first.y((H - view.y) / k), y1: first.y(-view.y / k) }, W, H) : first;
  const out = [], text = (id, x, y, t, more) => out.push({ type: "text", id, x, y, text: t, size: SMALL, ink: "soft", halo: true, ...more });

  // The axes, along the edge when nought is out of sight; a grid only while you're moving around.
  const ax = Math.min(H, Math.max(0, v.Y(0))), ay = Math.min(W, Math.max(0, v.X(0)));
  const xs = across(model, v, W), ty = ticks(v.y0, v.y1, Math.max(2, Math.min(5, H / 50)));
  if (held || away) { for (const [x] of xs) out.push({ type: "line", id: `gx:${x.toFixed(6)}`, x1: v.X(x), x2: v.X(x), y1: 0, y2: H, width: HAIR, ink: "hair", opacity: 0.5 }); for (const y of ty.at) out.push({ type: "line", id: `gy:${y}`, x1: 0, x2: W, y1: v.Y(y), y2: v.Y(y), width: HAIR, ink: "hair", opacity: 0.5 }); }
  out.push({ type: "line", id: "line", x1: 0, y1: ax, x2: W, y2: ax, width: HAIR, ink: "hair" }, { type: "line", id: "y", x1: ay, y1: 0, x2: ay, y2: H, width: HAIR, ink: "hair" });

  model.regions.forEach((r, i) => {
    const s = scope(model, r, state), at = (X, Y) => { s.x = v.x(X); s.y = v.y(Y); return s; };
    out.push({ type: "path", id: `area:${i}`, d: area((X, Y) => Math.min(...r.sides.map((q) => q.f(at(X, Y)))), (X, Y) => r.conds.every((c) => c.test(at(X, Y))), v) || "M0 0", fill: AREA + 0.06 });
  });

  const ends = [], tops = [], every = [], n = model.curves.length, twins = named.length > 1 && new Set(named.map((c) => c.label)).size === 1;
  model.curves.forEach((c, i) => {
    const shade = c.guide ? "faint" : n > 3 ? 0.5 : SHADES[i] ?? 0.5;
    if (before) out.push({ type: "path", id: `was:${i}`, d: path(runs(model, c, before, v, W)) || "M0 0", width: HAIR, ink: "faint" });
    const all = runs(model, c, state, v, W);
    out.push({ type: "path", id: `c:${i}`, d: path(all) || "M0 0", width: c.guide ? HAIR : LINE, ink: shade, grow: !c.guide, ...(c.guide && { dash: "dash" }), after: turn(i) });
    every.push(...all);
    const last = all.flat().reduce((a, p) => (!a || p[0] > a[0] ? p : a), null);
    if (several && c.label && !c.guide && !twins && last) if (side && (last[0] > W - 3 || !leaves(c))) ends.push({ i, y: Math.min(H - 6, Math.max(8, last[1])), t: c.label }); else tops.push({ i, t: c.label, run: all.find((r) => r.includes(last)) });
  });
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 17);
  for (let i = ends.length - 1, most = H - 4; i >= 0; i--) { ends[i].y = Math.min(ends[i].y, most); most = ends[i].y - 17; }
  for (const e of ends) text(`c:${e.i}:n`, W + 12, e.y, e.t, { anchor: "start", ink: "ink" });

  model.segments.forEach((g, i) => { const s = scope(model, g, state); out.push({ type: "path", id: `s:${i}`, d: `M${g.at.map((p) => `${v.X(p.x(s)).toFixed(2)} ${v.Y(p.y(s)).toFixed(2)}`).join("L")}`, width: LINE, ink: "ink", grow: true }); });
  // Words on the picture, each only where there's room.
  const taken = [], fits = (x, y, w) => { const b = [x - 3, y - 8, x + w + 3, y + 8]; if (b[0] < -2 || b[2] > W + 2 || b[1] < -2 || b[3] > H + 2 || taken.some((t) => b[0] < t[2] && t[0] < b[2] && b[1] < t[3] && t[1] < b[3])) return false; taken.push(b); return true; };
  const by = (id, X, Y, t, more) => { const w = labelWidth(label(t), more?.size ?? SMALL, more?.weight), s = more?.size ?? SMALL; for (const [dx, dy] of [[NEAR, -14], [-w - NEAR, -14], [NEAR, 14], [-w - NEAR, 14], [-w / 2, -18], [-w / 2, 18]]) if (fits(X + dx, Y + dy, w)) return text(id, X + dx, Y + dy, t, { anchor: "start", halo: true, size: s, ...more }); };

  const crossed = (x, y, w) => every.some((r) => r.some((p, i) => { const q = r[i + 1] ?? p, n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5) || 1; for (let k = 0; k <= n; k++) { const X = p[0] + ((q[0] - p[0]) * k) / n, Y = p[1] + ((q[1] - p[1]) * k) / n; if (X > x - 4 && X < x + w + 4 && Y > y - 8 && Y < y + 7) return true; } return false; }));
  for (const e of tops) {
    const w = labelWidth(label(e.t), SMALL), spots = [];
    for (const far of [12, 28, 46, 66, 90, 120]) { const Y = e.run.at(-1)[1] < H / 2 ? far : H - far, p = e.run.reduce((a, q) => (Math.abs(q[1] - Y) <= Math.abs(a[1] - Y) ? q : a)); spots.push([p[0] + NEAR, Y], [p[0] - NEAR - w, Y]); }
    const at = spots.find(([x, y]) => !crossed(x, y, w) && fits(x, y, w)) ?? spots.find(([x, y]) => fits(x, y, w));
    if (at) text(`c:${e.i}:n`, at[0], at[1], e.t, { anchor: "start", ink: "ink" });
  }

  const pts = model.points.map((p) => { const s = scope(model, p, state); return { ...p, X: v.X(p.x(s)), Y: v.Y(p.y(s)), px: p.x(s), py: p.y(s) }; }).filter((p) => p.X >= -4 && p.X <= W + 4 && p.Y >= -4 && p.Y <= H + 4);
  pts.forEach((p, i) => out.push({ type: "dot", id: `p:${i}`, x: p.X, y: p.Y, r: DOT, fill: "ink", after: turn(i) }));
  pts.forEach((p, i) => { if (pts.length <= 8) by(`p:${i}:n`, p.X, p.Y, p.label || point(p.px, p.py), { ink: "ink" }); });
  const fine = (v.x1 - v.x0) / 200, meet = n > 1 && n <= 4 && !model.sliders.some((s) => s.name === "x") ? crossings(model, state, v.x0, v.x1) : [];
  if (meet.length <= 4 && done !== false) meet.forEach((m, i) => out.push({ type: "dot", id: `m:${i}`, x: v.X(m.x), y: v.Y(m.y), r: DOT, fill: "ink" }));

  // The dot on the curve under the pointer, caught by what matters on it.
  if (hand && !held && hand.x >= 0 && hand.x <= W) {
    const x = v.x(hand.x);
    let best = null;
    model.curves.forEach((c, i) => {
      if (c.type !== "y" || c.guide) return;
      const f = of(model, c, state), y = f(x), far = Math.abs(v.Y(y) - hand.y);
      if (Number.isFinite(y) && far < REACH && (!best || far < best.far)) best = { f, x, y, far, i };
    });
    if (best) {
      const near = CATCH / W * (v.x1 - v.x0), found = features(best.f, best.x - near, best.x + near, 24), stops = [...found.zeros, ...found.turns, ...meet.filter((m) => m.of.includes(best.i)).map((m) => m.x), ...(Math.abs(best.x) < near ? [0] : [])].filter((s) => Math.abs(s - best.x) < near);
      if (stops.length) { best.x = stops.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)); best.y = best.f(best.x); }
      const X = v.X(best.x), Y = v.Y(best.y);
      out.push({ type: "dot", id: "at", x: X, y: Y, r: DOT + 0.5, fill: "ink" });
      taken.length = 0;
      by("at:n", X, Y, point(best.x, best.y, Math.min(fine, 0.1)), { size: NAME, weight: 500, ink: "ink" });
    }
  }

  const under = ax + 14 <= H ? ax + 13 : ax - 11;
  let edge = -Infinity;
  for (const [x, t] of xs) { const X = v.X(x), w = widthOf(t, SMALL) / 2; if (!x || X - w < Math.max(0, edge + 10) || X + w > W - (model.axes[0] === "x" ? 0 : 20) || Math.abs(X - ay) < w + 4 || !fits(X - w, under, 2 * w)) continue; edge = X + w; text(`x:${x.toFixed(6)}`, X, under, t); }
  const left = ay < 36;
  for (const y of ty.at) { const Y = v.Y(y), t = say(y, ty.step), w = widthOf(t, SMALL); if (!y || Y < 8 || Y > H - 6 || Math.abs(Y - ax) < 12 || !fits(left ? ay + 6 : ay - 6 - w, Y, w)) continue; text(`y:${y}`, left ? ay + 6 : ay - 6, Y, t, { anchor: left ? "start" : "end" }); }
  if (model.axes[0] !== "x") text("xn", W - 2, ax - 11, model.axes[0], { anchor: "end" });

  const controls = model.sliders.map((s) => ({ name: s.name, label: plain(`$${s.name.length > 1 && !s.name.includes("_") ? `\\${s.name}` : s.name}$`), min: s.min, max: s.max, step: s.step, value: state[s.name] ?? s.value, says: (x) => say(x, s.step) }));
  const pen = done === false && ends.length + n > 0 ? { x: Math.min(W, W - 2), y: ends.at(-1)?.y ?? ax } : done === false ? { x: 0, y: ax } : null;
  return { height: H + 6, wide: W + side, shapes: out, pen, controls, groups: [], says: tells(model) };
}
const tells = (model) => `Graph of ${[...model.curves.filter((c) => !c.guide).map((c) => plain(c.label ?? "a curve")), ...model.points.slice(0, 4).map((p) => plain(p.label ?? "a point"))].join(", ") || "an area"}${model.sliders.length ? `, with sliders for ${model.sliders.map((s) => s.name).join(", ")}` : ""}`;


export default {
  name: "graph",
  about: "a function, a curve or an equation on axes, also to see what changing a letter in it does",
  words: ["function", "curve", "equation", "plot", "parabola", "sine", "wave", "derivative", "integral", "desmos", "trajectory", "slope"],
  lang: "desmos",
  card: `You write what someone would type into the Desmos graphing calculator, for a graph shown inside a chat answer. The app draws it and picks the colours, the view and the sizes itself. Write only the lines, no explanation.
- One expression on each line: a function of x, an equation, a point or an inequality.
- Plain maths: ^ for powers, and sqrt(), sin(), cos(), tan(), ln(), log(), abs(), exp(), pi, e.
- A letter with a value on a line of its own becomes a slider. Use one when the question is what a letter does, and none otherwise.
- To compare curves, write each on its own line with its numbers filled in.
- Add only what has to be seen. No more than four curves.`,
  opening: "",
  temperature: 0.2,
  note: (text) => `// ${text}`,
  read, shapes,
  moves: "space",
  follows: true,
};
