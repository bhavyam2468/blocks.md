// The sky as a drawing: sun, moon, cloud, part (sun behind a cloud), rain, snow, storm, fog, wind. One word on each
// line, side by side. A number is a weather code of the World Meteorological Organization, as most free weather APIs
// give it; "61 night" is the same after dark.

import { arc } from "../kit/draw.mjs";
import { THIN } from "../kit/look.mjs";

const SIZE = 84, GAP = 14, MOST = 7, NAMES = ["sun", "moon", "cloud", "part", "partnight", "rain", "snow", "storm", "fog", "wind"];
const CODES = (n) => (n === 0 ? "sun" : n <= 2 ? "part" : n === 3 ? "cloud" : n <= 48 ? "fog" : n <= 67 ? "rain" : n <= 77 ? "snow" : n <= 82 ? "rain" : n <= 86 ? "snow" : "storm");

function read(code, { done = false } = {}) {
  const faults = [], all = [];
  code.split("\n").forEach((l, line) => {
    const [word, when] = l.trim().toLowerCase().split(/\s+/);
    if (!word) return;
    let name = /^\d+$/.test(word) && +word < 100 ? CODES(+word) : word;
    if (when === "night") name = { sun: "moon", part: "partnight" }[name] ?? name;
    if (NAMES.includes(name)) all.push(name); else if (done) faults.push({ line, say: `There is no ${word}. There are: ${NAMES.join(", ")}, or a WMO weather code.`, hides: true });
  });
  if (all.length > MOST) faults.push({ line: MOST, say: `At most ${MOST} side by side.`, hides: true });
  if (done && !all.length && !faults.length) faults.push({ line: 0, say: "Name one of the sky's drawings.", hides: true });
  return { code, model: { all }, faults, empty: !all.length };
}

const LINE = THIN + 0.9;
const cloud = (x, y, k) => { const p = (a, b) => `${(x + a * k).toFixed(1)} ${(y + b * k).toFixed(1)}`; return `M${p(20, 56)}C${p(8, 56)} ${p(6, 39)} ${p(19, 37)}C${p(20, 20)} ${p(45, 16)} ${p(50, 32)}C${p(66, 28)} ${p(72, 54)} ${p(55, 56)}Z`; };
function one(name, x, y, k, id) {
  const out = [], low = /^(rain|snow|storm|fog)$/.test(name) ? -7 : 0, sun = (cx, cy, r) => {
    out.push({ type: "dot", id: `${id}sun`, x: x + cx * k, y: y + cy * k, r: r * k, fill: "hot" });
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, [c, s] = [Math.cos(a), Math.sin(a)]; out.push({ type: "line", id: `${id}ray${i}`, x1: x + (cx + c * (r + 6)) * k, y1: y + (cy + s * (r + 6)) * k, x2: x + (cx + c * (r + 11)) * k, y2: y + (cy + s * (r + 11)) * k, ink: "hot", width: LINE, after: i * 40 }); }
  };
  const moon = (cx, cy, r) => out.push({ type: "path", id: `${id}moon`, d: `${arc(x + cx * k, y + cy * k, r * k, -60, 150)}Q${(x + (cx + r * 0.42) * k).toFixed(1)} ${(y + (cy + r * 0.3) * k).toFixed(1)} ${(x + (cx + r * 0.5) * k).toFixed(1)} ${(y + (cy - r * 0.866) * k).toFixed(1)}Z`, fill: "hot" });
  if (name === "sun") sun(40, 40, 14);
  if (name === "moon") moon(40, 40, 20);
  if (name === "part") sun(52, 27, 11);
  if (name === "partnight") moon(54, 26, 15);
  if (!["sun", "moon", "wind"].includes(name)) out.push({ type: "path", id: `${id}cloud`, d: cloud(x, y + low * k, k), fill: "paper", ink: "ink", width: LINE });
  const drops = [[24, 57], [38, 62], [52, 57]];
  if (name === "rain") drops.forEach(([a, b], i) => out.push({ type: "line", id: `${id}d${i}`, x1: x + a * k, y1: y + b * k, x2: x + (a - 4) * k, y2: y + (b + 11) * k, ink: "hot", width: LINE, after: 200 + i * 90 }));
  if (name === "snow") drops.forEach(([a, b], i) => out.push({ type: "dot", id: `${id}d${i}`, x: x + a * k, y: y + (b + 5) * k, r: 2.6 * k, fill: "hot", after: 200 + i * 90 }));
  if (name === "storm") out.push({ type: "path", id: `${id}bolt`, d: `M${x + 42 * k} ${y + 53 * k}L${x + 33 * k} ${y + 65 * k}L${x + 41 * k} ${y + 65 * k}L${x + 35 * k} ${y + 76 * k}`, ink: "hot", width: LINE, grow: true });
  if (name === "fog") [58, 67].forEach((b, i) => out.push({ type: "line", id: `${id}f${i}`, x1: x + (16 + i * 8) * k, y1: y + b * k, x2: x + (60 - i * 4) * k, y2: y + b * k, ink: "hot", width: LINE }));
  if (name === "wind") [[30, 52], [42, 64], [54, 46]].forEach(([b, to], i) => out.push({ type: "path", id: `${id}w${i}`, d: `M${x + 12 * k} ${y + b * k}C${x + 30 * k} ${y + (b - 6) * k} ${x + 40 * k} ${y + (b + 6) * k} ${x + to * k} ${y + b * k}`, ink: i === 1 ? "hot" : "ink", width: LINE, grow: true }));
  return out;
}
function shapes({ all }, { width }) {
  const k = Math.min(1, (width - GAP * (all.length - 1)) / all.length / SIZE), w = SIZE * k;
  return { height: Math.ceil(w), wide: all.length * w + (all.length - 1) * GAP, says: all.join(", "), shapes: all.flatMap((n, i) => one(n, i * (w + GAP), 0, k, `${i}:`)) };
}

export default {
  name: "glyph",
  about: "the weather as a small drawing: sun, cloud, rain, snow, storm, fog, wind",
  words: ["weather", "icon", "sky"],
  lang: "text",
  card: `You write what the sky looks like.
- One word on each line: ${NAMES.join(", ")}. Or a WMO weather code, with night behind it after dark.
- One line for each drawing, seven at most, side by side.`,
  read, shapes,
};
