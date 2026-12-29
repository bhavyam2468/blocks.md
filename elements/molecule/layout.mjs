// Where the atoms of a molecule stand, the way a textbook draws it: every bond as long as every other,
// chains in zigzag, rings regular, what hangs on them pointing away, and the whole turned to read well.
//
//   layout(mol) -> { at: [[x, y], …], rings, stereo }   in bond lengths, y upwards
//     stereo   [{ from, to, up }]: the bonds drawn as wedges (up: towards you) or dashes; `to` null is a
//              hydrogen that has to be written out to say it

import { rings as ringsOf, systems, place, sum, less, times, apart, mean, towards, angleOf } from "./rings.mjs";
import { template } from "./templates.mjs";

const TAU = 2 * Math.PI, DEG = Math.PI / 180;
/** Atoms of different bonds closer than this are on top of each other. */
const CLOSE = 0.6;

export function layout(mol) {
  const near = mol.atoms.map(() => []);
  mol.bonds.forEach((b, i) => { near[b.a].push({ to: b.b, i }); near[b.b].push({ to: b.a, i }); });
  const rings = ringsOf(mol, near);
  const ringBonds = new Set(rings.flatMap((r) => r.map((a, i) => pair(a, r[(i + 1) % r.length]))));
  const parts = pieces(mol, near).map((atoms) => part(mol, near, rings, ringBonds, atoms));
  // several parts (a salt): side by side
  const at = [];
  let edge = 0;
  for (const spots of parts) {
    const xs = [...spots.values()].map((p) => p[0]), ys = [...spots.values()].map((p) => p[1]);
    const shift = [edge - Math.min(...xs), -(Math.min(...ys) + Math.max(...ys)) / 2];
    for (const [a, p] of spots) at[a] = sum(p, shift);
    edge += Math.max(...xs) - Math.min(...xs) + 1.6;
  }
  return { at, rings, stereo: wedges(mol, near, rings, at) };
}
const pair = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

function pieces(mol, near) {
  const seen = new Set(), out = [];
  mol.atoms.forEach((_, i) => {
    if (seen.has(i)) return;
    const found = reach(near, i);
    for (const a of found) seen.add(a);
    out.push(found);
  });
  return out;
}
/** What can be got to from `start` without passing `not`. */
function reach(near, start, not) {
  const seen = new Set([start]), queue = [start];
  for (let i = 0; i < queue.length; i++) for (const { to } of near[queue[i]]) if (to !== not && !seen.has(to)) { seen.add(to); queue.push(to); }
  return queue;
}

/** A bond that's straight on: a triple one, or two doubles in a row. */
const straight = (mol, near, a) => near[a].length === 2 && (near[a].some((n) => mol.bonds[n.i].order === 3) || near[a].every((n) => mol.bonds[n.i].order === 2));

function part(mol, near, rings, ringBonds, atoms) {
  const mine = new Set(atoms);
  const all = systems(rings.filter((r) => mine.has(r[0])));
  const of = new Map(all.flatMap((s) => [...s.atoms].map((a) => [a, s])));
  // how far it goes on from a, coming from `not`: the longest way gets the zigzag
  const depth = (a, not, seen = new Set([not])) => {
    seen.add(a);
    return 1 + Math.max(0, ...near[a].filter((n) => !seen.has(n.to)).map((n) => depth(n.to, a, seen)));
  };

  const run = (first, spin) => {
    const at = new Map(), turn = new Map(), queue = [];
    let upright = false;
    const settle = (system, attach, spot, back) => {
      // a ring system comes as one piece: laid out by itself, then turned to meet the bond
      const own = system.lay ??= template(system, near)[0] ?? { at: place(system, near), upright: false };
      if (attach === null) {
        upright ||= own.upright;
        for (const [a, p] of own.at) { at.set(a, p); queue.push(a); }
        return;
      }
      const from = own.at.get(attach);
      const beside = near[attach].filter((n) => system.atoms.has(n.to)).map((n) => angleOf(less(own.at.get(n.to), from)));
      const out = gaps(beside)[0], rotate = back - (out.from + out.size / 2);
      const c = Math.cos(rotate), s = Math.sin(rotate);
      for (const [a, p] of own.at) {
        const d = less(p, from);
        at.set(a, sum(spot, [d[0] * c - d[1] * s, d[0] * s + d[1] * c]));
        queue.push(a);
      }
    };
    if (of.has(first)) settle(of.get(first), null);
    else { at.set(first, [0, 0]); queue.push(first); }

    for (let i = 0; i < queue.length; i++) {
      const a = queue[i], placed = near[a].filter((n) => at.has(n.to)).map((n) => angleOf(less(at.get(n.to), at.get(a))));
      const next = near[a].filter((n) => !at.has(n.to)).map((n) => n.to);
      if (!next.length) continue;
      next.sort((x, y) => depth(y, a) - depth(x, a));
      let angles;
      const mine = turn.get(a) ?? spin;
      if (!placed.length) angles = [[30], [30, 150], [90, 210, 330]][next.length - 1]?.map((d) => d * DEG) ?? next.map((_, k) => (TAU * k) / next.length);
      else if (placed.length === 1 && !of.has(a)) {
        const back = placed[0];
        if (straight(mol, near, a)) angles = [back + Math.PI];
        else if (next.length === 1) angles = [back + mine * 120 * DEG];
        else if (next.length === 2) angles = [back + mine * 120 * DEG, back - mine * 120 * DEG];
        else if (next.length === 3) angles = [back + mine * 90 * DEG, back + Math.PI, back - mine * 90 * DEG];
        // the chain goes straight through a crowded atom in zigzag: the first is where the longest goes
        else angles = next.map((_, k) => back + (TAU * (k + 1)) / (next.length + 1));
      } else {
        // in the widest room there is: one in its middle, two 60 degrees apart, more spread over it
        const room = gaps(placed)[0], middle = room.from + room.size / 2;
        const spread = Math.min(room.size / (next.length + 1), next.length === 2 ? 60 * DEG : TAU);
        angles = next.map((_, k) => middle + (k - (next.length - 1) / 2) * spread);
      }
      next.forEach((b, k) => {
        if (at.has(b)) return;
        const spot = sum(at.get(a), towards(angles[k]));
        // which way the chain bends next: the other way from how it got here
        const came = placed.length === 1 && !of.has(a) ? Math.sign(Math.sin(angles[k] - placed[0])) || mine : mine;
        turn.set(b, -came);
        if (of.has(b)) settle(of.get(b), b, spot, angles[k] + Math.PI);
        else { at.set(b, spot); queue.push(b); }
      });
    }
    geometry(mol, near, ringBonds, at);
    untangle(mol, near, ringBonds, at);
    geometry(mol, near, ringBonds, at);
    return { at, upright };
  };

  // start in the biggest ring system, or at the end of the longest chain
  const biggest = [...all].sort((a, b) => b.atoms.size - a.atoms.size)[0];
  let first = biggest ? Math.min(...biggest.atoms) : atoms[0], longest = 0;
  if (!biggest) for (const a of atoms) if (near[a].length === 1) { const d = depth(a, -1); if (d > longest) { longest = d; first = a; } }
  const drawn = run(first, 1);
  return drawn.upright ? drawn.at : turned(mol, near, rings, atoms, drawn.at);
}

/** The angles free between those taken, the widest first. */
function gaps(taken) {
  if (!taken.length) return [{ from: 0, size: TAU }];
  const sorted = taken.map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b);
  return sorted.map((from, i) => ({ from, size: (sorted[(i + 1) % sorted.length] - from + TAU) % TAU || TAU })).sort((a, b) => b.size - a.size);
}

/** Mirrors `moving` across the line through p and q. */
function mirror(at, moving, p, q) {
  const d = less(q, p), l = d[0] * d[0] + d[1] * d[1] || 1;
  for (const a of moving) {
    const v = less(at.get(a), p), t = (v[0] * d[0] + v[1] * d[1]) / l;
    at.set(a, sum(p, less(times(d, 2 * t), v)));
  }
}
const side = (p, q, x) => Math.sign((q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0]));

/** Puts each marked double bond's neighbours on the side the text says. */
function geometry(mol, near, ringBonds, at) {
  for (const { bond, a, b, cis } of mol.doubles) {
    const { a: left, b: right } = mol.bonds[bond];
    if (!at.has(left) || ringBonds.has(pair(left, right))) continue;
    const p = at.get(left), q = at.get(right);
    if ((side(p, q, at.get(a)) === side(p, q, at.get(b))) === cis) continue;
    mirror(at, reach(near, right, left).filter((x) => x !== right), p, q);
  }
}

/** How much is on top of what. */
function mess(mol, bonded, at, list) {
  let score = 0;
  for (let i = 0; i < list.length; i++) {
    const p = at.get(list[i]);
    for (let j = i + 1; j < list.length; j++) {
      const q = at.get(list[j]);
      if (Math.abs(p[0] - q[0]) > 1.4 || Math.abs(p[1] - q[1]) > 1.4 || bonded.has(pair(list[i], list[j]))) continue;
      const d = apart(p, q);
      if (d < CLOSE) score += 10 + (CLOSE - d) * 40;
      else if (d < 1.4) score += (1.4 - d) * 0.4;
    }
  }
  const lines = mol.bonds.filter((b) => at.has(b.a));
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const x = lines[i], y = lines[j];
    if (x.a === y.a || x.a === y.b || x.b === y.a || x.b === y.b) continue;
    const a = at.get(x.a), b = at.get(x.b), c = at.get(y.a), d = at.get(y.b);
    if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) score += 8;
  }
  return score;
}

/** Where two branches run into each other, one is flipped over its bond, or bent a little. */
function untangle(mol, near, ringBonds, at) {
  const list = [...at.keys()], bonded = new Set(mol.bonds.map((b) => pair(b.a, b.b)));
  const hinges = mol.bonds.filter((b) => at.has(b.a) && !ringBonds.has(pair(b.a, b.b))).map((b) => {
    const one = reach(near, b.b, b.a), other = reach(near, b.a, b.b);
    return one.length <= other.length ? { from: b.a, to: b.b, moving: one, double: b.order === 2 } : { from: b.b, to: b.a, moving: other, double: b.order === 2 };
  });
  let best = mess(mol, bonded, at, list);
  for (let round = 0; round < 6 && best >= 8; round++) {
    let better = false;
    for (const hinge of hinges) {
      const was = hinge.moving.map((a) => at.get(a));
      const tries = [
        () => mirror(at, hinge.moving, at.get(hinge.from), at.get(hinge.to)),
        ...[30, -30, 60, -60].map((d) => () => {
          const p = at.get(hinge.from), c = Math.cos(d * DEG), s = Math.sin(d * DEG);
          for (const a of hinge.moving) { const v = less(at.get(a), p); at.set(a, sum(p, [v[0] * c - v[1] * s, v[0] * s + v[1] * c])); }
        }),
      ];
      for (let k = 0; k < tries.length; k++) {
        tries[k]();
        // bending is worse than flipping: it spoils the angles
        const score = mess(mol, bonded, at, list) + (k ? 1 : 0.1);
        if (score < best - 0.5) { best = score; better = true; break; }
        hinge.moving.forEach((a, i) => at.set(a, was[i]));
      }
    }
    if (!better) break;
  }
}

/** Turned, and mirrored if that's better: wide rather than tall, bonds the way hexagons stand on a
 *  point, the bigger ring on the left, what isn't carbon up and to the right. */
function turned(mol, near, rings, atoms, at) {
  let best = null;
  for (const flip of [1, -1]) for (let step = 0; step < 24; step++) {
    const c = Math.cos((step * TAU) / 24), s = Math.sin((step * TAU) / 24);
    const spots = new Map(atoms.map((a) => { const [x, y] = at.get(a); return [a, [x * c - y * flip * s, x * s + y * flip * c]]; }));
    const xs = atoms.map((a) => spots.get(a)[0]), ys = atoms.map((a) => spots.get(a)[1]);
    const wide = Math.max(...xs) - Math.min(...xs), high = Math.max(...ys) - Math.min(...ys);
    let score = Math.min(wide, 14) * 0.6 - high;
    let neat = 0, count = 0;
    for (const b of mol.bonds) {
      if (!spots.has(b.a)) continue;
      const v = less(spots.get(b.b), spots.get(b.a)), deg = (((angleOf(v) / DEG) % 60) + 60) % 60;
      neat += Math.max(0, 1 - Math.abs(deg - 30) / 8);
      count++;
    }
    score += (neat / (count || 1)) * 3;
    const centre = mean([...spots.values()]);
    const hetero = atoms.filter((a) => mol.atoms[a].el !== "C").map((a) => less(spots.get(a), centre));
    if (hetero.length) { const m = mean(hetero); score += 0.25 * m[0] + 0.15 * m[1]; }
    // the last word, between ways that are otherwise alike: what comes first in the text stands left
    score -= 0.02 * spots.get(atoms[0])[0] - 0.005 * spots.get(atoms[0])[1];
    const mine = rings.filter((r) => spots.has(r[0]));
    for (const x of mine) for (const y of mine) if (x.length > y.length && x.some((a) => y.includes(a))) score += 0.2 * Math.sign(mean(y.map((a) => spots.get(a)))[0] - mean(x.map((a) => spots.get(a)))[0]);
    if (!best || score > best.score + 1e-6) best = { score, spots };
  }
  return best.spots;
}

/** Which bond at each marked centre is a wedge and which a dash. `order` is the text's order of its
 *  neighbours: seen from the first, the others go anticlockwise for @, clockwise for @@. */
function wedges(mol, near, rings, at) {
  const out = [], inRing = (a, b) => rings.some((r) => r.includes(a) && r.includes(b) && [1, r.length - 1].includes(Math.abs(r.indexOf(a) - r.indexOf(b))));
  mol.atoms.forEach((atom, i) => {
    if (!atom.chiral || atom.order.length !== 4) return;
    const real = atom.order.filter((n) => n !== "H");
    const free = real.filter((n) => !inRing(i, n) && !out.some((w) => w.from === n && w.to === i));
    const rank = (n) => (mol.atoms[n].chiral ? 4 : 0) + (near[n].length > 1 ? 1 : 0) + (mol.bonds[near[i].find((x) => x.to === n).i].order > 1 ? 8 : 0);
    let to = free.sort((a, b) => rank(a) - rank(b))[0];
    // where all its bonds are part of rings, its hydrogen is written out, if there's room for it
    let spot = null;
    if (to === undefined && atom.h === 1) {
      const room = gaps(real.map((n) => angleOf(less(at[n], at[i]))))[0];
      const tip = sum(at[i], towards(room.from + room.size / 2, 0.75));
      if (at.every((p, a) => a === i || apart(p, tip) > 0.55)) { to = null; spot = tip; }
    }
    if (to === undefined) to = real.filter((n) => mol.bonds[near[i].find((x) => x.to === n).i].order === 1).sort((a, b) => rank(a) - rank(b))[0];
    if (to === undefined) return;
    const marked = to === null ? "H" : to;
    const flat = (n) => (n === "H" ? (spot ? less(spot, at[i]) : times(real.reduce((v, m) => sum(v, less(at[m], at[i])), [0, 0]), -1)) : less(at[n], at[i]));
    const points = atom.order.map((n) => [...flat(n), n === marked ? 1 : 0]);
    const [p, q, r] = points.slice(1).map((v) => [v[0] - points[0][0], v[1] - points[0][1], v[2] - points[0][2]]);
    const volume = p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0]);
    if (Math.abs(volume) < 0.05) return;
    out.push({ from: i, to, ...(spot && { spot }), up: (volume < 0) === (atom.chiral === "@") });
  });
  return out;
}
