// Molecules, drawn as chemists draw them. The model only writes their names: it gets most structures wrong.
// They come from a table of common ones, or from PubChem when the web is on; a name that's in neither isn't
// drawn, because a wrong molecule is worse than none.
//
// Code: one molecule a line. The model writes "Aspirin", fill() makes that "Aspirin: CC(=O)Oc1ccccc1C(=O)O",
// and that's what is kept and drawn. Where the atoms stand may follow, |x,y;x,y;…|, as chemists' files do.

import { NAME, SMALL, THIN, WORDS } from "../kit/look.mjs";
import { fit, widthOf, wrap } from "../kit/text.mjs";
import { layout } from "./layout.mjs";
import { find } from "./lookup.mjs";
import { formula, parse } from "./smiles.mjs";

const BOND = 28, APART = 4, CLEAR = 8, BETWEEN = 40, MOST = 6, LONG = 2; // LONG: how much longer a bond may get
const CHEMICAL = /^[A-Z][A-Za-z0-9()+-]*$/;

const tidy = (l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").replace(/[`*_"“”]/g, "").replace(/\s*(?:\([^)]*\)|[-–—]\s.*)$/, "").replace(/[.,;]+$/, "").trim();
/** A line's name and its structure, if that's there. What follows a colon is only believed if it reads as SMILES. */
function parts(line) {
  const m = /^(.*?)\s*:\s+(\S+)(?:\s+\|([-\d.,;]+)\|)?$/.exec(line.trim());
  if (m) { try { const mol = parse(m[2]), at = m[3]?.split(";").map((p) => p.split(",").map(Number)); return { name: m[1].trim(), smiles: m[2], mol, ...(at?.length === mol.atoms.length && { given: at }) }; } catch { return { name: tidy(m[1]) }; } }
  return { name: tidy(line.replace(/:.*$/, "")) };
}

const RAD = Math.PI / 180;
/** Where the hydrogens stand round a lone atom, by how many: water is bent, methane a cross. */
const ROUND = { 1: [0], 2: [217.75, 322.25], 3: [90, 210, 330], 4: [90, 180, 270, 0] };
/** One atom with only hydrogens on it is nothing to see as "H2O": there they're atoms too, with bonds. */
function opened(mol) {
  const [a] = mol.atoms;
  if (mol.atoms.length !== 1 || !ROUND[a.h]) return null;
  const turns = ROUND[a.h];
  return { mol: { ...mol, open: true, atoms: [{ ...a, h: 0 }, ...turns.map(() => ({ el: "H", h: 0, charge: 0 }))], bonds: turns.map((_, i) => ({ a: 0, b: i + 1, order: 1 })) }, at: [[0, 0], ...turns.map((t) => [Math.cos(t * RAD) * 1.1, Math.sin(t * RAD) * 1.1])], rings: [], stereo: [] };
}

/** A formula in the order chemists write it: H2SO4 and NaCl, where a catalogue has H2O4S and ClNa. */
const FIRST = ["K", "Na", "Li", "Ba", "Sr", "Ca", "Mg", "Al", "Zn", "Mn", "Fe", "Ni", "Cu", "Ag", "Pb", "Hg", "Si", "B", "H", "P", "C", "S", "I", "Br", "N", "Cl", "O", "F"], METALS = 16;
function written(f) {
  const parts = [...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].map(([all, el]) => [el, all]), has = (el) => parts.some(([e]) => e === el), at = (el) => (FIRST.indexOf(el) + 1 || 99);
  if (parts.map(([, all]) => all).join("") !== f || (has("C") && !parts.some(([el]) => at(el) <= METALS))) return f;
  if (parts.length === 2 && has("H") && (has("N") || has("P"))) return parts.sort(([a]) => (a === "H" ? 1 : -1)).map(([, all]) => all).join("");
  if (/^HNaO$|^HKO$|^HLiO$/.test(f)) return f.replace(/^H(Na|K|Li)O$/, "$1OH");
  return parts.sort(([a], [b]) => at(a) - at(b)).map(([, all]) => all).join("");
}

const known = new Map(); // a line -> what's in it: laying one out takes a moment
function molecule(line) {
  if (!known.has(line)) { if (known.size > 200) known.clear(); const p = parts(line); known.set(line, p.mol ? { ...p, ...(opened(p.mol) ?? layout(p.mol)), ...(p.given && { at: p.given, stereo: [] }), formula: written(formula(p.mol)) } : p); }
  return known.get(line);
}

function read(code, { done = true } = {}) {
  const lines = code.split("\n"), faults = [], model = [], seen = new Set();
  lines.forEach((l, line) => {
    if (!l.trim() || /^\s*(```|#)/.test(l) || (!done && line === lines.length - 1)) return;
    // Two on one line are two lines' worth: they can't be split here without moving the others.
    const m = molecule(lookedUp(l));
    if (!m.name || seen.has(m.name.toLowerCase())) return;
    seen.add(m.name.toLowerCase());
    if (CHEMICAL.test(m.name) && /\d/.test(m.name) && /[A-Z].*[A-Z]|\d.*\d/.test(m.name) && !m.mol) return void faults.push({ line, say: `${m.name} is a formula, and many molecules can share one. Write the common name.` });
    if (m.name.split(/\s+/).length > 6) return void faults.push({ line, say: "That is a sentence. Write only the name of the molecule." });
    if (done && !m.mol) return void faults.push({ line, say: `There is no structure for ${m.name} here. Write its SMILES behind the name, as in Ethanol: CCO`, hides: true });
    if (model.length < MOST) model.push(m);
  });
  const shown = model.filter((m) => m.mol);
  return { code, model: shown, faults: done || shown.length ? faults : faults.slice(0, 1), empty: !shown.length };
}

/** A name alone gets its structure from the table of names (names.json). One that isn't there is said, never made up. */
const lookedUp = (l) => { const p = parts(l), had = !p.mol && p.name && find(p.name); return had ? `${had.label}: ${had.smiles}${had.at ? ` ${had.at}` : ""}` : l; };

const sub = (t) => t.replace(/(\d+)/g, "$_{$1}$");
const f = (n) => +n.toFixed(2);

/** One molecule at (0, 0): its shapes, and how big they are. */
function drawn(m, id, k) {
  const { atoms, bonds } = m.mol, at = m.at.map(([x, y]) => [x * BOND * k, -y * BOND * k]), out = [];
  const near = atoms.map(() => []);
  bonds.forEach((b) => { near[b.a].push(b.b); near[b.b].push(b.a); });
  // Something like O=C=O lies flat, with its carbon written out.
  if (atoms.length === 3 && Math.abs((at[1][0] - at[0][0]) * (at[2][1] - at[0][1]) - (at[1][1] - at[0][1]) * (at[2][0] - at[0][0])) < 1) { const far = (i) => Math.hypot(at[i][0] - at[0][0], at[i][1] - at[0][1]) * (i && (at[i][0] - at[0][0]) < 0 ? -1 : 1); at.splice(0, 3, ...[0, 1, 2].map((i) => [far(i), 0])); }
  const flat = (i) => near[i].length === 2 && bonds.filter((b) => (b.a === i || b.b === i) && b.order === 2).length === 2;
  const words = atoms.map((a, i) => (a.el !== "C" || m.mol.open || a.charge || a.iso || !near[i].length || flat(i) ? a : null));
  const inRing = new Map();
  m.rings.forEach((r) => r.forEach((a, i) => { const b = r[(i + 1) % r.length], key = a < b ? `${a}-${b}` : `${b}-${a}`, had = inRing.get(key); if (!had || r.length <= had.length) inRing.set(key, r); }));
  const stereo = new Map(m.stereo.filter((s) => s.to !== null).map((s) => [`${s.from}-${s.to}`, s]));
  // Bond after bond, the way it's drawn by hand: outward from the first atom.
  const order = new Map([[0, 0]]), queue = [0];
  while (queue.length) { const a = queue.shift(); for (const b of near[a]) if (!order.has(b)) { order.set(b, order.get(a) + 1); queue.push(b); } }
  bonds.forEach((b, n) => {
    const [ax, ay] = at[b.a], [bx, by] = at[b.b], l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l;
    const s = words[b.a] ? CLEAR : 0, e = words[b.b] ? CLEAR : 0, x1 = ax + ux * s, y1 = ay + uy * s, x2 = bx - ux * e, y2 = by - uy * e, nx = -uy, ny = ux;
    const after = Math.min(700, 34 * Math.min(order.get(b.a) ?? 0, order.get(b.b) ?? 0));
    const line = (key, o, c = 0) => out.push({ type: "path", id: `${id}b:${n}${key}`, d: `M${f(x1 + nx * o + ux * c)} ${f(y1 + ny * o + uy * c)}L${f(x2 + nx * o - ux * c)} ${f(y2 + ny * o - uy * c)}`, width: THIN, ink: "ink", grow: true, after, group: id });
    const w = stereo.get(`${b.a}-${b.b}`) ?? stereo.get(`${b.b}-${b.a}`);
    if (w && b.order === 1) {
      const [fx, fy, tx, ty] = w.from === b.a ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
      if (w.up) out.push({ type: "path", id: `${id}b:${n}`, d: `M${f(fx)} ${f(fy)}L${f(tx + nx * 3.2)} ${f(ty + ny * 3.2)}L${f(tx - nx * 3.2)} ${f(ty - ny * 3.2)}Z`, fill: "ink", after, group: id });
      else for (let i = 1; i <= 6; i++) { const t = i / 6, half = 3.2 * t, px = fx + (tx - fx) * t, py = fy + (ty - fy) * t; out.push({ type: "line", id: `${id}b:${n}:${i}`, x1: px + nx * half, y1: py + ny * half, x2: px - nx * half, y2: py - ny * half, width: 1.1, ink: "ink", after, group: id }); }
      return;
    }
    if (b.order === 3) { line("", 0); line("+", APART); line("-", -APART); return; }
    if (b.order !== 2) return line("", 0);
    const ring = inRing.get(b.a < b.b ? `${b.a}-${b.b}` : `${b.b}-${b.a}`);
    if (ring) {
      const cx = ring.reduce((t, i) => t + at[i][0], 0) / ring.length, cy = ring.reduce((t, i) => t + at[i][1], 0) / ring.length, side = (cx - ax) * nx + (cy - ay) * ny > 0 ? 1 : -1;
      line("", 0);
      return line("=", APART * side, words[b.a] || words[b.b] ? 1 : APART * 0.75);
    }
    // At a chain's end it stands on both sides of the middle, inside a chain beside it.
    if (near[b.a].length === 1 || near[b.b].length === 1 || words[b.a] || words[b.b]) { line("", APART / 2); line("=", -APART / 2); return; }
    const others = [...near[b.a].filter((i) => i !== b.b), ...near[b.b].filter((i) => i !== b.a)], lean = others.reduce((t, i) => t + Math.sign((at[i][0] - ax) * nx + (at[i][1] - ay) * ny), 0);
    line("", 0);
    line("=", APART * (lean < 0 ? -1 : 1), APART * 0.75);
  });
  let left = Infinity, right = -Infinity, top = Infinity, low = -Infinity;
  const reach = (x, y, rx = 0, ry = 0) => { left = Math.min(left, x - rx); right = Math.max(right, x + rx); top = Math.min(top, y - ry); low = Math.max(low, y + ry); };
  at.forEach(([x, y]) => reach(x, y, 2, 2));
  words.forEach((a, i) => {
    if (!a) return;
    const [x, y] = at[i], own = widthOf(a.el, WORDS) / 2, h = a.h ? `H${a.h > 1 ? `$_{${a.h}}$` : ""}` : "", hw = a.h ? widthOf("H", WORDS) + (a.h > 1 ? widthOf(String(a.h), WORDS * 0.72) : 0) : 0;
    // Its hydrogens go to the side where nothing else is.
    const lean = near[i].reduce((t, j) => t + at[j][0] - x, 0), turned = h && (lean > 1 || (!near[i].length && a.el !== "C" && a.el !== "N" && a.el !== "P"));
    const sides = near[i].map((j) => at[j][0] - x), between = h && near[i].length > 1 && Math.min(...sides) < -6 && Math.max(...sides) > 6;
    if (between) { // no room on either side: over it or under it
      const up = near[i].reduce((t, j) => t + at[j][1] - y, 0) > 0 ? -1 : 1;
      const time = Math.min(740, 34 * (order.get(i) ?? 0) + 40);
      out.push({ type: "text", id: `${id}a:${i}`, x, y, text: a.el + (a.charge ? `$^{${a.charge > 0 ? "+" : "−"}}$` : ""), size: WORDS, ink: "ink", after: time, group: id }, { type: "text", id: `${id}a:${i}h`, x, y: y + up * 13, text: h, size: WORDS, ink: "ink", after: time, group: id });
      return reach(x, y + up * 7, own + 4, 15);
    }
    const charge = a.charge ? `$^{${Math.abs(a.charge) > 1 ? Math.abs(a.charge) : ""}${a.charge > 0 ? "+" : "−"}}$` : "", more = charge ? 9 : 0, iso = a.iso ? `$^{${a.iso}}$` : "";
    out.push({ type: "text", id: `${id}a:${i}`, x: turned ? x + own : x - own, y, text: turned ? `${h}${iso}${a.el}${charge}` : `${iso}${a.el}${h}${charge}`, size: WORDS, ink: "ink", anchor: turned && !charge ? "end" : turned ? "end" : "start", after: Math.min(740, 34 * (order.get(i) ?? 0) + 40), group: id });
    if (turned) reach(x - hw / 2, y, own + hw / 2 + 1, 8); else reach(x + (hw + more) / 2, y, own + (hw + more) / 2 + 1, 8);
  });
  return { out, left, top, w: right - left, h: low - top };
}

const shift = (s, dx, dy) => {
  if (s.type === "text") return { ...s, x: s.x + dx, y: s.y + dy };
  if (s.type === "line") return { ...s, x1: s.x1 + dx, y1: s.y1 + dy, x2: s.x2 + dx, y2: s.y2 + dy };
  let i = 0;
  return { ...s, d: s.d.replace(/-?\d+(?:\.\d+)?/g, (n) => f(+n + (i++ % 2 ? dy : dx))) };
};

/** Side by side, as many in a row as there's room for, all at one scale so they can be compared. */
function shapes(model, { width, tall }) {
  if (!model.length) return { height: 0, shapes: [], says: "" };
  const widest = Math.max(...model.map((m) => { const xs = m.at.map((p) => p[0]); return Math.max(...xs) - Math.min(...xs); })) * BOND + 40, deep = Math.max(...model.map((m) => { const ys = m.at.map((p) => p[1]); return Math.max(...ys) - Math.min(...ys); })) * BOND;
  // With room to fill, the bonds get longer, not the letters.
  const total = model.reduce((t, m) => { const xs = m.at.map((p) => p[0]); return t + (Math.max(...xs) - Math.min(...xs)) * BOND; }, 0), free = width - model.length * 60 - (model.length - 1) * BETWEEN;
  const k = tall ? Math.max(Math.min(1, width / widest), Math.min(LONG, free / (total || 1), (tall - 90) / (deep || 1))) : Math.min(1, width / widest);
  const out = [], rows = [[]];
  let x = 0;
  for (const [i, m] of model.entries()) {
    const d = drawn(m, `m${i}`, k), name = wrap(m.name, Math.max(d.w, Math.min(150, width)), NAME, 500).map((t) => fit(t, width, NAME, 500)), wide = Math.max(d.w, ...name.map((t) => widthOf(t, NAME, 500)), widthOf(m.formula, SMALL));
    if (x && x + wide > width) { rows.push([]); x = 0; }
    rows.at(-1).push({ d, name, wide, x, m, i });
    x += wide + BETWEEN;
  }
  let y = 4;
  for (const row of rows) {
    const h = Math.max(...row.map((r) => r.d.h));
    for (const { d, name, wide, x: x0, m, i } of row) {
      const mid = x0 + wide / 2;
      out.push({ type: "rect", id: `hit:${i}`, x: x0, y, w: wide, h: h + 40, group: `m${i}` });
      out.push(...d.out.map((s) => shift(s, mid - d.w / 2 - d.left, y + (h - d.h) / 2 - d.top)));
      name.forEach((t, n) => out.push({ type: "text", id: `m${i}n:${n}`, x: mid, y: y + h + 24 + n * 17, text: t, size: NAME, weight: 500, ink: "ink", group: `m${i}` }));
      out.push({ type: "text", id: `m${i}f`, x: mid, y: y + h + 24 + name.length * 17, text: sub(m.formula), size: SMALL, ink: "soft", group: `m${i}` });
    }
    y += h + 34 + Math.max(...row.map((r) => r.name.length)) * 17 + (row === rows.at(-1) ? 0 : 28);
  }
  return { height: y, wide: Math.max(...rows.map((r) => r.at(-1).x + r.at(-1).wide)), shapes: out, groups: model.length > 1 ? model.map((_, i) => `m${i}`) : [], says: model.map((m) => `${m.name}, ${m.formula}`).join("; ") };
}

export default {
  name: "molecule",
  about: "what one or more chemical compounds look like: their structure",
  words: ["chemical", "structure", "compound", "chemistry", "smiles", "drug", "formula"],
  lang: "text",
  card: `You name the molecules that are shown inside a chat answer. The app looks up their structures and draws them.
- Write the common English name of each molecule on a line of its own, and nothing else: no formula, no explanation, no numbering.
- Only the ones that were asked about, six at most.`,
  opening: "",
  temperature: 0,
  note: (text) => `# ${text}`,
  read, shapes,
  aside: true,
  moves: false,
};
