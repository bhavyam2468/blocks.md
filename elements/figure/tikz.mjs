// TikZ, read and worked out without TeX: as much of it as drawings for physics and geometry use. Out come
// plain things in centimetres with y going up, each knowing which statement it's from.
//
//   run(code, { done }) -> { code, faults, items }
//     items   { type: "path", segs: [["M", x, y], ["L", x, y], ["C", …6], ["Z"]], opts, at: statement }
//             { type: "text", x, y, text, side: [dx, dy], on: a path it belongs to, at }
//     opts    { arrow, dash, fill, thick, coil, closed }
//
// Colours, fonts and sizes are read and dropped: the app picks its own.

import { closest } from "../chart/python.mjs";

export class Wrong extends Error {}
const wrong = (say) => { throw new Wrong(say); };
const RAD = Math.PI / 180, MOST = 400;

// ---- Numbers ------------------------------------------------------------------------------------

const UNIT = { cm: 1, mm: 0.1, pt: 1 / 28.45, em: 0.35, ex: 0.15, in: 2.54 };
const FUNCS = { sin: (a) => Math.sin(a * RAD), cos: (a) => Math.cos(a * RAD), tan: (a) => Math.tan(a * RAD), asin: (a) => Math.asin(a) / RAD, acos: (a) => Math.acos(a) / RAD, atan: (a) => Math.atan(a) / RAD, atan2: (a, b) => Math.atan2(a, b) / RAD, sqrt: Math.sqrt, abs: Math.abs, min: Math.min, max: Math.max, exp: Math.exp, ln: Math.log, pow: Math.pow, mod: (a, b) => a % b, round: Math.round, int: Math.trunc, deg: (a) => a / RAD, rad: (a) => a * RAD, veclen: Math.hypot };
export function number(text) {
  const s = String(text).replace(/[{}\s]/g, "");
  let i = 0;
  const bad = () => wrong(`"${String(text).trim().slice(0, 40)}" isn't a number.`);
  const sum = () => { let a = times(); for (;;) { if (s[i] === "+") { i++; a += times(); } else if (s[i] === "-") { i++; a -= times(); } else return a; } };
  const times = () => { let a = sign(); for (;;) { if (s[i] === "*") { i++; a *= sign(); } else if (s[i] === "/") { i++; a /= sign(); } else return a; } };
  const sign = () => { if (s[i] === "-") { i++; return -sign(); } if (s[i] === "+") { i++; return sign(); } const a = atom(); if (s[i] === "^") { i++; return a ** sign(); } return a; };
  const atom = () => {
    if (s[i] === "(") { i++; const a = sum(); if (s[i++] !== ")") bad(); return a; }
    const n = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/.exec(s.slice(i));
    if (n) { i += n[0].length; const u = /^(cm|mm|pt|em|ex|in)\b/.exec(s.slice(i)); if (u) { i += u[1].length; return +n[0] * UNIT[u[1]]; } if (s[i] === "r" && !/[a-z]/.test(s[i + 1] ?? "")) { i++; return +n[0] / RAD; } return +n[0]; }
    const w = /^[a-zA-Z]\w*/.exec(s.slice(i))?.[0];
    if (!w) return bad();
    i += w.length;
    if (w === "pi") return Math.PI;
    if (w === "e") return Math.E;
    const f = FUNCS[w];
    if (!f || s[i] !== "(") return bad();
    const args = [];
    do { i++; args.push(sum()); } while (s[i] === ",");
    if (s[i++] !== ")") bad();
    return f(...args);
  };
  const out = sum();
  if (i < s.length || !Number.isFinite(out)) bad();
  return out;
}

// ---- Text, cut up --------------------------------------------------------------------------------

/** `text` cut at `by`, but not inside brackets, braces or maths. */
function cut(text, by) {
  const out = [];
  let deep = 0, math = false, from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") { i++; continue; }
    if (c === "$" && !deep) math = !math;
    else if ("([{".includes(c)) deep++;
    else if (")]}".includes(c)) deep--;
    else if (!deep && !math && c === by) { out.push(text.slice(from, i)); from = i + 1; }
  }
  out.push(text.slice(from));
  return out;
}
/** What stands between the bracket at `i` and its partner -> [inside, just past it] */
function inside(text, i) {
  const open = text[i], shut = { "(": ")", "[": "]", "{": "}" }[open];
  let deep = 0;
  for (let j = i; j < text.length; j++) { if (text[j] === "\\") { j++; continue; } if (text[j] === open) deep++; else if (text[j] === shut && !--deep) return [text.slice(i + 1, j), j + 1]; }
  return [text.slice(i + 1), text.length];
}
const options = (text) => cut(text ?? "", ",").map((o) => o.trim()).filter(Boolean);

// ---- Statements -----------------------------------------------------------------------------------

const STARTS = /^\s*\\(draw|fill|filldraw|path|node|coordinate|foreach|begin|end|pgfmathsetmacro|def|newcommand|tikzset|usetikzlibrary|clip|shade|pic|pgfmathtruncatemacro|definecolor|usepackage|documentclass|centering|tikz|pgfplotsset|label|caption)\b/;
const SKIP = /^\s*\\(tikzset|usetikzlibrary|clip|definecolor|usepackage|documentclass|centering|pgfplotsset|label|caption)\b|^\s*\\(begin|end)\{(document|figure|center|tikzpicture)\}/;

/** The code as statements { text, line }, comments gone. A semicolon that was forgotten is put where the
 *  next statement starts on a line of its own. */
function statements(lines, fix, done) {
  const out = [];
  let text = "", from = -1, deep = 0, loops = 0;
  const end = () => { if (text.trim()) out.push({ text: text.trim(), line: from }); text = ""; from = -1; deep = 0; loops = 0; };
  lines.forEach((raw, n) => {
    const l = raw.replace(/(?<!\\)%.*$/, "");
    if (SKIP.test(l) && !text.trim()) return;
    const env = /^\s*\\(begin|end)\{(\w+)\}\s*(\[[^\]]*\])?\s*$/.exec(l);
    if (text.trim() && !loops && (STARTS.test(l) && deep <= 0 || env)) {
      // Nothing was open: the semicolon is only missing.
      const last = lines.findLastIndex((x, i) => i < n && x.replace(/(?<!\\)%.*$/, "").trim());
      fix(last, lines[last].replace(/(\s*(?<!\\)%.*)?$/, (c) => `;${c}`));
      end();
    }
    if (env) { out.push({ text: l.trim(), line: n }); return; }
    if (/^\s*\\(pgfmathsetmacro|pgfmathtruncatemacro|def|newcommand)\b/.test(l) && !text.trim()) { out.push({ text: l.trim().replace(/;$/, ""), line: n }); return; }
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (from < 0 && c.trim()) from = n;
      if (c === "\\") { if (/^\\foreach\b/.test(l.slice(i))) loops++; text += c + (l[i + 1] ?? ""); i++; continue; }
      if ("([{".includes(c)) deep++;
      else if (")]}".includes(c)) deep--;
      if (c === ";" && deep <= 0) { end(); continue; }
      text += c;
      if (c === "}" && deep === 0 && loops && /^\\foreach[^{]*\{[^{}]*\}\s*\{/.test(text.trim())) end(); // a loop's body needs no semicolon
    }
    text += "\n";
  });
  if (text.trim() && done) { const last = lines.findLastIndex((x) => x.replace(/(?<!\\)%.*$/, "").trim()); if (!/;\s*$/.test(lines[last])) fix(last, `${lines[last].trimEnd()};`); end(); }
  return out;
}

// ---- Options, as far as they matter ---------------------------------------------------------------

const WAYS = { above: [0, 1], below: [0, -1], left: [-1, 0], right: [1, 0], "above left": [-1, 1], "above right": [1, 1], "below left": [-1, -1], "below right": [1, -1], "left above": [-1, 1], "right above": [1, 1], "left below": [-1, -1], "right below": [1, -1] };
const ANCHORS = { north: [0, -1], south: [0, 1], east: [-1, 0], west: [1, 0], "north east": [-1, -1], "north west": [1, -1], "south east": [-1, 1], "south west": [1, 1], center: [0, 0], base: [0, 0] };

function style(list) {
  const o = { side: null, shift: [0, 0], rotate: 0, scale: 1, pos: 0.5 };
  for (const raw of list) {
    const [k, v = null] = raw.includes("=") ? [raw.slice(0, raw.indexOf("=")).trim(), raw.slice(raw.indexOf("=") + 1).trim()] : [raw, null];
    if (/^[^=]*-[^=]*$/.test(raw) && /[<>]|Latex|Stealth|stealth|latex|Triangle|To\b/.test(raw)) { const [a, b] = raw.replace(/\{[^}]*\}/g, "{x}").split("-").map((s) => s.trim()); const on = (s) => Boolean(s) && s !== "|"; o.arrow = on(a) && on(b) ? "both" : on(a) ? "start" : on(b) ? "end" : null; }
    else if (WAYS[k]) { o.side = WAYS[k]; if (v?.startsWith("of ")) o.of = v.slice(3); else if (v && / of /.test(v)) { o.gap = v.split(" of ")[0]; o.of = v.split(" of ")[1]; } }
    else if (k === "anchor") o.side = ANCHORS[v] ?? null;
    else if (/dash|dotted/.test(k)) o.dash = /dotted/.test(k) ? "dot" : "dash";
    else if (/thick$/.test(k) || (k === "line width" && parseFloat(v) >= 1.2)) o.thick = true;
    else if (/^(help lines|thin|very thin|ultra thin)$/.test(k)) o.thin = true;
    else if (k === "fill" && v !== "none" && v !== "white") o.fill = true;
    else if (k === "fill" && v === "white") o.paper = true;
    else if (/^(pattern|shade|ball color|top color|bottom color|left color)$/.test(k)) o.fill = true;
    else if (k === "draw" && v !== "none") o.draw = true;
    else if (k === "decorate" || k === "decoration" || k === "spring" || k === "snake") { if (/coil|zigzag|snake|spring|saw|random/.test(raw) || k === "spring") o.coil = true; else o.maybe = true; }
    else if (k === "rotate") o.rotate = number(v);
    else if (k === "scale") o.scale = number(v);
    else if (k === "xscale") o.xscale = number(v);
    else if (k === "yscale") o.yscale = number(v);
    else if (k === "shift") o.at = v.replace(/^\{?\(|\)\}?$/g, "");
    else if (k === "xshift") o.shift[0] += number(/[a-z]/.test(v) ? v : `${v}pt`);
    else if (k === "yshift") o.shift[1] += number(/[a-z]/.test(v) ? v : `${v}pt`);
    else if (k === "at") o.at = v.replace(/^\{?\(|\)\}?$/g, "");
    else if (/^(circle|ellipse)$/.test(k)) o.round = true;
    else if (/^minimum (size|width|height)$/.test(k)) { const n = number(v); if (k !== "minimum height") o.w = n; if (k !== "minimum width") o.h = n; }
    else if (k === "inner sep") o.sep = number(/[a-z]/.test(v) ? v : `${v}pt`);
    else if (/^(midway|near start|near end|at start|at end|very near start|very near end)$/.test(k)) o.pos = { midway: 0.5, "near start": 0.25, "near end": 0.75, "at start": 0, "at end": 1, "very near start": 0.12, "very near end": 0.88 }[k];
    else if (k === "pos") o.pos = number(v);
    else if (/^(domain|samples|out|in|bend left|bend right|step|xstep|ystep|start angle|end angle|delta angle|radius|x radius|y radius|angle radius|angle eccentricity|variable)$/.test(k)) o[k] = v ?? true;
    else if (/^(R|resistor|C|L|battery\d?|V|lamp|bulb|switch|spst|american resistor|vsource|ammeter|voltmeter|rmeter|short|cute inductor|capacitor|inductor)$/.test(k)) { o.part = k; o.name = v; }
    else if (/^(l|label|l_|l\^|v|i)$/.test(k) && v) o.name = v.replace(/^\{|\}$/g, "");
    else if (/^".*"'?$/.test(raw)) o.quoted = raw.replace(/^"|"'?$/g, "");
  }
  return o;
}

// ---- Drawing ------------------------------------------------------------------------------------------

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const K = 0.5523;

export function run(code, { done = true } = {}) {
  const lines = code.split("\n").map((l) => l.replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\u2212/g, "-").replace(/^\s*```.*$/, "")), faults = [], items = [];
  const half = !done && lines.at(-1) !== "" ? lines.pop() : null;
  const fix = (n, text) => { lines[n] = text; };
  const macros = new Map(), points = new Map(), boxes = new Map();
  let deep = [{ m: [1, 0, 0, 1, 0, 0], opts: [] }], steps = 0;
  const top = () => deep.at(-1);
  const put = ([x, y]) => { const [a, b, c, d, e, f] = top().m; return [a * x + c * y + e, b * x + d * y + f]; };
  const back = ([x, y]) => { const [a, b, c, d, e, f] = top().m, q = a * d - b * c || 1; return [(d * (x - e) - c * (y - f)) / q, (a * (y - f) - b * (x - e)) / q]; };
  const within = (o) => { const r = o.rotate * RAD, sx = o.scale * (o.xscale ?? 1), sy = o.scale * (o.yscale ?? 1), at = o.at ? coord(o.at) : [0, 0], [a, b, c, d, e, f] = top().m, t = [Math.cos(r) * sx, Math.sin(r) * sx, -Math.sin(r) * sy, Math.cos(r) * sy, at[0] + o.shift[0], at[1] + o.shift[1]]; return [a * t[0] + c * t[1], b * t[0] + d * t[1], a * t[2] + c * t[3], b * t[2] + d * t[3], a * t[4] + c * t[5] + e, b * t[4] + d * t[5] + f]; };

  /** Macros written out: \angle is its number. */
  const plain = (text, own = macros) => { let s = text; for (let i = 0; i < 6 && /\\[a-zA-Z]/.test(s); i++) { const n = s.replace(/\\([a-zA-Z]+)/g, (all, k) => (own.has(k) ? `(${own.get(k)})` : all)); if (n === s) break; s = n; } return s; };
  const num = (text) => {
    // A name of its own with the backslash forgotten.
    let s = plain(String(text)).replace(/(?<![\\\w.])[a-zA-Z]\w{2,}(?!\s*\()/g, (n) => (macros.has(n) ? `(${macros.get(n)})` : n));
    const m = /\\([a-zA-Z]+)/.exec(s);
    if (m && !/^(pi|sqrt)$/.test(m[1])) wrong(`There is no \\${m[1]}. ${macros.size ? `There ${macros.size > 1 ? "are" : "is"}: ${[...macros.keys()].map((k) => `\\${k}`).join(", ")}.` : "Set it first with \\pgfmathsetmacro."}`);
    return number(s.replace(/\\pi\b/g, "pi"));
  };
  let line = 0;
  /** A place, in the drawing's own numbers here: "1,2" "30:2" "A" "A.north" "$(A)!0.5!(B)$" "A |- B" */
  function coord(text) {
    let s = text.trim();
    const shifted = /^\[([^\]]*)\]\s*/.exec(s);
    if (shifted) { const o = style(options(plain(shifted[1]))); return add(coord(s.slice(shifted[0].length)), o.shift); }
    if (s.startsWith("$")) return calc(s.replace(/^\$|\$$/g, ""));
    const corner = /^(.*?)\s*(\|-|-\|)\s*(.*)$/.exec(s);
    if (corner) { const a = coord(corner[1].replace(/^\(|\)$/g, "")), b = coord(corner[3].replace(/^\(|\)$/g, "")); return corner[2] === "|-" ? [a[0], b[1]] : [b[0], a[1]]; }
    s = plain(s);
    const two = cut(s, ",");
    if (two.length === 2) return [num(two[0]), num(two[1])];
    const polar = cut(s, ":");
    if (polar.length === 2) { const a = num(polar[0]) * RAD, r = num(polar[1]); return [r * Math.cos(a), r * Math.sin(a)]; }
    const [name, anchor] = [s.replace(/\.[^.]*$/, "").trim(), /\.([^.]*)$/.exec(s)?.[1]?.trim()];
    if (points.has(s.trim())) return back(points.get(s.trim()));
    if (points.has(name)) {
      const at = points.get(name), b = boxes.get(name);
      if (!anchor || !b) return back(at);
      const way = ANCHORS[anchor] ? ANCHORS[anchor].map((v) => -v) : /^-?[\d.]+$/.test(anchor) ? [Math.cos(+anchor * RAD), Math.sin(+anchor * RAD)] : [0, 0];
      return back(b.round ? add(at, way, b.w / 2 / (Math.hypot(...way) || 1)) : add(at, [way[0] * b.w / 2, way[1] * b.h / 2]));
    }
    const near = closest(name, points.keys());
    if (near) { fix(line, lines[line].replace(new RegExp(`\\(${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=[.)])`), `(${near}`)); return coord(anchor ? `${near}.${anchor}` : near); }
    return wrong(`There is no point ${name || "()"}. ${points.size ? `There ${points.size > 1 ? "are" : "is"}: ${[...points.keys()].slice(-12).join(", ")}.` : "Set it first with \\coordinate."}`);
  }
  function calc(text) {
    let s = text.trim(), sum = [0, 0], sign = 1;
    while (s) {
      const op = /^\s*([+-])\s*/.exec(s);
      if (op) { sign = op[1] === "-" ? -1 : 1; s = s.slice(op[0].length); continue; }
      let k = 1;
      const star = /^\s*([^()]*?|\{[^}]*\})\s*\*\s*(?=\()/.exec(s);
      if (star) { k = num(star[1]); s = s.slice(star[0].length); }
      s = s.trimStart();
      if (s[0] !== "(") wrong("This place can't be worked out.");
      let [a, end] = inside(s, 0), p = coord(a);
      s = s.slice(end).trimStart();
      while (s[0] === "!") {
        const m = /^!([^!(]*(?:\([^)]*\))?[^!(]*?)!(?:([^!(]*):)?\s*(?=\()/.exec(s);
        if (!m) { wrong("This place can't be worked out."); }
        s = s.slice(m[0].length);
        const [b, e2] = inside(s, 0);
        let q = coord(b);
        s = s.slice(e2).trimStart();
        if (m[2]) { const t = num(m[2]) * RAD, d = add(q, p, -1); q = add(p, [d[0] * Math.cos(t) - d[1] * Math.sin(t), d[0] * Math.sin(t) + d[1] * Math.cos(t)]); }
        const d = add(q, p, -1), long = Math.hypot(...d) || 1, t = /cm|mm|pt/.test(m[1]) ? num(m[1]) / long : num(m[1]);
        p = add(p, d, t);
      }
      sum = add(sum, p, k * sign);
      sign = 1;
    }
    return sum;
  }

  /** A node's text at a place. */
  function node(text, at, o, own = null) {
    const t = text.trim().replace(/\\(small|tiny|large|Large|footnotesize|scriptsize|normalsize|bfseries|itshape|centering|bf|it)\b\s*/g, "").replace(/\\text(bf|it|color\{[^}]*\})\{([^}]*)\}/g, "$2").replace(/\\\\(\[[^\]]*\])?/g, " ").replace(/\\pgfmathprintnumber(\[[^\]]*\])?\{([^}]*)\}/g, "$2").replace(/\\([a-zA-Z]+)/g, (all, k) => (macros.has(k) ? short(macros.get(k)) : all));
    const p = put(at);
    const w = Math.max(o.w ?? 0, t ? t.replace(/\\[a-zA-Z]+|[${}_^]/g, "").length * 0.19 + 0.25 : (o.sep ?? 0.1) * 2), h = Math.max(o.h ?? 0, t ? 0.5 : (o.sep ?? 0.1) * 2);
    const size = { w: o.round ? Math.max(w, h) : w, h: o.round ? Math.max(w, h) : h, round: o.round };
    if (o.id) { points.set(o.id, p); boxes.set(o.id, size); }
    if (o.draw || (o.fill && (o.w || o.h || !t))) items.push({ type: "path", segs: o.round ? round(p, size.w / 2, size.w / 2) : square(p, size.w, size.h), opts: { fill: true, closed: true, solid: !t && !o.w && !o.h }, at: steps });
    if (t) items.push({ type: "text", x: p[0], y: p[1], text: t, side: o.draw || (o.fill && (o.w || o.h)) ? [0, 0] : o.side ?? [0, 0], on: own, at: steps });
  }
  const short = (v) => { const n = Number(v); return Number.isFinite(n) ? String(+n.toFixed(2)) : v; };
  const round = ([x, y], rx, ry) => [["M", x + rx, y], ["C", x + rx, y + ry * K, x + rx * K, y + ry, x, y + ry], ["C", x - rx * K, y + ry, x - rx, y + ry * K, x - rx, y], ["C", x - rx, y - ry * K, x - rx * K, y - ry, x, y - ry], ["C", x + rx * K, y - ry, x + rx, y - ry * K, x + rx, y], ["Z"]];
  const square = ([x, y], w, h) => [["M", x - w / 2, y - h / 2], ["L", x + w / 2, y - h / 2], ["L", x + w / 2, y + h / 2], ["L", x - w / 2, y + h / 2], ["Z"]];

  /** Everything after \draw[…]. */
  function path(text, base) {
    const segs = [], own = { type: "path", segs, opts: { arrow: base.arrow, dash: base.dash, fill: base.fill, thick: base.thick, thin: base.thin, coil: base.coil }, at: steps }, parts = [];
    let s = text, now = [0, 0], start = [0, 0], piece = null; // where it is, in the numbers of the moment
    const go = (k, ...pts) => segs.push([k, ...pts.flatMap(put)]);
    const place = (t) => { const m = /^(\+{0,2})\s*\(/.exec(t); if (!m) return null; const [a, end] = inside(t, m[0].length - 1), p = coord(a); return { p: m[1] ? add(now, p) : p, keep: m[1] === "+", end: m[0].length - 1 + end - (m[0].length - 1) }; };
    const along = (t) => { if (!piece) return now; const [a, b, c, d] = piece; if (!c) return add(a, add(b, a, -1), t); const u = 1 - t; return [0, 1].map((i) => u ** 3 * a[i] + 3 * u * u * t * c[i] + 3 * u * t * t * d[i] + t ** 3 * b[i]); };
    const pending = [];
    const settle = () => { for (const { text: t, o } of pending.splice(0)) node(t, along(o.pos), o, own); };
    const label = () => { // node[…] (name) {…}, between here and there
      const m = /^node\b\s*/.exec(s);
      if (!m) return false;
      s = s.slice(m[0].length);
      let o = style([]), id = null;
      for (;;) { s = s.trimStart(); if (s[0] === "[") { const [a, e] = inside(s, 0); o = { ...o, ...style(options(plain(a))) }; s = s.slice(e); } else if (s[0] === "(") { const [a, e] = inside(s, 0); id = a; s = s.slice(e); } else if (/^at\s*\(/.test(s)) { s = s.replace(/^at\s*/, ""); const [a, e] = inside(s, 0); o.where = coord(a); s = s.slice(e); } else break; }
      if (s[0] !== "{") return true;
      const [t, e] = inside(s, 0);
      s = s.slice(e);
      return { t, o: { ...o, id } };
    };
    while ((s = s.trimStart())) {
      if (++steps > MOST * 50) wrong("That is too much to draw.");
      let m;
      const l = /^node\b/.test(s) ? label() : false;
      if (l) { if (l.t !== undefined) { if (l.o.where) node(l.t, l.o.where, l.o, own); else node(l.t, l.o.pos === 0.5 && !/midway|pos|near/.test(text) ? now : along(l.o.pos), l.o, own); } continue; }
      if ((m = /^\[/.exec(s))) { const [a, e] = inside(s, 0), o = style(options(plain(a))); for (const k of ["arrow", "dash", "fill", "thick", "coil"]) if (o[k]) own.opts[k] = o[k]; s = s.slice(e); continue; }
      if (/^\+{0,2}\s*\(/.test(s)) {
        const pre = /^(\+{0,2})\s*/.exec(s), [a, e] = inside(s, pre[0].length), p = pre[1] ? add(now, coord(a)) : coord(a);
        s = s.slice(e);
        go("M", p); now = start = p; piece = null;
        continue;
      }
      if ((m = /^cycle\b/.exec(s))) { segs.push(["Z"]); own.opts.closed = true; now = start; s = s.slice(5); continue; }
      if ((m = /^(--|\|-|-\|)\s*/.exec(s))) {
        s = s.slice(m[0].length);
        while (/^node\b/.test(s = s.trimStart())) { const n = label(); if (n?.t !== undefined) pending.push({ text: n.t, o: n.o }); }
        if (/^cycle\b/.test(s)) { segs.push(["Z"]); own.opts.closed = true; piece = [now, start]; settle(); now = start; s = s.slice(5); continue; }
        if (/^plot\b/.test(s)) continue;
        const pre = /^(\+{0,2})\s*\(/.exec(s);
        if (!pre) wrong(`A line has to go somewhere: a place in brackets is missing after "${m[1]}".`);
        const [a, e] = inside(s, pre[0].length - 1), p = pre[1] ? add(now, coord(a)) : coord(a);
        s = s.slice(e);
        if (m[1] === "|-") go("L", [now[0], p[1]]); else if (m[1] === "-|") go("L", [p[0], now[1]]);
        go("L", p); piece = [now, p]; settle();
        if (pre[1] !== "+") now = p;
        continue;
      }
      if ((m = /^parabola\s*/.exec(s))) { // from here to there, its lowest or highest place at `bend`
        s = s.slice(m[0].length);
        if (s[0] === "[") s = s.slice(inside(s, 0)[1]).trimStart();
        const next = () => { const pre = /^(\+{0,2})\s*\(/.exec(s = s.trimStart()); if (!pre) wrong("A parabola needs the place where it ends in brackets."); const [a, e] = inside(s, pre[0].length - 1); s = s.slice(e).trimStart(); return pre[1] ? add(now, coord(a)) : coord(a); };
        let top = now;
        if (/^bend\b/.test(s)) { s = s.slice(4); top = next(); }
        const p = next();
        for (const [a, b] of [[now, top], [top, p]]) if (a[0] !== b[0]) { const flat = a === top ? a : b, q = [(a[0] + b[0]) / 2, flat[1]]; go("C", add(a, add(q, a, -1), 2 / 3), add(b, add(q, b, -1), 2 / 3), b); }
        piece = [now, p]; now = p;
        continue;
      }
      if ((m = /^\.\.\s*controls\s*/.exec(s))) {
        s = s.slice(m[0].length);
        const c = [];
        for (;;) { const pre = /^(\+{0,2})\s*\(/.exec(s = s.trimStart()); if (!pre) break; const [a, e] = inside(s, pre[0].length - 1); c.push(pre[1] ? add(now, coord(a)) : coord(a)); s = s.slice(e).trimStart(); if (/^and\b/.test(s)) s = s.slice(3); else if (c.length < 3 && /^\.\./.test(s)) { s = s.slice(2).trimStart(); if (c.length === 1) c.push(c[0]); } if (c.length === 3) break; }
        if (c.length < 3) wrong("A curve needs two places after controls and one where it ends.");
        go("C", ...c); piece = [now, c[2], c[0], c[1]]; now = c[2];
        continue;
      }
      if ((m = /^(to|edge)\b\s*/.exec(s))) {
        s = s.slice(m[0].length);
        let o = style([]);
        if (s[0] === "[") { const [a, e] = inside(s, 0); o = style(options(plain(a))); s = s.slice(e).trimStart(); }
        while (/^node\b/.test(s = s.trimStart())) { const n = label(); if (n?.t !== undefined) pending.push({ text: n.t, o: n.o }); }
        const pre = /^(\+{0,2})\s*\(/.exec(s);
        if (!pre) wrong(`"${m[1]}" has to go somewhere: a place in brackets is missing.`);
        const [a, e] = inside(s, pre[0].length - 1), p = pre[1] ? add(now, coord(a)) : coord(a), d = add(p, now, -1), far = Math.hypot(...d), way = Math.atan2(d[1], d[0]) / RAD;
        s = s.slice(e);
        if (o.arrow) own.opts.arrow = o.arrow;
        if (o.part) { part(o, put(now), put(p), parts, own); go("M", p); piece = [now, p]; settle(); now = p; continue; }
        const bend = (k) => (o[k] === true ? 30 : num(o[k])), out = o.out !== undefined ? num(o.out) : o["bend left"] ? way + bend("bend left") : o["bend right"] ? way - bend("bend right") : null, into = o.in !== undefined ? num(o.in) : o["bend left"] ? way + 180 - bend("bend left") : o["bend right"] ? way + 180 + bend("bend right") : null;
        if (out === null && into === null) { go("L", p); piece = [now, p]; } else { const r = far * 0.3915, u = (out ?? way) * RAD, v = (into ?? way + 180) * RAD, c1 = add(now, [Math.cos(u) * r, Math.sin(u) * r]), c2 = add(p, [Math.cos(v) * r, Math.sin(v) * r]); go("C", c1, c2, p); piece = [now, p, c1, c2]; }
        settle();
        now = p;
        continue;
      }
      if ((m = /^rectangle\s*/.exec(s))) {
        s = s.slice(m[0].length);
        const pre = /^(\+{0,2})\s*\(/.exec(s);
        if (!pre) wrong("A rectangle needs its other corner in brackets.");
        const [a, e] = inside(s, pre[0].length - 1), p = pre[1] ? add(now, coord(a)) : coord(a);
        s = s.slice(e);
        if (segs.at(-1)?.[0] === "M") segs.pop();
        go("M", now); go("L", [p[0], now[1]]); go("L", p); go("L", [now[0], p[1]]); segs.push(["Z"]);
        own.opts.closed = true; piece = [now, p]; now = p;
        continue;
      }
      if ((m = /^(circle|ellipse)\s*/.exec(s))) {
        s = s.slice(m[0].length);
        let rx = 1, ry = null;
        if (s[0] === "(" || s[0] === "[") { const br = s[0], [a, e] = inside(s, 0); s = s.slice(e); if (br === "[") { const o = style(options(plain(a))); rx = num(o.radius ?? o["x radius"] ?? 1); ry = o["y radius"] ? num(o["y radius"]) : null; } else { const t = plain(a).split(/\band\b/); rx = num(t[0]); ry = t[1] ? num(t[1]) : null; } }
        if (segs.at(-1)?.[0] === "M") segs.pop();
        const c = now, q = ry ?? rx, at = (x, y) => [c[0] + x, c[1] + y];
        go("M", at(rx, 0)); go("C", at(rx, q * K), at(rx * K, q), at(0, q)); go("C", at(-rx * K, q), at(-rx, q * K), at(-rx, 0)); go("C", at(-rx, -q * K), at(-rx * K, -q), at(0, -q)); go("C", at(rx * K, -q), at(rx, -q * K), at(rx, 0)); segs.push(["Z"]);
        own.opts.closed = true;
        if (Math.max(rx, q) <= 0.13) own.opts.solid = own.opts.fill;
        continue;
      }
      if ((m = /^arc\s*/.exec(s))) {
        s = s.slice(m[0].length);
        const br = s[0], [a, e] = inside(s, 0);
        s = s.slice(e);
        let from, to, r, ry;
        if (br === "[") { const o = style(options(plain(a))); from = num(o["start angle"] ?? 0); to = o["end angle"] !== undefined ? num(o["end angle"]) : from + num(o["delta angle"] ?? 90); r = num(o.radius ?? o["x radius"] ?? 1); ry = num(o["y radius"] ?? r); } else { const t = cut(plain(a), ":"); if (t.length !== 3) wrong("An arc is written (from:to:radius)."); from = num(t[0]); to = num(t[1]); const [p, q] = t[2].split(/\band\b/); r = num(p); ry = q ? num(q) : r; }
        const c = add(now, [r * Math.cos(from * RAD), ry * Math.sin(from * RAD)], -1), n = Math.max(1, Math.ceil(Math.abs(to - from) / 90)), step = ((to - from) / n) * RAD, k = (4 / 3) * Math.tan(step / 4);
        if (!segs.length) go("M", now);
        const begin = now;
        for (let i = 0, t = from * RAD; i < n; i++, t += step) { const u = t + step, p = [c[0] + r * Math.cos(u), c[1] + ry * Math.sin(u)]; go("C", add(now, [-r * Math.sin(t) * k, ry * Math.cos(t) * k]), add(p, [r * Math.sin(u) * k, -ry * Math.cos(u) * k]), p); now = p; }
        const mid = ((from + to) / 2) * RAD;
        piece = [begin, now, null, null]; piece = [add(c, [r * Math.cos(mid), ry * Math.sin(mid)]), add(c, [r * Math.cos(mid), ry * Math.sin(mid)])];
        continue;
      }
      if ((m = /^grid\s*(\[[^\]]*\])?\s*/.exec(s))) {
        s = s.slice(m[0].length);
        const [a, e] = inside(s, 0), p = coord(a), step = Math.max(0.1, num(style(options((m[1] ?? "").replace(/^\[|\]$/g, ""))).step ?? 1));
        s = s.slice(e); segs.pop(); own.opts.grid = true;
        for (let x = Math.ceil(Math.min(now[0], p[0]) / step) * step; x <= Math.max(now[0], p[0]) + 1e-9 && segs.length < 200; x += step) { go("M", [x, now[1]]); go("L", [x, p[1]]); }
        for (let y = Math.ceil(Math.min(now[1], p[1]) / step) * step; y <= Math.max(now[1], p[1]) + 1e-9 && segs.length < 400; y += step) { go("M", [now[0], y]); go("L", [p[0], y]); }
        continue;
      }
      if ((m = /^plot\s*/.exec(s))) {
        s = s.slice(m[0].length);
        let o = { ...base };
        if (s[0] === "[") { const [a, e] = inside(s, 0); o = { ...o, ...style(options(plain(a))) }; s = s.slice(e).trimStart(); }
        if (/^coordinates\b/.test(s)) { s = s.slice(11).trimStart(); const [a, e] = inside(s, 0); s = s.slice(e); let first = !segs.length; for (const [, p] of a.matchAll(/\(([^()]*)\)/g)) { now = coord(p); go(first ? "M" : "L", now); first = false; } continue; }
        if (s[0] !== "(") wrong("A plot needs its x and y in brackets.");
        const [a, e] = inside(s, 0), [x, y] = cut(a, ","), v = (typeof o.variable === "string" ? o.variable : "\\x").replace(/^\\/, ""), [lo, hi] = (typeof o.domain === "string" ? o.domain : "-5:5").split(":").map(num), n = 60;
        s = s.slice(e);
        for (let i = 0; i <= n; i++) { const own2 = new Map(macros).set(v, String(lo + ((hi - lo) * i) / n)), w = (t) => number(plain(t, own2).replace(/([\d.)]+)\s*r\)/g, "deg($1))")); let p; try { p = [w(x), w(y)]; } catch { continue; } go(i && segs.length ? "L" : "M", p); now = p; }
        continue;
      }
      if ((m = /^pic\b\s*/.exec(s))) { s = s.slice(m[0].length); let o = style([]); if (s[0] === "[") { const [a, e] = inside(s, 0); o = style(options(a)); s = s.slice(e).trimStart(); } const [a, e] = inside(s, 0); s = s.slice(e); angle(a, o); continue; }
      if ((m = /^coordinate\b\s*/.exec(s))) { s = s.slice(m[0].length); let o = style([]); if (s[0] === "[") { const [a, e] = inside(s, 0); o = style(options(plain(a))); s = s.slice(e).trimStart(); } if (s[0] === "(") { const [a, e] = inside(s, 0); points.set(a.trim(), put(/midway|pos|near/.test(text) ? along(o.pos) : now)); s = s.slice(e); } continue; }
      wrong(`"${s.slice(0, 24).split("\n")[0].trim()}" can't be read here.`);
    }
    if (segs.some(([k]) => k !== "M")) items.push(own);
    items.push(...parts);
  }

  /** \pic {angle = A--B--C}: the arc between two sides, or the corner of a right angle. */
  function angle(text, o) {
    const m = /^\s*(right angle|angle)\s*=\s*(.+?)--(.+?)--(.+?)\s*$/.exec(text);
    if (!m) return;
    const [a, b, c] = m.slice(2).map((p) => put(coord(p))), r = o["angle radius"] ? num(o["angle radius"]) : 0.6, one = Math.atan2(a[1] - b[1], a[0] - b[0]);
    let two = Math.atan2(c[1] - b[1], c[0] - b[0]);
    if (two < one) two += 2 * Math.PI;
    const on = (t, q = r) => [b[0] + q * Math.cos(t), b[1] + q * Math.sin(t)];
    const p = { type: "path", opts: { thin: false, mark: true }, at: steps, segs: [] };
    if (m[1] === "right angle") { const q = r * 0.55, u = on(one, q), v = on(two, q); p.segs = [["M", ...u], ["L", u[0] + v[0] - b[0], u[1] + v[1] - b[1]], ["L", ...v]]; } else { const n = 3, s = (two - one) / n, k = (4 / 3) * Math.tan(s / 4) * r; p.segs = [["M", ...on(one)]]; for (let i = 0; i < n; i++) { const t = one + i * s, u = t + s, A = on(t), B = on(u); p.segs.push(["C", A[0] - Math.sin(t) * k, A[1] + Math.cos(t) * k, B[0] + Math.sin(u) * k, B[1] - Math.cos(u) * k, ...B]); } }
    items.push(p);
    if (o.quoted) { const mid = (one + two) / 2, q = on(mid, r + 0.32); items.push({ type: "text", x: q[0], y: q[1], text: o.quoted, side: [0, 0], on: p, at: steps }); }
  }

  /** A circuit's part on the way from a to b. */
  function part(o, a, b, parts, own) {
    const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, u = [d[0] / l, d[1] / l], n = [-u[1], u[0]], half = Math.min(0.55, l * 0.35), at = (t, s = 0) => [(a[0] + b[0]) / 2 + u[0] * t + n[0] * s, (a[1] + b[1]) / 2 + u[1] * t + n[1] * s];
    const add2 = (segs, opts = {}) => parts.push({ type: "path", segs, opts: { part: true, ...opts }, at: steps }), kind = o.part;
    const lead = /^battery|^V|vsource/.test(kind) ? 0.1 : /^C$|capacitor/.test(kind) ? 0.09 : /lamp|bulb|meter/.test(kind) ? 0.32 : /switch|spst/.test(kind) ? 0.35 : kind === "short" ? 0 : half;
    add2([["M", ...a], ["L", ...at(-lead)]]); add2([["M", ...at(lead)], ["L", ...b]]);
    if (/^R$|resistor/.test(kind)) { const s = [["M", ...at(-half)]]; for (let i = 0; i < 6; i++) s.push(["L", ...at(-half + (half * 2 * (i + 0.5)) / 6, i % 2 ? -0.16 : 0.16)]); s.push(["L", ...at(half)]); add2(s, { thick: true }); }
    else if (/^L$|inductor/.test(kind)) { const s = [["M", ...at(-half)]], w = half / 2; for (let i = 0; i < 4; i++) { const f = -half + i * w; s.push(["C", ...at(f, 0.3), ...at(f + w, 0.3), ...at(f + w)]); } add2(s, { thick: true }); }
    else if (/^battery|^V|vsource/.test(kind)) { add2([["M", ...at(-0.1, -0.16)], ["L", ...at(-0.1, 0.16)]], { thick: true }); add2([["M", ...at(0.1, -0.32)], ["L", ...at(0.1, 0.32)]], { thick: true }); }
    else if (/^C$|capacitor/.test(kind)) for (const t of [-0.09, 0.09]) add2([["M", ...at(t, -0.28)], ["L", ...at(t, 0.28)]], { thick: true });
    else if (/lamp|bulb|meter/.test(kind)) { add2(round(at(0), 0.32, 0.32), { closed: true, fill: true }); if (/lamp|bulb/.test(kind)) for (const s of [1, -1]) add2([["M", ...at(-0.22, -0.22 * s)], ["L", ...at(0.22, 0.22 * s)]]); }
    else if (/switch|spst/.test(kind)) add2([["M", ...at(-0.35)], ["L", ...at(0.3, 0.3)]], { thick: true });
    if (o.name) { const q = at(0, 0.55), side = [n[0], n[1]].map((v) => Math.round(v)); parts.push({ type: "text", x: q[0], y: q[1], text: o.name, side: [side[0], 0], on: own, at: steps }); }
  }

  function loop(text) {
    const m = /^\\foreach\s*((?:\\\w+\s*\/?\s*)+)(?:\[[^\]]*\])?\s*in\s*/.exec(text);
    if (!m) wrong("This loop can't be read.");
    const names = m[1].match(/\\\w+/g).map((n) => n.slice(1));
    let rest = text.slice(m[0].length), list;
    if (rest[0] === "{") { const [a, e] = inside(rest, 0); list = a; rest = rest.slice(e).trim(); } else wrong("The list of a loop stands in braces.");
    let all = cut(list, ",").map((v) => v.trim());
    const dots = all.indexOf("...");
    if (dots > 0) { const a = num(all[dots - 1]), b = dots > 1 ? num(all[dots - 2]) : null, z = num(all[dots + 1] ?? all[dots - 1]), by = b === null ? Math.sign(z - a) || 1 : a - b, more = []; for (let v = a + by; by > 0 ? v <= z + 1e-9 : v >= z - 1e-9; v += by) { more.push(String(+v.toFixed(6))); if (more.length > MOST) break; } all = [...all.slice(0, dots), ...more, ...all.slice(dots + 2)]; }
    const body = rest[0] === "{" ? inside(rest, 0)[0] : `${rest};`, kept = new Map(macros);
    for (const v of all.slice(0, MOST)) { names.forEach((n, i) => { const part = v.split("/")[i] ?? v.split("/").at(-1); macros.set(n, part.trim()); }); for (const st of statements(body.split("\n"), () => {}, true)) one(st.text); }
    macros.clear(); for (const [k, v] of kept) macros.set(k, v);
  }

  function one(text) {
    if (++steps > MOST * 50 || items.length > MOST * 3) wrong("That is too much to draw.");
    let m;
    if ((m = /^\\begin\{scope\}\s*(\[[^]*\])?/.exec(text))) { const o = style(options(plain((m[1] ?? "").replace(/^\[|\]$/g, "")))); deep.push({ m: within(o), opts: options((m[1] ?? "").replace(/^\[|\]$/g, "")) }); return; }
    if (/^\\end\{scope\}/.test(text)) { if (deep.length > 1) deep.pop(); return; }
    if (/^\\(begin|end)\b/.test(text)) return;
    if ((m = /^\\pgfmath(?:setmacro|truncatemacro)\s*\{?\s*\\(\w+)\s*\}?\s*\{([^]*)\}\s*$/.exec(text))) { macros.set(m[1], String(num(m[2]))); return; }
    if ((m = /^\\(?:def\s*\\(\w+)|newcommand\s*\{?\s*\\(\w+)\s*\}?)\s*\{([^]*)\}\s*$/.exec(text))) { macros.set(m[1] ?? m[2], m[3].trim()); return; }
    if (/^\\foreach\b/.test(text)) return loop(text);
    m = /^\\(draw|filldraw|fill|path|node|coordinate|shade|pic)\b\s*/.exec(text);
    if (!m) { const name = /^\\(\w+)/.exec(text)?.[1]; wrong(name ? `There is no \\${name} here. Use \\draw, \\fill, \\node or \\coordinate.` : `"${text.slice(0, 30)}" isn't a statement. Every one starts with \\draw, \\fill, \\node or \\coordinate.`); }
    let s = text.slice(m[0].length), opts = [];
    if (s[0] === "[") { const [a, e] = inside(s, 0); opts = options(plain(a)); s = s.slice(e).trimStart(); }
    const o = style([...deep.flatMap((d) => d.opts.filter((x) => !/shift|rotate|scale/.test(x))), ...opts]);
    if (o.rotate || o.at || o.shift[0] || o.shift[1] || o.scale !== 1) { if (m[1] !== "node") { deep.push({ m: within(o), opts: [] }); try { return rest(); } finally { deep.pop(); } } }
    return rest();
    function rest() {
      if (m[1] === "coordinate") { const c = /^\(([^)]*)\)\s*at\s*/.exec(s); if (!c) { const only = /^\(([^)]*)\)/.exec(s); if (only) points.set(only[1].trim(), put([0, 0])); return; } const t = s.slice(c[0].length); const [a] = inside(t, 0); points.set(c[1].trim(), put(coord(a))); return; }
      if (m[1] === "pic") { const [a] = inside(s, s.indexOf("{")); return angle(a, o); }
      if (m[1] === "node") {
        let id = null, at = o.at && !o.of ? coord(o.at) : [0, 0];
        for (;;) { s = s.trimStart(); if (s[0] === "(") { const [a, e] = inside(s, 0); id = a.trim(); s = s.slice(e); } else if (/^at\b/.test(s)) { s = s.slice(2).trimStart(); const [a, e] = inside(s, 0); at = coord(a); s = s.slice(e); } else if (s[0] === "[") { const [a, e] = inside(s, 0); Object.assign(o, Object.fromEntries(Object.entries(style(options(plain(a)))).filter(([k, v]) => v !== null && k !== "pos" && !(Array.isArray(v) && !v.some(Boolean)) && !(k === "scale" && v === 1)))); s = s.slice(e); } else break; }
        if (o.of) { const b = boxes.get(o.of.trim()) ?? { w: 0, h: 0 }, far = o.gap ? num(o.gap) : 1; at = add(coord(o.of), [o.side[0] * (b.w / 2 + far * 0.6 + 0.3), o.side[1] * (b.h / 2 + far * 0.6 + 0.2)]); o.side = null; }
        const [t] = s[0] === "{" ? inside(s, 0) : [""];
        return node(t, add(at, o.shift), { ...o, id });
      }
      if (m[1] === "fill" || m[1] === "filldraw" || m[1] === "shade") o.fill = !/\bwhite\b/.test(opts[0] ?? "") || opts.length > 1;
      return path(s, { ...o, hidden: m[1] === "path" && !opts.some((x) => /draw|decorate/.test(x)) });
    }
  }

  // Everything in order; the first statement that fails is where the model goes on.
  const all = statements(lines, fix, done), marks = [];
  for (const st of all) {
    line = st.line; steps++;
    const had = items.length;
    try { one(st.text); for (const it of items.slice(had)) it.at = marks.length; marks.push(st.line); } catch (e) {
      items.length = had;
      if (!(e instanceof Wrong)) { if (!(e instanceof TypeError || e instanceof RangeError)) throw e; e = new Wrong("This statement can't be read."); }
      faults.push({ line: st.line, say: e.message });
      if (!done) break;
    }
  }
  if (half !== null) lines.push(half);
  return { code: lines.join("\n"), faults, items };
}
