// Where to look first, worked out from the functions and the values they were written with (never from
// where a slider has been dragged to, so that sliding shows what changes and the axes stay put).

import { features, root } from "./curves.mjs";

const TIME = new Set(["t"]);
const clean = (all) => all.filter(Number.isFinite);
const span = (all) => (all.length ? [Math.min(...all), Math.max(...all)] : null);

/** The scope a curve is worked out in. */
export const scope = (model, item, set = {}) => ({ ...Object.fromEntries(model.sliders.map((s) => [s.name, set[s.name] ?? s.value])), ...item?.env });
const holds = (item, s) => item.conds.every((c) => c.test(s));
/** A curve of x (or of whatever runs along it) as a plain function, NaN where it isn't drawn. */
export function of(model, curve, set) {
  const s = scope(model, curve, set), { along } = curve;
  return (p) => {
    s[along] = p;
    if (along !== "x" && curve.type === "y") s.x = p;
    const v = curve.f(s);
    if (!curve.conds.length) return v;
    s.y = v;
    return holds(curve, s) ? v : NaN;
  };
}
/** An implicit curve's two sides apart, at (x, y). */
export function field(model, curve, set) {
  const s = scope(model, curve, set);
  return (x, y) => {
    s.x = x; s.y = y;
    return !curve.conds.length || holds(curve, s) ? curve.f(s) : NaN;
  };
}
/** How far the letter of a parametric or polar curve runs. */
export function reach(model, curve) {
  const given = curve.conds.filter((c) => [...c.vars].every((v) => v === curve.along || !["x", "y"].includes(v)) && c.vars.has(curve.along));
  if (curve.range) return curve.range;
  const s = scope(model, curve);
  if (given.length) {
    const inside = [];
    for (let i = -2000; i <= 2000; i++) { s[curve.along] = i * 0.025; if (given.every((c) => c.test(s))) inside.push(i * 0.025); }
    const out = span(inside);
    if (out) return out.map((v) => { const near = Math.round(v / (Math.PI / 12)) * (Math.PI / 12); return Math.abs(near - v) < 0.026 ? near : v; });
  }
  const at = (p) => { s[curve.along] = p; return curve.type === "polar" ? [curve.f(s), 0] : [curve.fx(s), curve.fy(s)]; };
  // Once round, if it comes back to where it began; a spiral gets three turns.
  const around = (turns) => [0.1, 0.9, 2.3, 4.1].every((p) => { const a = at(p), b = at(p + turns * 2 * Math.PI); return Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6; });
  for (let n = 1; n <= 6; n++) if (around(n)) return [0, n * 2 * Math.PI];
  if (curve.type === "polar") return [0, 6 * Math.PI];
  return [0, 1, 2].some((p) => !at(-p - 1).every(Number.isFinite)) ? [0, 10] : [-10, 10];
}

/** The (x, y) of a parametric or polar curve at p. */
export function walker(model, curve, set) {
  const s = scope(model, curve, set), polar = curve.type === "polar";
  return (p) => {
    s[curve.along] = p;
    const x = polar ? curve.f(s) * Math.cos(p) : curve.fx(s), y = polar ? curve.f(s) * Math.sin(p) : curve.fy(s);
    if (curve.conds.length) { s.x = x; s.y = y; if (!holds(curve, s)) return null; }
    return Number.isFinite(x + y) ? [x, y] : null;
  };
}

/** The shortest stretch after which all the curves repeat. */
function period(fns) {
  const all = [];
  for (let n = 1; n <= 24; n++) all.push((2 * Math.PI) / n, 1 / n);
  for (let n = 2; n <= 8; n++) all.push(2 * Math.PI * n, n);
  const probe = [0.1, 0.37, 1.03, 2.71, -1.9];
  return all.sort((a, b) => a - b).find((p) => fns.every((f) => probe.every((x) => { const a = f(x), b = f(x + p); return (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) < 1e-6 * (1 + Math.abs(a)); }))) ?? null;
}

/** How long until f has all but arrived where it's going. */
function settles(f) {
  const start = f(0.001), end = f(5000);
  if (!Number.isFinite(start) || !Number.isFinite(end) || Math.abs(start - end) < 1e-9) return null;
  for (let t = 0.1; t < 2000; t *= 1.12) if ([1, 1.3, 1.7].every((k) => Math.abs(f(t * k) - end) < 0.05 * Math.abs(start - end))) return t;
  return null;
}

/** An area's sides as straight lines a·x + b·y + c, if they are. */
export function straight(model, region) {
  const s = scope(model, region);
  return region.sides.map(({ f }) => {
    const at = (x, y) => { s.x = x; s.y = y; return f(s); };
    const c = at(0, 0), a = at(1, 0) - c, b = at(0, 1) - c;
    return Math.abs(at(3, 7) - (3 * a + 7 * b + c)) < 1e-6 && (a || b) ? [a, b, c] : null;
  });
}

/** What the shapes on the plane (all but functions of x) take up: points that ought to be in view. */
function spread(model) {
  const pts = [];
  for (const p of model.points) { const s = scope(model, p); pts.push([p.x(s), p.y(s)]); }
  for (const g of model.segments) for (const p of g.at) { const s = scope(model, g); pts.push([p.x(s), p.y(s)]); }
  for (const c of model.curves) {
    if (c.type === "param" || c.type === "polar") {
      const at = walker(model, c), [a, b] = reach(model, c);
      for (let i = 0; i <= 600; i++) { const p = at(a + ((b - a) * i) / 600); if (p) pts.push(p); }
    } else if (c.type === "x") {
      const f = of(model, c);
      for (let i = -20; i <= 20; i++) if (c.flat) pts.push([f(i / 2), 0]); else if (Math.abs(f(i / 4)) < 30) pts.push([f(i / 4), i / 4]);
    } else if (c.type === "implicit") pts.push(...extent(field(model, c)));
  }
  const lines = model.regions.flatMap((r) => straight(model, r));
  if (lines.length && lines.every(Boolean)) {
    // Where the straight edges meet, and where they meet the axes.
    const all = [...lines, [1, 0, 0], [0, 1, 0]];
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < all.length; j++) {
      const [a, b, c] = all[i], [d, e, f] = all[j], det = a * e - b * d;
      if (Math.abs(det) > 1e-9) pts.push([(b * f - c * e) / det, (c * d - a * f) / det]);
    }
  } else for (const r of model.regions) for (const { f } of r.sides) { const s = scope(model, r); pts.push(...extent((x, y) => { s.x = x; s.y = y; return f(s); })); }
  return pts.filter(([x, y]) => Number.isFinite(x + y) && Math.abs(x) < 1e6 && Math.abs(y) < 1e6);
}
/** Where f = 0 lives: its box if it closes, otherwise the part near the middle. */
function extent(f) {
  for (const far of [12, 60]) {
    const n = 160, pts = [], step = (2 * far) / n;
    let open = false, last = [];
    for (let j = 0; j <= n; j++) {
      const row = [];
      for (let i = 0; i <= n; i++) {
        const x = -far + i * step, y = -far + j * step + step / 7;
        row.push(f(x, y));
        if ((i && row[i] > 0 !== row[i - 1] > 0) || (j && row[i] > 0 !== last[i] > 0)) { pts.push([x, y]); if (!i || !j || i === n || j === n) open = true; }
      }
      last = row;
    }
    if (!pts.length) continue;
    if (!open) return [...span(pts.map((p) => p[0])).flatMap((x) => span(pts.map((p) => p[1])).map((y) => [x, y]))];
    if (far === 60) continue;
    // It goes on for ever: show its nearest part, with room around.
    const near = Math.min(...pts.map(([x, y]) => Math.hypot(x, y))), out = Math.min(10, Math.max(5, near * 2.4));
    return [[-out, 0], [out, 0], [0, -out * 0.62], [0, out * 0.62]];
  }
  return [[-10, 0], [10, 0]];
}

/** -> { x0, x1, y0, y1 } for a picture w by h. */
export function home(model, w, h) {
  const along = model.axes[0];
  const xy = model.curves.filter((c) => c.type === "y" && !c.flat);
  const fns = xy.map((c) => of(model, c));
  const flat = spread(model);
  const P = model.trig && fns.length ? period(fns) : null;
  const xs = [], ys = [], keys = [];
  let poles = false, domain = null, bells = null, shoots = false;

  // What is worth seeing, along x.
  fns.forEach((f, i) => {
    const found = features(f, -30.0137, 30, 3000);
    poles ||= found.poles.length > 0;
    keys.push(...found.zeros.map((x) => [x, 0]), ...found.turns.map((x) => [x, f(x)]), ...found.edges.map((x) => [x, f(x)]), [0, f(0)]);
    xs.push(...found.zeros, ...found.turns, ...found.edges, ...found.poles);
    for (let j = i + 1; j < fns.length; j++) {
      const cross = features((x) => f(x) - fns[j](x), -30.0137, 30, 3000).zeros.slice(0, 12);
      xs.push(...cross);
      keys.push(...cross.map((x) => [x, f(x)]));
    }
    // A bell, or anything else that dies away on both sides: only where there is something of it.
    const most = Math.max(...Array.from({ length: 601 }, (_, k) => Math.abs(f(-30 + k / 10)) || 0));
    if (most && Number.isFinite(most) && Math.abs(f(-30)) < most * 0.005 && Math.abs(f(30)) < most * 0.005) {
      const there = Array.from({ length: 601 }, (_, k) => -30 + k / 10).filter((x) => Math.abs(f(x)) > most * 0.01);
      if (there.length > 2) { bells = [Math.min(bells?.[0] ?? there[0], there[0]), Math.max(bells?.[1] ?? there.at(-1), there.at(-1))]; }
    }
    if (found.edges.length && !Number.isFinite(f(-29)) && Number.isFinite(f(29))) domain = Math.min(domain ?? Infinity, ...found.edges);
  });
  for (const c of model.curves) if (c.type === "x" && c.flat) keys.push([of(model, c)(0), 0]);
  xs.push(...flat.map((p) => p[0]), ...model.curves.filter((c) => c.type === "x" && c.flat).map((c) => of(model, c)(0)));

  let range;
  const time = TIME.has(along) || model.xr?.[0] === 0;
  if (model.xr?.[0] !== null && model.xr?.[1] !== null && model.xr) range = [...model.xr];
  else if (P) range = time ? [-P * 0.06, P * 2.06] : [-P * 1.04, P * 1.04];
  else {
    const once = [...new Set(clean(xs).map((x) => +x.toPrecision(9)))];
    let near = once.filter((x) => Math.abs(x) <= 25);
    if (!near.length) near = once;
    near = near.sort((a, b) => Math.abs(a) - Math.abs(b)).slice(0, 16);
    if (time) near = near.filter((x) => x >= 0);
    let [lo, hi] = span(near) ?? [0, 0];
    if (lo > 0 && lo < (hi - lo) * 1.5) lo = 0;
    if (hi < 0 && -hi < (hi - lo) * 1.5) hi = 0;
    const tight = !flat.length && near.length > 8 && hi - lo < 1;
    const least = tight ? 0 : flat.length && !fns.length ? 2 : Math.max(Math.abs(lo), Math.abs(hi)) < 1.5 && near.some((x) => x) && flat.length ? 3 : 8;
    const width = Math.max(least, (hi - lo) * 1.45), mid = (lo + hi) / 2;
    range = [mid - width / 2, mid + width / 2];
    if (bells && fns.length === model.curves.length) range = [bells[0] - (bells[1] - bells[0]) * 0.08, bells[1] + (bells[1] - bells[0]) * 0.08];
    if (domain !== null && Number.isFinite(domain) && range[0] < domain - width * 0.12) range = [domain - width * 0.08, domain + width * 0.92];
    if (time && fns.length) {
      const done = Math.max(0, ...fns.map((f) => settles(f) ?? 0), ...near.map((x) => x * 1.25));
      const to = done || 10;
      range = [-to * 0.04, to * 1.04];
    }
  }
  if (model.xr) range = [model.xr[0] ?? Math.min(range[0], model.xr[0] ?? range[0]), model.xr[1] ?? range[1]];
  if (model.xr?.[0] !== null && model.xr?.[0] !== undefined && model.xr[1] === null) range = [model.xr[0] - (range[1] - model.xr[0]) * 0.04, Math.max(range[1], model.xr[0] + 8)];
  let [x0, x1] = range;
  if (!(x1 > x0)) [x0, x1] = [x0 - 5, x0 + 5];

  const shapes = model.segments.length || model.curves.some((c) => c.type === "param" || c.type === "polar" || (c.type === "implicit" && !c.flat)) || (!fns.length && flat.length);
  const own = along === "x" && model.axes[1] === "y";

  // And along y.
  const samples = [];
  for (const f of fns) for (let i = 0; i <= 300; i++) samples.push(f(x0 + ((x1 - x0) * i) / 300));
  const sorted = clean(samples).sort((a, b) => a - b);
  ys.push(...flat.map((p) => p[1]), ...model.curves.filter((c) => c.type === "y" && c.flat).map((c) => of(model, c)(0)));
  if (sorted.length) {
    const at = (q) => sorted[Math.round(q * (sorted.length - 1))];
    // Something that shoots up (e to the x) would press everything else flat: it leaves at the top instead.
    shoots = !bells && !model.yr && fns.length > 1 && sorted.at(-1) - sorted[0] > 12 * (x1 - x0) && at(0.4) - at(0.1) < 1.5 * (x1 - x0);
    const whole = [sorted[0], sorted.at(-1)], most = [at(0.06), at(0.94)];
    ys.push(...(whole[1] - whole[0] <= (most[1] - most[0]) * 2.6 && !poles ? whole : most));
    ys.push(...keys.filter(([x, y]) => x >= x0 && x <= x1 && Number.isFinite(y) && (poles ? Math.abs(y) < (x1 - x0) * 0.5 : true)).map((p) => p[1]));
  }
  let [y0, y1] = span(clean(ys)) ?? [0, 0];
  if (y0 > 0 && y0 < (y1 - y0) * 1.2) y0 = 0;
  if (y1 < 0 && -y1 < (y1 - y0) * 1.2) y1 = 0;
  if (!(y1 - y0 > 1e-9 * (1 + Math.abs(y1)))) { const half = Math.abs(y0) > 1 ? Math.abs(y0) : ((x1 - x0) * h) / w / 2; y0 -= half; y1 += half; }
  // Where a curve runs off to infinity there is no top to find: the same scale as across, if it's near.
  if (poles && !model.yr) {
    const half = ((x1 - x0) * h) / w / 2;
    if (y1 - y0 < half * 6) { const mid = y0 >= 0 ? half * 0.8 : y1 <= 0 ? -half * 0.8 : 0; [y0, y1] = [mid - half, mid + half]; }
  }
  if (shoots) { const tall = ((x1 - x0) * h) / w; [y0, y1] = [-tall * 0.4, tall * 0.6]; }
  // What matters is low down and the ends run far up: they leave at the top, and the sides come in after them.
  else if (!poles && !bells && !model.yr && !model.xr && !P && !time && own && fns.length && !shapes) {
    const [low, high] = span([0, ...keys.filter(([x, y]) => x >= x0 && x <= x1 && Number.isFinite(y)).map((k) => k[1])]), tall = ((x1 - x0) * h) / w, room = Math.max((high - low) * 1.2, tall * 0.55);
    if (y1 - y0 > 2.2 * (high - low + room)) {
      y0 = Math.max(y0, low - room); y1 = Math.min(y1, high + room);
      const seen = Array.from({ length: 401 }, (_, i) => x0 + ((x1 - x0) * i) / 400).filter((x) => fns.some((f) => f(x) >= y0 && f(x) <= y1));
      if (seen.length) { const more = (seen.at(-1) - seen[0]) * 0.05; [x0, x1] = [Math.max(x0, seen[0] - more), Math.min(x1, seen.at(-1) + more)]; }
    }
  }
  const pad = (y1 - y0) * 0.09;
  [y0, y1] = model.yr ?? [y0 - pad, y1 + pad];

  // A circle is round: shapes on the plane get the same scale both ways, and so does anything near it.
  const ratio = ((y1 - y0) / h) / ((x1 - x0) / w);
  if (!model.yr && own && (shapes || (ratio > 0.7 && ratio < 1.45 && !P))) {
    if (ratio < 1) { const more = (((x1 - x0) / w) * h - (y1 - y0)) / 2; y0 -= more; y1 += more; } else { const more = (((y1 - y0) / h) * w - (x1 - x0)) / 2; x0 -= more; x1 += more; }
  }
  return { x0, x1, y0, y1, period: P };
}

/** Where the curves cross each other between a and b. -> [{ x, y, of: [i, j] }] */
export function crossings(model, set, a, b) {
  const out = [];
  const curves = model.curves.map((c, i) => ({ c, i })).filter(({ c }) => !c.guide);
  for (const { c, i } of curves) {
    if (c.type !== "y") continue;
    const f = of(model, c, set);
    for (const { c: other, i: j } of curves) {
      if (i === j || (other.type === "y" && j < i) || (other.type !== "y" && other.type !== "implicit")) continue;
      let g;
      if (other.type === "y") { const h = of(model, other, set); g = (x) => f(x) - h(x); } else { const F = field(model, other, set); g = (x) => F(x, f(x)); }
      let p = a, was = g(a);
      for (let k = 1; k <= 400; k++) {
        const q = a + ((b - a) * k) / 400, is = g(q);
        if (Number.isFinite(was) && Number.isFinite(is) && (is === 0 || (was !== 0 && was > 0 !== is > 0))) {
          const x = is === 0 ? q : root(g, p, q);
          if (x !== null) out.push({ x, y: f(x), of: [i, j] });
        }
        p = q; was = is;
      }
      if (out.length > 40) return out;
    }
  }
  return out;
}
