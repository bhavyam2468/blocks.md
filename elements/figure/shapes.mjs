// What a figure looks like: scaled as a whole to fit its place, while words and lines keep the app's sizes.
// Arrows are what it's about and drawn in ink; bodies are quiet; helper lines are quieter. All forces look
// alike: their letters tell them apart.

import { label, labelWidth, plain } from "../kit/label.mjs";
import { AREA, HAIR, LINE, NEAR, THIN, WORDS } from "../kit/look.mjs";

const WIDE = 480, HIGH = 320, BIG = 74; // px, and px for a centimetre at most
const f = (n) => +n.toFixed(2);

function look(o) {
  if (o.arrow && (o.dash || o.thin)) return { ink: "soft", width: THIN, dash: o.dash && "dash", arrow: o.arrow };
  if (o.arrow) return { ink: "hot", width: LINE, arrow: o.arrow };
  if (o.dash) return { ink: "faint", width: HAIR, dash: "dash" };
  if (o.grid) return { ink: "hair", width: HAIR };
  if (o.thin) return { ink: "faint", width: HAIR };
  if (o.solid) return { fill: "ink" };
  if (o.closed || o.fill) return { ink: "soft", width: THIN, fill: o.fill ? AREA + 0.02 : undefined };
  return { ink: o.thick ? "ink" : "soft", width: THIN, arrow: o.arrow };
}
/** A straight line as a spring. */
function coil([, ax, ay], [, bx, by]) {
  const l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l, n = 9, end = Math.min(0.25, l * 0.12), out = [["M", ax, ay], ["L", ax + ux * end, ay + uy * end]];
  for (let i = 0; i < n; i++) { const t = end + ((l - 2 * end) * (i + 0.5)) / n, s = i % 2 ? -0.18 : 0.18; out.push(["L", ax + ux * t - uy * s, ay + uy * t + ux * s]); }
  return [...out, ["L", bx - ux * end, by - uy * end], ["L", bx, by]];
}

export function shapes({ items }, { width, tall }) {
  const paths = items.filter((i) => i.type === "path").map((p) => (p.opts.coil && p.segs.length === 2 ? { ...p, segs: coil(...p.segs), opts: { ...p.opts, thick: true } } : p)), texts = items.filter((i) => i.type === "text");
  if (!paths.length && !texts.length) return { height: 0, shapes: [], says: "" };
  const xs = [], ys = [];
  for (const p of paths) for (const [, ...n] of p.segs) n.forEach((v, i) => (i % 2 ? ys : xs).push(v));
  for (const t of texts) { xs.push(t.x); ys.push(t.y); }
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], W = Math.min(tall ? 1400 : WIDE, width), H = tall ? tall - 8 : HIGH;

  // Labels take their own room whatever the scale, so the scale that fits is found by trying.
  let k = Math.min(tall ? 200 : BIG, (W - 16) / (x1 - x0 || 1), (H - 16) / (y1 - y0 || 1)), placed, box;
  for (let n = 0; n < 7; n++) {
    placed = put(texts, k);
    box = [x0 * k, -y1 * k, x1 * k, -y0 * k];
    for (const p of placed) box = [Math.min(box[0], p.x - p.w / 2), Math.min(box[1], p.y - 9), Math.max(box[2], p.x + p.w / 2), Math.max(box[3], p.y + 9)];
    const over = Math.max((box[2] - box[0] + 8) / W, (box[3] - box[1] + 8) / H);
    if (over <= 1) break;
    k *= Math.max(0.6, 0.985 / over);
  }
  const dx = 4 - box[0], dy = 4 - box[1], X = (x) => f(x * k + dx), Y = (y) => f(-y * k + dy);

  /** Every label beside its thing, moved round it when another one is there. */
  function put(all, k) {
    const taken = [], lines = paths.filter((p) => !p.opts.thin).flatMap((p) => p.segs.flatMap((s, i) => (s[0] === "L" ? [[p.segs[i - 1].slice(-2), s.slice(-2)]] : s[0] === "Z" ? [[p.segs[i - 1].slice(-2), p.segs[0].slice(-2)]] : [])));
    const free = (x, y, w) => { const b = [x - w / 2 - 2, y - 9, x + w / 2 + 2, y + 9]; return !taken.some((t) => b[0] < t[2] && t[0] < b[2] && b[1] < t[3] && t[1] < b[3]); };
    const crossed = (x, y, w) => lines.some(([a, b]) => { for (let t = 0; t <= 1; t += 0.1) { const px = (a[0] + (b[0] - a[0]) * t) * k, py = -(a[1] + (b[1] - a[1]) * t) * k; if (Math.abs(px - x) < w / 2 && Math.abs(py - y) < 7) return true; } return false; });
    return all.map((t) => {
      const w = labelWidth(label(t.text), WORDS), [sx, sy] = t.side, at = ([a, b], far = 0) => [t.x * k + a * (w / 2 + NEAR + far), -t.y * k - b * (9 + NEAR * 0.7 + far)];
      let spot = at([sx, sy]);
      const loose = sx || sy ? [[sx, sy], [sx, -sy || 1], [-sx || 1, sy], [-sx, -sy], [sx || 1, sy || 1], [sx || -1, sy || -1]] : [[0, 0], [0, 0.6], [0, -0.6], [1, 0], [-1, 0], [1, 1], [-1, -1]];
      const good = loose.map((s) => at(s)).find((p) => free(...p, w) && !crossed(...p, w)) ?? loose.flatMap((s) => [at(s), at(s, 14)]).find((p) => free(...p, w));
      if (good) spot = good;
      taken.push([spot[0] - w / 2 - 2, spot[1] - 9, spot[0] + w / 2 + 2, spot[1] + 9]);
      return { ...t, x: spot[0], y: spot[1], w, over: crossed(...spot, w) };
    });
  }

  const out = [], groups = [], group = new Map();
  for (const p of paths) if (p.opts.arrow && !p.opts.dash) { const g = `g${group.size}`; group.set(p.source ?? p, g); groups.push(g); }
  /** The arrow a label belongs to: the one it was written on, or whose tip it stands at. */
  const of = (t) => { for (const [p, g] of group) if (p === t.on || (t.on && p.segs === t.on.segs)) return g; for (const [p, g] of group) { const e = p.segs.at(-1).slice(-2); if (Math.hypot(e[0] - t.x, e[1] - t.y) < 0.5) return g; } return undefined; };
  const count = new Map(), id = (at) => { const n = count.get(at) ?? 0; count.set(at, n + 1); return `${at}:${n}`; };
  const wait = (at) => Math.min(900, at * 55);
  const rank = (p) => (p.opts.arrow && !p.opts.dash ? 2 : p.opts.dash || p.opts.thin ? 0 : 1);
  for (const p of [...paths].sort((a, b) => rank(a) - rank(b))) {
    const l = look(p.opts), d = p.segs.map(([c, ...n]) => c + n.map((v, i) => (i % 2 ? Y(v) : X(v))).join(" ")).join(""), g = group.get(p);
    out.push({ type: "path", id: `p${id(p.at)}`, d, ...l, grow: !l.dash && !l.fill, after: wait(p.at), group: g });
    if (p.opts.solid) Object.assign(out.at(-1), { ink: undefined });
  }
  const raw = new Map(texts.map((t, i) => [i, t]));
  placed.forEach((t, i) => out.push({ type: "text", id: `t${id(`${t.at}`)}`, x: f(t.x + dx), y: f(t.y + dy), text: t.text, size: WORDS, ink: "ink", halo: t.over, after: wait(t.at) + 80, group: of(raw.get(i)) }));
  const names = [...new Set(texts.map((t) => plain(t.text)))];
  return { height: Math.ceil(box[3] - box[1] + 8), wide: Math.ceil(box[2] - box[0] + 8), shapes: out, groups, says: names.length ? `Drawing with ${names.slice(0, 12).join(", ")}` : "Drawing" };
}
