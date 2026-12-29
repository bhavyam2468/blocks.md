// As much of numpy as charts use: arrays that calculate element by element, and the functions that make and
// sum them up. An array is an Arr around plain nested lists. Random numbers come from one fixed seed, so
// the same code always gives the same picture.

import { Wrong, arith, list, order, show, sliced } from "./python.mjs";

const wrong = (say) => { throw new Wrong(say); };
const LONGEST = 200_000;

export class Arr {
  constructor(v) { this.v = v; }
  get size() { return this.flat().length; }
  flat() { return Array.isArray(this.v[0]) ? this.v.flat(Infinity) : this.v; }
  list() { return this.v.map((x) => (Array.isArray(x) ? new Arr(x) : x)); }
  text() { return `[${this.v.map((x) => show(x)).join(" ")}]`; }
  map(f) { return new Arr(deep(this.v, f)); }
  op(op, other, turned) {
    const b = other instanceof Arr ? other.v : Array.isArray(other) ? plain(other) : other;
    const f = SIGN[op] ?? ((x, y) => arith(op, x, y));
    return new Arr(both(this.v, b, turned ? (x, y) => f(y, x) : f));
  }
  item(key) {
    if (key instanceof Arr || (Array.isArray(key) && !key.tuple)) {
      const k = key instanceof Arr ? key.v : key;
      return new Arr(typeof k[0] === "boolean" ? this.v.filter((_, i) => k[i]) : k.map((i) => this.v[i < 0 ? this.v.length + i : i]));
    }
    if (Array.isArray(key)) { const [a, b] = key, rows = this.item(a); return a?.slice ? new Arr(rows.v.map((r) => out(new Arr(r).item(b)))) : rows.item(b); }
    if (key?.slice) return new Arr(sliced(this.v, key));
    const i = key < 0 ? this.v.length + key : key;
    if (!(i in this.v)) wrong(`That array has ${this.v.length} things, there is no number ${key}.`);
    return Array.isArray(this.v[i]) ? new Arr(this.v[i]) : this.v[i];
  }
  put(key, v) { if (typeof key === "number") this.v[key < 0 ? this.v.length + key : key] = v; else if (key instanceof Arr) key.v.forEach((on, i) => { if (on) this.v[i] = v instanceof Arr ? v.v[i] : v; }); else if (key?.slice) sliced(this.v.map((_, i) => i), key).forEach((i, n) => { this.v[i] = v instanceof Arr ? v.v[n] : v; }); }
  keys() { return Object.keys(METHODS); }
  get(n) {
    if (n === "shape") return Object.assign(Array.isArray(this.v[0]) ? [this.v.length, this.v[0].length] : [this.v.length], { tuple: true });
    if (n === "size") return this.size;
    if (n === "ndim") return Array.isArray(this.v[0]) ? 2 : 1;
    if (n === "T") return Array.isArray(this.v[0]) ? new Arr(this.v[0].map((_, i) => this.v.map((r) => r[i]))) : this;
    const f = METHODS[n];
    return f && ((args, kw) => f([this, ...args], kw));
  }
}
const out = (x) => (x instanceof Arr ? x.v : x);
const deep = (v, f) => (Array.isArray(v) ? v.map((x) => deep(x, f)) : f(v));
export const plain = (v) => (v instanceof Arr ? v.v : Array.isArray(v) || v instanceof Set || v instanceof Map ? list(v).map(plain) : v);
const SIGN = { "<": (a, b) => a < b, ">": (a, b) => a > b, "<=": (a, b) => a <= b, ">=": (a, b) => a >= b, "==": (a, b) => a === b, "!=": (a, b) => a !== b, "/": (a, b) => a / b };
function both(a, b, f) {
  const A = Array.isArray(a), B = Array.isArray(b);
  if (!A && !B) return f(a, b);
  if (A && B) {
    if (a.length === b.length) return a.map((x, i) => both(x, b[i], f));
    if (Array.isArray(a[0]) && !Array.isArray(b[0])) return a.map((x) => both(x, b, f));
    if (Array.isArray(b[0]) && !Array.isArray(a[0])) return b.map((x) => both(a, x, f));
    if (a.length === 1) return b.map((x) => both(a[0], x, f));
    if (b.length === 1) return a.map((x) => both(x, b[0], f));
    return wrong(`One has ${a.length} values and the other ${b.length}. They need the same number.`);
  }
  return A ? a.map((x) => both(x, b, f)) : b.map((x) => both(a, x, f));
}
const arr = (v) => (v instanceof Arr ? v : new Arr(plain(Array.isArray(v) || v instanceof Set ? v : [v])));
const nums = (v) => arr(v).flat();

/** Works on a number or on every number in an array. */
const each = (f) => ([a]) => (typeof a === "number" ? f(a) : arr(a).map(f));
/** Down to one number, or along an axis. */
const down = (f) => ([a, axis], kw = {}) => {
  const x = arr(a), ax = axis ?? kw.axis;
  if (ax === undefined || ax === null || !Array.isArray(x.v[0])) return x.size ? f(x.flat(), kw) : wrong("There is nothing in that array.");
  return new Arr((ax === 0 ? x.v[0].map((_, i) => x.v.map((r) => r[i])) : x.v).map((r) => f(r, kw)));
};
const sum = (l) => l.reduce((a, b) => a + +b, 0), mean = (l) => sum(l) / l.length;
const spread = (l, kw) => sum(l.map((x) => (x - mean(l)) ** 2)) / (l.length - (kw?.ddof ?? 0));
const part = (l, q) => { const s = [...l].sort((a, b) => a - b), i = (s.length - 1) * q, k = Math.floor(i); return s[k] + ((s[k + 1] ?? s[k]) - s[k]) * (i - k); };
const running = (f) => ([a]) => { let n; return new Arr(nums(a).map((x, i) => (n = i ? f(n, x) : x))); };
const pair = (f) => ([a, b]) => (typeof a === "number" && typeof b === "number" ? f(a, b) : new Arr(both(out(arr(a)).length === 1 && typeof a === "number" ? a : plain(a), plain(b), f)));

const METHODS = {
  mean: down(mean), sum: down(sum), min: down((l) => Math.min(...l)), max: down((l) => Math.max(...l)), std: down((l, kw) => Math.sqrt(spread(l, kw))), var: down(spread), median: down((l) => part(l, 0.5)), prod: down((l) => l.reduce((a, b) => a * b, 1)),
  argmax: down((l) => l.indexOf(Math.max(...l))), argmin: down((l) => l.indexOf(Math.min(...l))), cumsum: running((a, b) => a + b), cumprod: running((a, b) => a * b),
  tolist: ([a]) => a.v, copy: ([a]) => new Arr(structuredClone(a.v)), flatten: ([a]) => new Arr([...a.flat()]), ravel: ([a]) => new Arr([...a.flat()]), astype: ([a, t]) => (t?.({ 0: "" }, {}) === "" ? a.map(show) : a), round: ([a, n = 0]) => a.map((x) => +x.toFixed(n)), sort: ([a]) => { a.v.sort(order); return null; },
  reshape: ([a, ...n]) => { const [r, c] = n.length === 1 && typeof n[0] !== "number" ? list(n[0]) : n, l = a.flat(), w = c === -1 ? l.length / r : c ?? l.length; return new Arr(Array.from({ length: Math.ceil(l.length / w) }, (_, i) => l.slice(i * w, i * w + w))); },
  any: ([a]) => a.flat().some(Boolean), all: ([a]) => a.flat().every(Boolean), dot: pair((a, b) => a * b), transpose: ([a]) => a.get("T"), clip: ([a, lo, hi]) => a.map((x) => Math.min(hi ?? Infinity, Math.max(lo ?? -Infinity, x))),
};

/** Always the same numbers, in the same order (mulberry32). */
function dice(seed = 7) {
  let s = seed >>> 0;
  const u = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  const many = (size, one) => { if (size === undefined || size === null) return one(); const d = typeof size === "number" ? [size] : list(size); if (d.reduce((a, b) => a * b, 1) > LONGEST) wrong("That is too many numbers."); const make = (i) => Array.from({ length: d[i] }, () => (i + 1 < d.length ? make(i + 1) : one())); return new Arr(make(0)); };
  const bell = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  const D = {
    seed: ([n = 7]) => { s = n >>> 0; return null; }, random: ([n], kw) => many(n ?? kw.size, u), rand: (d) => many(d.length ? d : null, u), randn: (d) => many(d.length ? d : null, bell),
    normal: ([m = 0, w = 1, n], kw) => many(n ?? kw.size, () => (kw.loc ?? m) + (kw.scale ?? w) * bell()), uniform: ([a = 0, b = 1, n], kw) => many(n ?? kw.size, () => (kw.low ?? a) + ((kw.high ?? b) - (kw.low ?? a)) * u()),
    randint: ([a, b, n], kw) => { const [lo, hi] = b === undefined ? [0, a] : [a, b]; return many(n ?? kw.size, () => lo + Math.floor(u() * (hi - lo))); },
    choice: ([l, n], kw) => { const all = typeof l === "number" ? Array.from({ length: l }, (_, i) => i) : list(l); return many(n ?? kw.size, () => all[Math.floor(u() * all.length)]); },
    exponential: ([w = 1, n], kw) => many(n ?? kw.size, () => -(kw.scale ?? w) * Math.log(1 - u())), poisson: ([m = 1, n], kw) => many(n ?? kw.size, () => { let k = 0, p = 1; const l = Math.exp(-m); do { k++; p *= u(); } while (p > l && k < 999); return k - 1; }),
    shuffle: ([l]) => { const v = l.v ?? l; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return null; },
  };
  D.integers = D.randint; D.standard_normal = ([n], kw) => many(n ?? kw.size, bell);
  return D;
}
const box = (name, o) => ({ name, keys: () => Object.keys(o), get: (n) => o[n] });
const count = (n) => (n > LONGEST || !(n >= 0) ? wrong("That is too many numbers.") : Math.floor(n));

export function numpy() {
  const D = dice(), one = Math.PI / 180;
  const N = {
    ...METHODS, pi: Math.PI, e: Math.E, inf: Infinity, nan: NaN,
    array: ([a]) => new Arr(structuredClone(plain(Array.isArray(a) || a?.list || a instanceof Set ? a : [a]))),
    linspace: ([a, b, n = 50], kw) => { n = count(kw.num ?? n); return new Arr(Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, kw.endpoint === false ? n : n - 1))); },
    arange: (args) => { const [a, b, by = 1] = args.length === 1 ? [0, args[0]] : args; return new Arr(Array.from({ length: Math.max(0, count(Math.ceil((b - a) / by - 1e-9))) }, (_, i) => +(a + i * by).toPrecision(14))); },
    logspace: ([a, b, n = 50]) => new Arr(Array.from({ length: count(n) }, (_, i) => 10 ** (a + ((b - a) * i) / (n - 1)))),
    full: ([n, v]) => D.uniform([v, v, n], {}), zeros: ([n]) => D.uniform([0, 0, n], {}), ones: ([n]) => D.uniform([1, 1, n], {}), zeros_like: ([a]) => arr(a).map(() => 0), ones_like: ([a]) => arr(a).map(() => 1),
    sqrt: each(Math.sqrt), exp: each(Math.exp), log: each(Math.log), log10: each(Math.log10), log2: each(Math.log2), sin: each(Math.sin), cos: each(Math.cos), tan: each(Math.tan), arcsin: each(Math.asin), arccos: each(Math.acos), arctan: each(Math.atan), sinh: each(Math.sinh), cosh: each(Math.cosh), tanh: each(Math.tanh),
    abs: each(Math.abs), absolute: each(Math.abs), sign: each(Math.sign), floor: each(Math.floor), ceil: each(Math.ceil), radians: each((x) => x * one), deg2rad: each((x) => x * one), degrees: each((x) => x / one), rad2deg: each((x) => x / one), square: each((x) => x * x), isnan: each(Number.isNaN),
    round: ([a, n = 0], kw) => { const k = 10 ** (kw.decimals ?? n), f = (x) => Math.round(x * k) / k; return typeof a === "number" ? f(a) : arr(a).map(f); },
    power: pair((a, b) => a ** b), maximum: pair(Math.max), minimum: pair(Math.min), add: pair((a, b) => a + b), subtract: pair((a, b) => a - b), multiply: pair((a, b) => a * b), divide: pair((a, b) => a / b), arctan2: pair(Math.atan2), hypot: pair(Math.hypot),
    percentile: ([a, q]) => (typeof q === "number" ? part(nums(a), q / 100) : new Arr(list(q).map((x) => part(nums(a), x / 100)))), quantile: ([a, q]) => part(nums(a), q),
    average: ([a], kw) => (kw.weights ? sum(nums(a).map((x, i) => x * nums(kw.weights)[i])) / sum(nums(kw.weights)) : mean(nums(a))), diff: ([a]) => new Arr(nums(a).slice(1).map((x, i) => x - nums(a)[i])), sort: ([a]) => new Arr([...arr(a).v].sort(order)), argsort: ([a]) => { const v = nums(a); return new Arr(v.map((_, i) => i).sort((x, y) => v[x] - v[y])); }, unique: ([a]) => new Arr([...new Set(nums(a))].sort(order)), flip: ([a]) => new Arr([...arr(a).v].reverse()),
    concatenate: ([l]) => new Arr(list(l).flatMap((x) => arr(x).v)), append: ([a, b]) => new Arr([...arr(a).v, ...arr(b).v]), repeat: ([a, n]) => new Arr(arr(a).v.flatMap((x) => Array(n).fill(x))), tile: ([a, n]) => new Arr(Array.from({ length: n }, () => arr(a).v).flat()),
    where: ([c, a, b]) => (a === undefined ? Object.assign([new Arr(arr(c).v.flatMap((x, i) => (x ? [i] : [])))], { tuple: true }) : new Arr(both(plain(c), both(plain(a), plain(b), (x, y) => ({ x, y })), (on, { x, y }) => (on ? x : y)))),
    interp: ([x, xs, ys]) => { const X = nums(xs), Y = nums(ys), f = (v) => { if (v <= X[0]) return Y[0]; const i = X.findIndex((p) => p >= v); return i < 0 ? Y.at(-1) : Y[i - 1] + ((Y[i] - Y[i - 1]) * (v - X[i - 1])) / (X[i] - X[i - 1]); }; return typeof x === "number" ? f(x) : arr(x).map(f); },
    polyfit: ([x, y, n]) => new Arr(fitted(nums(x), nums(y), n)), polyval: ([p, x]) => { const f = (v) => nums(p).reduce((a, c) => a * v + c, 0); return typeof x === "number" ? f(x) : arr(x).map(f); },
    poly1d: ([p]) => ([x]) => N.polyval([p, x]), histogram: ([a, n = 10], kw) => { const { counts, edges } = binned(nums(a), kw.bins ?? n); return Object.assign([new Arr(counts), new Arr(edges)], { tuple: true }); },
    meshgrid: ([a, b]) => { const X = nums(a), Y = nums(b); return [new Arr(Y.map(() => [...X])), new Arr(Y.map((y) => X.map(() => y)))]; }, corrcoef: ([a, b]) => { const x = nums(a), y = nums(b), r = sum(x.map((v, i) => (v - mean(x)) * (y[i] - mean(y)))) / Math.sqrt(sum(x.map((v) => (v - mean(x)) ** 2)) * sum(y.map((v) => (v - mean(y)) ** 2))); return new Arr([[1, r], [r, 1]]); },
    random: box("np.random", { ...D, default_rng: () => box("rng", D) }), float64: ([a]) => a, int32: ([a]) => Math.trunc(a), int64: ([a]) => Math.trunc(a),
  };
  return box("np", N);
}

/** The best line (or curve of degree n) through points, highest power first. */
function fitted(x, y, n) {
  const m = Array.from({ length: n + 1 }, (_, i) => [...Array.from({ length: n + 1 }, (_, j) => sum(x.map((v) => v ** (2 * n - i - j)))), sum(x.map((v, k) => v ** (n - i) * y[k]))]);
  for (let i = 0; i <= n; i++) {
    const p = m.slice(i).reduce((b, r, k) => (Math.abs(r[i]) > Math.abs(m[b][i]) ? i + k : b), i);
    [m[i], m[p]] = [m[p], m[i]];
    if (Math.abs(m[i][i]) < 1e-12) continue;
    for (let k = 0; k <= n; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = i; j <= n + 1; j++) m[k][j] -= f * m[i][j]; }
  }
  return m.map((r, i) => (Math.abs(r[i]) < 1e-12 ? 0 : r[n + 1] / r[i]));
}
export function binned(all, bins = 10) {
  const lo = Math.min(...all), hi = Math.max(...all);
  const edges = typeof bins === "number" ? Array.from({ length: Math.min(60, bins) + 1 }, (_, i) => lo + ((hi - lo || 1) * i) / Math.min(60, bins)) : nums(typeof bins === "string" ? N10(lo, hi) : bins);
  const counts = Array(edges.length - 1).fill(0);
  for (const v of all) { let i = edges.findIndex((e, k) => k && v < e) - 1; if (i < 0) i = v === edges.at(-1) ? counts.length - 1 : v < edges[0] ? -1 : -1; if (i >= 0) counts[i]++; }
  return { counts, edges };
}
const N10 = (lo, hi) => Array.from({ length: 13 }, (_, i) => lo + ((hi - lo) * i) / 12);
