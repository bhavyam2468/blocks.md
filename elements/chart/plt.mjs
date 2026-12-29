// matplotlib, as far as it says what a chart is: which numbers, drawn how, with which names. How it looks
// (colours, sizes, styles, positions of text) is the app's own business, so all of that is taken without a
// word and ignored, and so is anything unknown.
//
//   pyplot() -> { module, figure }     module: what `plt` is;  figure: { title, axes: [Axes] }, filled as code runs

import { binned, plain } from "./np.mjs";
import { Wrong, list, nothing } from "./python.mjs";

const flat = (v) => (v === undefined || v === null ? [] : typeof v === "number" || typeof v === "string" ? [v] : plain(list(v)));
const wrong = (say) => { throw new Wrong(say); };
const words = (v) => (typeof v === "string" && v && !v.startsWith("_") ? v : null);

/** Something a drawing call gives back, for code that asks where it is. */
const patch = (o) => ({ lenient: true, keys: () => Object.keys(o), get: (n) => (n in o ? () => o[n] : undefined) });

function match(x, y, a = "names", b = "values") {
  if (x.length !== y.length) wrong(`There are ${x.length} ${a} and ${y.length} ${b}. They need the same number.`);
}

function axes(figure) {
  const ax = { series: [], refs: [], x: {}, y: {}, title: null, pie: null, heat: null, boxes: null, twin: null };
  const add = (s) => { ax.series.push(s); return s; };
  const bars = (lying) => ([x, h, w], kw) => {
    const at = flat(x ?? kw.x ?? kw.y), v = flat(h ?? kw.height ?? kw.width);
    if (v.length === 1 && at.length > 1) v.push(...Array(at.length - 1).fill(v[0]));
    match(at, v);
    const from = flat(kw.bottom ?? kw.left), thick = typeof (w ?? kw[lying ? "height" : "width"]) === "number" ? w ?? kw[lying ? "height" : "width"] : 0.8;
    add({ type: "bar", lying, x: at, y: v, from: from.length ? (from.length === 1 ? v.map(() => from[0]) : from) : null, name: words(kw.label), names: Array.isArray(kw.label) ? kw.label : null, colour: kw.color ?? kw.c });
    return at.map((p, i) => { const q = typeof p === "number" ? p : i; return patch(lying ? { get_width: v[i], get_height: thick, get_x: 0, get_y: q - thick / 2 } : { get_height: v[i], get_width: thick, get_x: q - thick / 2, get_y: 0 }); });
  };
  const plot = (args, kw) => {
    const made = [];
    for (let i = 0; i < args.length;) {
      let x = null, y = flat(args[i++]);
      if (i < args.length && typeof args[i] !== "string") { x = y; y = flat(args[i++]); }
      let style = "";
      if (typeof args[i] === "string") style = args[i++];
      x ??= y.map((_, k) => k);
      match(x, y, "x values", "y values");
      const only = /^[a-z]?[o.x*+sD^v]$/i.test(style) || /^(none| ?)$/i.test(kw.linestyle ?? kw.ls ?? "-");
      made.push(add({ type: only ? "dots" : "line", x, y, name: words(kw.label), colour: kw.color ?? kw.c, dashed: /--|:|-\./.test(style + (kw.linestyle ?? kw.ls ?? "")) }));
    }
    return made.map(() => nothing);
  };
  const range = (a) => ([lo, hi], kw) => { if (Array.isArray(lo) || lo?.list) [lo, hi] = flat(lo); lo ??= kw.left ?? kw.bottom; hi ??= kw.right ?? kw.top; if (lo === undefined && hi === undefined) return Object.assign([0, 1], { tuple: true }); if (Number.isFinite(lo)) ax[a].lo = lo; if (Number.isFinite(hi)) ax[a].hi = hi; return null; };
  const marks = (a) => ([at, names], kw) => { if (at !== undefined) ax[a].at = flat(at); names ??= kw.labels; if (names !== undefined) ax[a].names = flat(names).map(String); else if (ax[a].at?.some((t) => typeof t === "string")) ax[a].names = ax[a].at; return Object.assign([[], []], { tuple: true }); };
  const named = (a) => ([t]) => { ax[a].name = words(t); return nothing; };
  const across = (a) => ([v], kw) => { v ??= kw.y ?? kw.x ?? 0; if (typeof v === "number") ax.refs.push({ a, v, name: words(kw.label) }); return nothing; };
  const does = {
    plot, bar: bars(false), barh: bars(true),
    step: (args, kw) => plot(args, kw), semilogy: (args, kw) => { ax.y.log = true; return plot(args, kw); }, semilogx: (args, kw) => { ax.x.log = true; return plot(args, kw); }, loglog: (args, kw) => { ax.x.log = ax.y.log = true; return plot(args, kw); },
    errorbar: ([x, y], kw) => { match(flat(x), flat(y), "x values", "y values"); add({ type: "line", x: flat(x), y: flat(y), name: words(kw.label) }); return nothing; },
    scatter: ([x, y], kw) => { match(flat(x), flat(y), "x values", "y values"); add({ type: "dots", x: flat(x), y: flat(y), name: words(kw.label) }); return nothing; },
    stem: ([x, y], kw) => bars(false)([x, y], kw),
    hist: ([v, n], kw) => { const all = list(v), sets = all.length && typeof all[0] !== "number" ? all.map(flat) : [flat(v)]; for (const [i, s] of sets.entries()) { if (!s.length) wrong("There is nothing to count."); const { counts, edges } = binned(s, kw.bins ?? n ?? 10), whole = kw.density === true ? s.length * (edges[1] - edges[0]) : 1; add({ type: "hist", x: edges, y: counts.map((c) => c / whole), name: words(Array.isArray(kw.label) ? kw.label[i] : kw.label) }); } return Object.assign([[], [], []], { tuple: true }); },
    fill_between: ([x, a, b = 0], kw) => { let X = flat(x), A = flat(a), B = flat(b); const on = kw.where === undefined ? null : flat(kw.where); if (on && on.length === X.length) { const keep = (l) => (l.length === on.length ? l.filter((_, i) => on[i]) : l); [A, B, X] = [keep(A), keep(B), keep(X)]; if (!X.length) return nothing; } if (A.length === 1) A.push(...Array(X.length - 1).fill(A[0])); match(X, A, "x values", "y values"); add({ type: "area", x: X, y: A, from: B.length === 1 ? X.map(() => B[0]) : B, name: words(kw.label) }); return nothing; },
    stackplot: ([x, ...ys], kw) => { const X = flat(x), sets = ys.length === 1 && typeof list(ys[0])[0] !== "number" ? list(ys[0]) : ys; sets.forEach((y, i) => { match(X, flat(y), "x values", "y values"); add({ type: "line", x: X, y: flat(y), name: words(kw.labels?.[i]) }); }); return []; },
    pie: ([v], kw) => { const all = flat(v ?? kw.x), names = flat(kw.labels).map(String); if (names.length) match(names, all); ax.pie = { values: all, names: names.length ? names : null }; return Object.assign([[], [], []], { tuple: true }); },
    imshow: ([m]) => { ax.heat = plain(m); return nothing; }, matshow: ([m]) => { ax.heat = plain(m); return nothing; }, pcolormesh: (a) => { ax.heat = plain(a.at(-1)); return nothing; },
    boxplot: ([v], kw) => { const all = v instanceof Map ? [...v.values()] : list(v); ax.boxes = { sets: typeof all[0] === "number" ? [flat(v)] : all.map(flat), names: flat(kw.labels ?? kw.tick_labels).map(String) }; return nothing; },
    axhline: across("y"), axvline: across("x"),
    set_title: ([t]) => { ax.title = words(t); return nothing; }, set_xlabel: named("x"), set_ylabel: named("y"), set_xlim: range("x"), set_ylim: range("y"), set_xticks: marks("x"), set_yticks: marks("y"),
    set_xticklabels: ([l]) => { ax.x.names = flat(l).map(String); return nothing; }, set_yticklabels: ([l]) => { ax.y.names = flat(l).map(String); return nothing; },
    set_xscale: ([s]) => { ax.x.log = s === "log"; return nothing; }, set_yscale: ([s]) => { ax.y.log = s === "log"; return nothing; },
    legend: ([l], kw) => { const names = flat(l ?? kw.labels).filter((n) => typeof n === "string"), open = ax.series.filter((s) => !s.name); if (names.length === ax.series.length) ax.series.forEach((s, i) => { s.name = names[i]; }); else if (names.length === open.length) open.forEach((s, i) => { s.name = names[i]; }); return nothing; },
    set: (_, kw) => { for (const [k, v] of Object.entries(kw)) does[`set_${k}`]?.([v], {}); return nothing; }, invert_yaxis: () => { ax.y.turned = true; return nothing; },
    twinx: () => { const t = figure.add(); ax.twin = t.ax; t.ax.isTwin = true; return t; },
  };
  const me = { ax, does, name: "ax", lenient: true, keys: () => Object.keys(does), get: (n) => does[n] };
  return me;
}

export function pyplot() {
  const figure = { title: null, all: [], add() { const a = axes(figure); this.all.push(a); return a; } };
  let now = null;
  const here = () => (now ??= figure.add());
  /** plt.title is ax.set_title. */
  const SET = ["title", "xlabel", "ylabel", "xlim", "ylim", "xticks", "yticks", "xscale", "yscale"];
  const grid = (n) => { const all = Array.from({ length: Math.min(9, n) }, () => figure.add()); now = all[0]; return all; };
  const own = {
    figure: () => fig, gcf: () => fig, gca: () => here(), sca: ([a]) => { now = a; return null; }, axes: () => here(), suptitle: ([t]) => { figure.title = words(t); return nothing; },
    subplots([r = 1, c = 1], kw) {
      r = kw.nrows ?? r; c = kw.ncols ?? c;
      if (r * c <= 1) return Object.assign([fig, here()], { tuple: true });
      const all = grid(r * c), rows = Array.from({ length: r }, (_, i) => all.slice(i * c, i * c + c));
      return Object.assign([fig, bunch(r === 1 || c === 1 ? all : rows, all)], { tuple: true });
    },
    subplot(args) { const [r, , i] = args.length === 1 ? [...String(args[0])].map(Number) : args; void r; while (figure.all.length < i) figure.add(); return (now = figure.all[i - 1]); },
  };
  /** Several axes: picked like a list or a table. */
  const bunch = (v, all) => ({ list: () => v.map((x) => (Array.isArray(x) ? bunch(x, x) : x)), size: all.length, item: (k) => (Array.isArray(k) ? v[k[0]][k[1]] : Array.isArray(v[k]) ? bunch(v[k], v[k]) : v[k] ?? wrong(`There are only ${v.length} charts.`)), get: (n) => (n === "flat" ? all : /^(flatten|ravel)$/.test(n) ? () => all : undefined), keys: () => [], lenient: true });
  const fig = { name: "fig", lenient: true, keys: () => ["suptitle", "add_subplot"], get: (n) => (n === "suptitle" ? own.suptitle : n === "add_subplot" || n === "add_axes" ? (a) => (a.length && typeof a[0] === "number" ? own.subplot(a) : here()) : n === "axes" ? figure.all : undefined) };
  const module = {
    name: "plt", lenient: true, keys: () => [...Object.keys(own), ...SET, "plot", "bar", "barh", "pie", "hist", "scatter", "legend", "fill_between", "axhline", "axvline", "imshow", "boxplot", "show", "grid", "tight_layout", "savefig", "text", "annotate", "style"],
    get(n) {
      if (Object.hasOwn(own, n)) return own[n];
      const f = SET.includes(n) ? `set_${n}` : n;
      return f in here().does ? (args, kw) => here().does[f](args, kw) : /^(show|grid|tight_layout|savefig|text|annotate|style|rcParams|cm|get_cmap|colorbar|close|margins|box|axis|subplots_adjust|setp|bar_label|tick_params|table|arrow|minorticks_on|clf|cla)$/.test(n) ? nothing : undefined;
    },
  };
  return { module, figure };
}
