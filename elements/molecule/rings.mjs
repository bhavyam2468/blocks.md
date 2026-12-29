// The rings of a molecule, and where the atoms of one ring system stand: rings that share atoms are
// drawn as one rigid piece. Everything here is in bond lengths, y upwards.
//
//   rings(mol, near)          -> [[atom, …] in order round it]   the smallest set of them
//   systems(rings)            -> [{ atoms: Set, rings }]
//   place(system, near)       -> { at: Map atom -> [x, y], upright }   `upright`: not to be turned

const TAU = 2 * Math.PI;

export function rings({ atoms, bonds }, near) {
  const found = new Map();
  bonds.forEach((bond, skip) => {
    // the shortest way back round, without this bond
    const from = new Map([[bond.a, null]]), queue = [bond.a];
    for (let i = 0; i < queue.length && !from.has(bond.b); i++) for (const n of near[queue[i]]) if (n.i !== skip && !from.has(n.to)) { from.set(n.to, queue[i]); queue.push(n.to); }
    if (!from.has(bond.b)) return;
    const ring = [];
    for (let a = bond.b; a !== null; a = from.get(a)) ring.push(a);
    found.set([...ring].sort((x, y) => x - y).join(), ring);
  });
  // Only as many as are independent, the small ones first: each is a set of bonds, and one that's the
  // sum of others adds nothing.
  const index = new Map(bonds.map((b, i) => [key(b.a, b.b), i]));
  const basis = new Map(), kept = [];
  for (const ring of [...found.values()].sort((a, b) => a.length - b.length)) {
    let bits = ring.reduce((all, a, i) => all | (1n << BigInt(index.get(key(a, ring[(i + 1) % ring.length])))), 0n);
    while (bits) {
      const top = bits.toString(2).length;
      if (!basis.has(top)) { basis.set(top, bits); kept.push(ring); break; }
      bits ^= basis.get(top);
    }
  }
  return kept;
}
export const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export function systems(all) {
  const out = [];
  for (const ring of all) {
    const mine = { atoms: new Set(ring), rings: [ring] };
    for (let i = out.length - 1; i >= 0; i--) {
      if (!ring.some((a) => out[i].atoms.has(a))) continue;
      for (const a of out[i].atoms) mine.atoms.add(a);
      mine.rings.push(...out[i].rings);
      out.splice(i, 1);
    }
    out.push(mine);
  }
  return out;
}

export const sum = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const less = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const times = (a, k) => [a[0] * k, a[1] * k];
export const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const mean = (all) => times(all.reduce(sum, [0, 0]), 1 / (all.length || 1));
export const towards = (angle, long = 1) => [Math.cos(angle) * long, Math.sin(angle) * long];
export const angleOf = (v) => Math.atan2(v[1], v[0]);

/** The corners of a regular polygon from p to q, going round by `turn` (1: to the left). */
function polygon(p, q, n, turn) {
  const out = [p, q];
  let step = less(q, p);
  const c = Math.cos((turn * TAU) / n), s = Math.sin((turn * TAU) / n);
  while (out.length < n) {
    step = [step[0] * c - step[1] * s, step[0] * s + step[1] * c];
    out.push(sum(out.at(-1), step));
  }
  return out;
}

/** How badly new spots sit among those already taken. */
const crowding = (spots, at) => spots.reduce((n, p) => n + [...at.values()].reduce((m, q) => m + Math.max(0, 1 - apart(p, q)), 0), 0);

function ring(order, at) {
  const n = order.length, placed = order.map((a) => at.has(a));
  const count = placed.filter(Boolean).length;
  if (count === n) return false;
  if (!count) {
    const radius = 0.5 / Math.sin(Math.PI / n);
    order.forEach((a, i) => at.set(a, towards(Math.PI / 2 - (TAU * i) / n, radius)));
    return false;
  }
  if (count === 1) {
    // spiro: on the far side of the one they share
    const i = placed.indexOf(true), shared = at.get(order[i]), radius = 0.5 / Math.sin(Math.PI / n);
    const away = angleOf(less(shared, mean([...at.values()]))), centre = sum(shared, towards(away, radius));
    for (let k = 1; k < n; k++) at.set(order[(i + k) % n], sum(centre, towards(away + Math.PI + (TAU * k) / n, radius)));
    return false;
  }
  // the longest run of placed atoms round the ring
  let start = 0, length = 0;
  for (let i = 0; i < n; i++) {
    if (!placed[i] || placed[(i + n - 1) % n]) continue;
    let l = 1;
    while (placed[(i + l) % n]) l++;
    if (l > length) { start = i; length = l; }
  }
  const run = Array.from({ length: n }, (_, k) => order[(start + k) % n]);
  const have = run.slice(0, length).map((a) => at.get(a)), free = run.slice(length).filter((a) => !at.has(a));
  if (length >= 2) {
    // a regular polygon, if what's there already is part of one
    const fits = [1, -1].map((turn) => polygon(have[0], have[1], n, turn))
      .filter((p) => have.every((q, i) => apart(p[i], q) < 0.15))
      .sort((a, b) => crowding(a.slice(length), at) - crowding(b.slice(length), at))[0];
    if (fits) {
      run.forEach((a, i) => { if (!at.has(a)) at.set(a, fits[i]); });
      return false;
    }
  }
  // a bridge: what's left goes on a bow from one end of the run to the other
  const a = have.at(-1), b = have[0], middle = times(sum(a, b), 0.5), chord = less(b, a), wide = Math.hypot(...chord) || 1;
  let out = [-chord[1] / wide, chord[0] / wide];
  const centre = mean([...at.values()]);
  if ((middle[0] - centre[0]) * out[0] + (middle[1] - centre[1]) * out[1] < 0) out = times(out, -1);
  const high = Math.max(0.7, (free.length + 1 - wide) * 0.6);
  free.forEach((x, i) => {
    const t = (i + 1) / (free.length + 1);
    at.set(x, sum(sum(a, times(chord, t)), times(out, Math.sin(Math.PI * t) * high)));
  });
  return true;
}

/** Springs: bonds want to be one long, and atoms not too close. For cages, which no polygon draws. */
function relax(atoms, at, near) {
  for (let round = 0; round < 240; round++) {
    const move = new Map(atoms.map((a) => [a, [0, 0]]));
    for (const a of atoms) {
      for (const b of atoms) {
        if (a >= b) continue;
        const bonded = near[a].some((n) => n.to === b), d = apart(at.get(a), at.get(b)) || 0.01;
        if (!bonded && d >= 1.3) continue;
        const push = times(less(at.get(a), at.get(b)), ((bonded ? 1 : 1.3) - d) / d * (bonded ? 0.2 : 0.04));
        move.set(a, sum(move.get(a), push));
        move.set(b, less(move.get(b), push));
      }
    }
    for (const a of atoms) at.set(a, sum(at.get(a), move.get(a)));
  }
}

export function place(system, near) {
  const at = new Map(), left = [...system.rings];
  let bridged = false;
  // from the ring most others hang on
  const shares = (r, s) => r.filter((a) => s.includes(a)).length;
  left.sort((a, b) => left.filter((r) => shares(r, b)).length - left.filter((r) => shares(r, a)).length || b.length - a.length);
  bridged = ring(left.shift(), at) || bridged;
  while (left.length) {
    const taken = (r) => r.filter((a) => at.has(a)).length;
    // two shared corners settle a ring best; a whole bridge last
    const worth = (r) => (taken(r) === r.length ? 100 : taken(r) === 2 ? 3 : taken(r) === 3 ? 2 : taken(r) ? 1 : -1);
    left.sort((a, b) => worth(b) - worth(a) || a.length - b.length);
    bridged = ring(left.shift(), at) || bridged;
  }
  if (bridged) relax([...system.atoms], at, near);
  return at;
}
