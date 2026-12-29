// Ring systems that chemists draw one certain way, which regular polygons alone don't give. For now only
// the steroid skeleton, standing the way every textbook has it: ring A at the bottom left, D at the top
// right. Matched by shape alone, whatever the atoms and bonds are.
//
//   template(system, near) -> [{ at: Map atom -> [x, y], upright }]   every way of laying it on; [] if none

const H = Math.sqrt(3) / 2;
/** Corners of a hexagon standing on a point. */
const hexagon = (x, y) => [[x, y + 1], [x + H, y + 0.5], [x + H, y - 0.5], [x, y - 1], [x - H, y - 0.5], [x - H, y + 0.5]];

/** Points, and which of them are bonded: those one apart. */
function shape(points) {
  const list = [];
  for (const p of points) if (!list.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.1)) list.push(p);
  const near = list.map(() => new Set());
  list.forEach((p, i) => list.forEach((q, j) => { if (i !== j && Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - 1) < 0.1) near[i].add(j); }));
  return { points: list, near, bonds: near.reduce((n, s) => n + s.size, 0) / 2 };
}

const STEROID = shape([...hexagon(0, 0), ...hexagon(2 * H, 0), ...hexagon(3 * H, 1.5), [4 * H + 0.951, 2.309], [4 * H + 1.539, 1.5], [4 * H + 0.951, 0.691]]);

export function template({ atoms }, near) {
  const mine = [...atoms], t = STEROID;
  const inside = mine.map((a) => near[a].map((n) => n.to).filter((b) => atoms.has(b)));
  if (t.points.length !== mine.length || inside.reduce((n, l) => n + l.length, 0) / 2 !== t.bonds) return [];
  const index = new Map(mine.map((a, i) => [a, i]));
  // in the order they're bonded, so that each but the first has a placed neighbour to go by
  const order = [0];
  for (let i = 0; i < order.length; i++) for (const b of inside[order[i]]) if (!order.includes(index.get(b))) order.push(index.get(b));
  const spots = [], used = new Set();
  const go = (k) => {
    if (k === order.length) return true;
    const i = order[k];
    for (let p = 0; p < t.points.length; p++) {
      if (used.has(p) || t.near[p].size !== inside[i].length) continue;
      if (!inside[i].every((b) => spots[index.get(b)] === undefined || t.near[p].has(spots[index.get(b)]))) continue;
      spots[i] = p;
      used.add(p);
      if (go(k + 1)) return true;
      used.delete(p);
      spots[i] = undefined;
    }
    return false;
  };
  return go(0) ? [{ at: new Map(mine.map((a, i) => [a, t.points[spots[i]]])), upright: true }] : [];
}
