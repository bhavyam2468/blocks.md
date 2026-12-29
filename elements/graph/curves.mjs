// Lines on the plane, worked out in the picture's own px: sampled finely where they bend, broken where
// they jump, marched over a grid when y can't be had on its own.

/** Which part of the plane is shown: [x0, x1] by [y0, y1] on w by h px. */
export function frame({ x0, x1, y0, y1 }, w, h) {
  const kx = w / (x1 - x0), ky = h / (y1 - y0);
  return { x0, x1, y0, y1, w, h, X: (x) => (x - x0) * kx, Y: (y) => (y1 - y) * ky, x: (X) => x0 + X / kx, y: (Y) => y1 - Y / ky };
}

/** How far a chord may stray from its curve, px; a step longer than this that halving doesn't shorten is a jump. */
const FLAT = 0.06, JUMP = 4, DEPTH = 10, BUDGET = 9000;

/** at(p) -> [X, Y] or null, for p from a to b in `steps` to begin with. -> runs of points */
export function trace(at, a, b, steps, { w, h }) {
  const runs = [];
  let run = null, left = BUDGET;
  const push = (A, B) => {
    if (!run) runs.push((run = [A]));
    run.push(B);
  };
  const off = (A, B, M) => (A[0] < 0 && B[0] < 0 && M[0] < 0) || (A[0] > w && B[0] > w && M[0] > w) || (A[1] < 0 && B[1] < 0 && M[1] < 0) || (A[1] > h && B[1] > h && M[1] > h);
  function half(p, A, q, B, depth) {
    if (!A && !B && depth > 2) return void (run = null);
    const m = (p + q) / 2, M = at(m);
    left--;
    if (A && B && M) {
      if (off(A, B, M)) { run = null; return; }
      if (depth > 0 && Math.abs(M[0] - (A[0] + B[0]) / 2) < FLAT && Math.abs(M[1] - (A[1] + B[1]) / 2) < FLAT) { push(A, M); return void push(M, B); }
    }
    if (depth < DEPTH && left > 0) { half(p, A, m, M, depth + 1); return void half(m, M, q, B, depth + 1); }
    if (A && B && Math.hypot(B[0] - A[0], B[1] - A[1]) < JUMP) push(A, B); else run = null;
  }
  let p = a, A = at(a);
  for (let i = 1; i <= steps; i++) {
    const q = a + ((b - a) * i) / steps, B = at(q);
    half(p, A, q, B, 0);
    p = q; A = B;
  }
  return runs;
}

/** The runs cut to the picture. */
export function clip(runs, { w, h }) {
  const out = [];
  for (const run of runs) {
    let kept = null;
    for (let i = 1; i < run.length; i++) {
      const [ax, ay] = run[i - 1], [bx, by] = run[i], dx = bx - ax, dy = by - ay;
      let from = 0, to = 1, gone = false;
      for (const [p, q] of [[-dx, ax], [dx, w - ax], [-dy, ay], [dy, h - ay]]) {
        if (!p) { gone ||= q < 0; continue; }
        const t = q / p;
        if (p < 0) from = Math.max(from, t); else to = Math.min(to, t);
      }
      if (gone || from > to) { kept = null; continue; }
      if (!kept || from > 0) out.push((kept = [[ax + dx * from, ay + dy * from]]));
      kept.push([ax + dx * to, ay + dy * to]);
      if (to < 1) kept = null;
    }
  }
  return out;
}

const two = (n) => Math.round(n * 100) / 100;
/** A path's text, leaving out points that sit on the line between their neighbours. */
export function path(runs, closed = false) {
  let d = "";
  for (const run of runs) {
    let [lx, ly] = run[0];
    d += `M${two(lx)} ${two(ly)}`;
    for (let i = 1; i < run.length; i++) {
      const [x, y] = run[i], next = run[i + 1];
      if (next) {
        const dx = next[0] - lx, dy = next[1] - ly, l = Math.hypot(dx, dy), t = (x - lx) * dx + (y - ly) * dy;
        if (l && t >= 0 && t <= l * l && Math.abs((x - lx) * dy - (y - ly) * dx) / l < 0.05 && Math.hypot(x - lx, y - ly) < 9) continue;
      }
      d += `L${two(x)} ${two(y)}`;
      lx = x; ly = y;
    }
    if (closed) d += "Z";
  }
  return d;
}

/** Grid lines across `size` px, about `cell` apart, with the ones asked for among them. */
function lines(size, cell, more = []) {
  const n = Math.ceil(size / cell), at = Array.from({ length: n + 1 }, (_, i) => (size * i) / n);
  return more.length ? [...at, ...more.filter((v) => v > 0 && v < size)].sort((a, b) => a - b) : at;
}

/** Where f(X, Y) is nought, on a grid in px. -> runs */
export function contour(f, { w, h }, cell = 4) {
  const xs = lines(w, cell), ys = lines(h, cell), nx = xs.length, ny = ys.length;
  const v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(xs[i], ys[j]) || (f(xs[i], ys[j]) === 0 ? 1e-12 : NaN);
  const points = new Map(); // grid edge -> where it's crossed
  const cross = (key, ax, ay, a, bx, by, b) => {
    if (points.has(key)) return points.get(key) && key;
    const t = a / (a - b), x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
    // Across a pole the sign changes too, and there is no line there.
    const real = Math.abs(f(x, y)) <= Math.max(Math.abs(a), Math.abs(b));
    points.set(key, real ? [x, y] : null);
    return real && key;
  };
  const links = new Map(), link = (a, b) => { (links.get(a) ?? links.set(a, []).get(a)).push(b); (links.get(b) ?? links.set(b, []).get(b)).push(a); };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const at = j * nx + i, a = v[at], b = v[at + 1], c = v[at + nx + 1], d = v[at + nx];
    if (Number.isNaN(a + b + c + d) || (a > 0 && b > 0 && c > 0 && d > 0) || (a < 0 && b < 0 && c < 0 && d < 0)) continue;
    const hit = [];
    if (a > 0 !== b > 0) hit.push(cross(at * 2, xs[i], ys[j], a, xs[i + 1], ys[j], b));
    if (b > 0 !== c > 0) hit.push(cross((at + 1) * 2 + 1, xs[i + 1], ys[j], b, xs[i + 1], ys[j + 1], c));
    if (c > 0 !== d > 0) hit.push(cross((at + nx) * 2, xs[i], ys[j + 1], d, xs[i + 1], ys[j + 1], c));
    if (d > 0 !== a > 0) hit.push(cross(at * 2 + 1, xs[i], ys[j], a, xs[i], ys[j + 1], d));
    const ok = hit.filter((k) => k !== false && k !== null);
    if (ok.length >= 2) link(ok[0], ok[1]);
    if (ok.length === 4) link(ok[2], ok[3]);
  }
  const runs = [], seen = new Set();
  const follow = (start) => {
    const run = [points.get(start)];
    seen.add(start);
    for (let at = start; ;) {
      const next = links.get(at).find((k) => !seen.has(k));
      if (next === undefined) { if (run.length > 2 && links.get(at).includes(start)) run.push(points.get(start)); break; }
      seen.add(next);
      run.push(points.get(next));
      at = next;
    }
    runs.push(run);
  };
  for (const [key, to] of links) if (to.length === 1 && !seen.has(key)) follow(key);
  for (const key of links.keys()) if (!seen.has(key)) follow(key);
  return runs;
}

/** The area where inside(X, Y) >= 0, as a path. `edges`: X positions where it stops dead. */
export function area(inside, keep, { w, h }, edges = [], cell = 4) {
  const xs = lines(w, cell, edges), ys = lines(h, cell);
  const v = ys.map((y) => xs.map((x) => inside(x, y)));
  let d = "";
  for (let j = 0; j < ys.length - 1; j++) {
    let from = null;
    const whole = (to) => { if (from !== null) d += `M${two(xs[from])} ${two(ys[j])}L${two(xs[to])} ${two(ys[j])}L${two(xs[to])} ${two(ys[j + 1])}L${two(xs[from])} ${two(ys[j + 1])}Z`; from = null; };
    for (let i = 0; i < xs.length - 1; i++) {
      const corners = [[xs[i], ys[j], v[j][i]], [xs[i + 1], ys[j], v[j][i + 1]], [xs[i + 1], ys[j + 1], v[j + 1][i + 1]], [xs[i], ys[j + 1], v[j + 1][i]]];
      const allowed = keep((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2);
      if (allowed && corners.every((c) => c[2] >= 0)) { from ??= i; continue; }
      whole(i);
      if (!allowed || corners.every((c) => !(c[2] >= 0))) continue;
      const shape = [];
      corners.forEach(([x, y, a], k) => {
        const [bx, by, b] = corners[(k + 1) % 4];
        if (a >= 0) shape.push([x, y]);
        if (a >= 0 !== b >= 0) { const t = Number.isFinite(a) && Number.isFinite(b) ? a / (a - b) : 0.5; shape.push([x + (bx - x) * t, y + (by - y) * t]); }
      });
      d += `M${shape.map(([x, y]) => `${two(x)} ${two(y)}`).join("L")}Z`;
    }
    whole(xs.length - 1);
  }
  return d;
}

/** Where f changes sign between a and b, by halving; null if it jumps there instead. */
export function root(f, a, b) {
  let fa = f(a);
  const size = Math.max(Math.abs(fa), Math.abs(f(b)));
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2, fm = f(m);
    if (!Number.isFinite(fm)) return null;
    if (fm === 0) return m;
    if (fa > 0 === fm > 0) { a = m; fa = fm; } else b = m;
  }
  return Math.abs(f((a + b) / 2)) <= size * 1e-3 + 1e-9 ? (a + b) / 2 : null;
}

/** What matters about f between a and b: where it is nought, turns, begins or ends, or jumps. */
export function features(f, a, b, n) {
  const out = { zeros: [], turns: [], edges: [], poles: [] };
  const step = (b - a) / n;
  let x0 = a, y0 = f(a), x1 = null, y1 = NaN;
  const narrow = (p, q, good) => { for (let i = 0; i < 30; i++) { const m = (p + q) / 2; if (good(m)) p = m; else q = m; } return p; };
  for (let i = 1; i <= n; i++) {
    const x = a + step * i, y = f(x), was = Number.isFinite(y0), is = Number.isFinite(y);
    if (was !== is) out.edges.push(was ? narrow(x0, x, (m) => Number.isFinite(f(m))) : narrow(x, x0, (m) => Number.isFinite(f(m))));
    if (y === 0) out.zeros.push(x);
    else if (was && is && y0 !== 0 && y0 > 0 !== y > 0) {
      const r = root(f, x0, x);
      if (r === null) out.poles.push((x0 + x) / 2); else out.zeros.push(r);
    }
    if (Number.isFinite(y1) && was && is) {
      const d0 = y0 - y1, d1 = y - y0;
      if ((d0 > 0 && d1 < 0) || (d0 < 0 && d1 > 0)) {
        const sign = d0 > 0 ? 1 : -1;
        let p = x1, q = x;
        for (let k = 0; k < 40; k++) { const u = p + (q - p) / 3, v = q - (q - p) / 3; if (sign * f(u) < sign * f(v)) p = u; else q = v; }
        const at = (p + q) / 2, val = f(at);
        // A peak that runs off the scale is a pole.
        if (Number.isFinite(val) && Math.abs(val - y0) <= 4 * (Math.abs(d0) + Math.abs(d1)) + 1e-9) {
          out.turns.push(at);
          if (Math.abs(val) < 1e-7 && !out.zeros.some((z) => Math.abs(z - at) < step)) out.zeros.push(at);
        } else out.poles.push(at);
      }
    }
    x1 = x0; y1 = y0; x0 = x; y0 = y;
  }
  return out;
}
