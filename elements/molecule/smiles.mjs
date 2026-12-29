// SMILES, the way chemists type a molecule on one line. Read here rather than by a library: the app has
// no build step, and the drawing needs what libraries keep to themselves (which way round a centre is,
// which side of a double bond).
//
//   parse(text) -> { atoms, bonds, doubles }, or throws with a sentence saying what's wrong
//     atoms    { el, h, charge, iso, chiral, order }   hydrogens aren't atoms: `h` counts them.
//              `order`: its neighbours as the text names them ("H" for its hydrogen), what @ and @@ go by
//     bonds    { a, b, order: 1 | 2 | 3 }               aromatic rings come out with their doubles placed
//     doubles  { bond, a, b, cis }                      `a` and `b`, one on each end, stand on the same side
//   formula(mol) -> "C9H8O4", in Hill's order, with its charge

const ORGANIC = /^(Cl|Br|B|C|N|O|P|S|F|I|b|c|n|o|p|s|\*)/;
const ELEMENTS = new Set("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu".split(" "));
/** The bonds an atom of each of these takes, hydrogens included. What isn't here isn't counted. */
const VALENCES = { H: [1], B: [3], C: [4], N: [3, 5], O: [2], F: [1], Si: [4], P: [3, 5], S: [2, 4, 6], Cl: [1, 3, 5, 7], Br: [1, 3, 5], I: [1, 3, 5, 7], Se: [2, 4, 6] };
const ORDER = { "-": 1, "=": 2, "#": 3, ":": 1.5, "/": 1, "\\": 1 };

/** How many bonds this atom can have. A charge moves it: N+ is like C, O- like F. */
function valences({ el, charge }) {
  const all = VALENCES[el];
  if (!all) return null;
  if (!charge) return all;
  if (el === "C") return [4 - Math.abs(charge)];
  if (el === "B") return [3 - charge];
  return all.map((v) => v + charge).filter((v) => v >= 0);
}

function bracket(text) {
  const m = /^\[(\d+)?([A-Z][a-z]?|[a-z][a-z]?|\*)(@{1,2})?(H\d?)?([+-]\d+|\++|-+)?(?::\d+)?\]/.exec(text);
  const aromatic = m && /^[a-z]/.test(m[2]), el = m && (aromatic ? m[2][0].toUpperCase() + m[2].slice(1) : m[2]);
  if (!m || !(ELEMENTS.has(el) || el === "*")) throw new Error(`${text.slice(0, text.indexOf("]") + 1 || 6)} isn't an atom.`);
  const c = m[5];
  return {
    length: m[0].length,
    atom: { el, aromatic, iso: m[1] ? +m[1] : 0, chiral: m[3] ?? null, h: m[4] ? +(m[4].slice(1) || 1) : 0, charge: !c ? 0 : /\d/.test(c) ? +c : (c[0] === "+" ? 1 : -1) * c.length },
  };
}

export function parse(text) {
  const atoms = [], bonds = [], stack = [], rings = new Map();
  let at = null, bond = null;
  const join = (a, b, sign, from) => {
    if (a === b || bonds.some((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a))) throw new Error("Two atoms are bonded twice.");
    const order = sign ? ORDER[sign] : atoms[a].aromatic && atoms[b].aromatic ? 1.5 : 1;
    bonds.push({ a, b, order, ...((sign === "/" || sign === "\\") && { mark: sign, from }) });
  };
  for (let i = 0; i < text.length;) {
    const c = text[i], rest = text.slice(i);
    let atom = null, m;
    if (c === "[") {
      const read = bracket(rest);
      atom = read.atom;
      i += read.length;
    } else if ((m = ORGANIC.exec(rest))) {
      const aromatic = /^[a-z]/.test(m[1]);
      atom = { el: aromatic ? m[1].toUpperCase() : m[1], aromatic, iso: 0, chiral: null, h: null, charge: 0 };
      i += m[1].length;
    }
    if (atom) {
      const id = atoms.push({ ...atom, order: [] }) - 1;
      if (at !== null) { join(at, id, bond, at); atoms[at].order.push(id); atoms[id].order.push(at); }
      if (atom.h && atom.chiral) atoms[id].order.push("H");
      at = id;
      bond = null;
    } else if (c in ORDER) {
      if (at === null || bond) throw new Error("A bond sign has no atom before it.");
      bond = c;
      i++;
    } else if ((m = /^(%\d\d|\d)/.exec(rest))) {
      if (at === null) throw new Error("A ring number has no atom before it.");
      const n = +m[1].replace("%", ""), open = rings.get(n);
      if (open) {
        join(open.atom, at, bond ?? open.bond, bond ? at : open.atom);
        atoms[open.atom].order[open.slot] = at;
        atoms[at].order.push(open.atom);
        rings.delete(n);
      } else rings.set(n, { atom: at, bond, slot: atoms[at].order.push(null) - 1 });
      bond = null;
      i += m[1].length;
    } else if (c === "(") {
      if (at === null) throw new Error("A branch has no atom before it.");
      stack.push(at);
      i++;
    } else if (c === ")") {
      if (!stack.length || bond) throw new Error("A bracket closes that wasn't opened.");
      at = stack.pop();
      i++;
    } else if (c === ".") {
      at = null;
      bond = null;
      i++;
    } else throw new Error(`${c} can't stand there.`);
  }
  if (!atoms.length) throw new Error("There are no atoms in it.");
  if (stack.length) throw new Error("A bracket is never closed.");
  if (rings.size) throw new Error(`Ring ${[...rings.keys()][0]} is never closed.`);
  if (bond) throw new Error("It ends in a bond.");

  const near = atoms.map(() => []);
  bonds.forEach((b, i) => { near[b.a].push({ to: b.b, i }); near[b.b].push({ to: b.a, i }); });
  place(atoms, bonds, near);
  hydrogens(atoms, bonds, near);
  return fold({ atoms, bonds, doubles: sides(bonds, near) });
}

/** Aromatic atoms that still have a bond free are paired off into double bonds. */
function place(atoms, bonds, near) {
  const aromatic = bonds.filter((b) => b.order === 1.5);
  atoms.forEach((a, i) => { if (a.aromatic && near[i].filter((n) => bonds[n.i].order === 1.5).length < 2) throw new Error("An aromatic atom (small letter) isn't in a ring."); });
  const wants = atoms.map((a, i) => {
    if (!a.aromatic) return false;
    const used = near[i].reduce((n, x) => n + Math.floor(bonds[x.i].order), 0) + (a.h ?? 0);
    const v = valences(a)?.[0];
    return v !== undefined && used < v;
  });
  const taken = atoms.map(() => false), chosen = new Set();
  const open = (i) => near[i].filter((n) => wants[n.to] && !taken[n.to] && bonds[n.i].order === 1.5);
  const pair = () => {
    // the atom with the fewest ways to go first: it settles most rings without going back
    let best = -1, ways = null;
    for (let i = 0; i < atoms.length; i++) {
      if (!wants[i] || taken[i]) continue;
      const mine = open(i);
      if (!ways || mine.length < ways.length) { best = i; ways = mine; }
    }
    if (best < 0) return true;
    for (const { to, i } of ways) {
      taken[best] = taken[to] = true;
      chosen.add(i);
      if (pair()) return true;
      taken[best] = taken[to] = false;
      chosen.delete(i);
    }
    return false;
  };
  if (!pair()) throw new Error("The aromatic ring can't be given its double bonds.");
  for (const b of aromatic) b.order = chosen.has(bonds.indexOf(b)) ? 2 : 1;
}

function hydrogens(atoms, bonds, near) {
  atoms.forEach((a, i) => {
    const used = near[i].reduce((n, x) => n + bonds[x.i].order, 0), v = valences(a);
    if (a.h === null) {
      // written bare: as many as fill it up
      const room = v?.find((x) => x >= used);
      a.h = room === undefined ? 0 : a.aromatic ? Math.max(0, v[0] - used) : room - used;
    }
    if (v && used + a.h > Math.max(...v)) throw new Error(`An atom of ${a.el} has more bonds than it can.`);
  });
}

/** Which two neighbours of each marked double bond stand on the same side. */
function sides(bonds, near) {
  const found = [];
  bonds.forEach((d, bond) => {
    if (d.order !== 2) return;
    const mark = (end, other) => near[end].map(({ to, i }) => ({ to, b: bonds[i] })).find((n) => n.to !== other && n.b.mark);
    const x = mark(d.a, d.b), y = mark(d.b, d.a);
    if (!x || !y) return;
    const sign = ({ b }, end) => (b.mark === "/" ? 1 : -1) * (b.from === end ? -1 : 1);
    found.push({ bond, a: x.to, b: y.to, cis: sign(x, d.a) === sign(y, d.b) });
  });
  return found;
}

/** Hydrogens written as atoms of their own are counted into their neighbour. */
function fold({ atoms, bonds, doubles }) {
  const gone = new Set();
  atoms.forEach((a, i) => {
    if (a.el !== "H" || a.iso || a.charge || a.order.length !== 1) return;
    const to = a.order[0];
    if (to === "H" || atoms[to].el === "H") return;
    gone.add(i);
    atoms[to].h++;
    atoms[to].order = atoms[to].order.map((n) => (n === i ? "H" : n));
  });
  if (!gone.size) return { atoms, bonds, doubles };
  // a side that was told by its hydrogen is told by the other neighbour, the other way round
  const other = (bond, end, not) => bonds.map((b) => (b.a === end ? b.b : b.b === end ? b.a : null)).find((n) => n !== null && n !== not && !gone.has(n) && n !== (bonds[bond].a === end ? bonds[bond].b : bonds[bond].a));
  const kept = doubles.map((d) => {
    const { a: left, b: right } = bonds[d.bond];
    let { a, b, cis } = d;
    if (gone.has(a)) { a = other(d.bond, left, a); cis = !cis; }
    if (gone.has(b)) { b = other(d.bond, right, b); cis = !cis; }
    return { bond: d.bond, a, b, cis };
  }).filter((d) => d.a !== undefined && d.b !== undefined);
  const to = new Map();
  atoms.forEach((_, i) => { if (!gone.has(i)) to.set(i, to.size); });
  const moved = new Map();
  const left = bonds.filter((b, i) => { if (gone.has(b.a) || gone.has(b.b)) return false; moved.set(i, moved.size); return true; });
  return {
    atoms: atoms.filter((_, i) => !gone.has(i)).map((a) => ({ ...a, order: a.order.map((n) => (n === "H" ? n : to.get(n))) })),
    bonds: left.map((b) => ({ ...b, a: to.get(b.a), b: to.get(b.b) })),
    doubles: kept.map((d) => ({ ...d, bond: moved.get(d.bond), a: to.get(d.a), b: to.get(d.b) })),
  };
}

export function formula({ atoms }) {
  const count = new Map();
  let charge = 0;
  for (const a of atoms) {
    count.set(a.el, (count.get(a.el) ?? 0) + 1);
    if (a.h) count.set("H", (count.get("H") ?? 0) + a.h);
    charge += a.charge;
  }
  const names = [...count.keys()].sort();
  if (count.has("C")) names.sort((a, b) => rank(a) - rank(b));
  const sign = charge ? `${charge > 0 ? "+" : "-"}${Math.abs(charge) > 1 ? Math.abs(charge) : ""}` : "";
  return names.map((n) => `${n}${count.get(n) > 1 ? count.get(n) : ""}`).join("") + sign;
}
const rank = (el) => (el === "C" ? 0 : el === "H" ? 1 : 2);
