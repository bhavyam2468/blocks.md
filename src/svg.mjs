// A block as an SVG that needs nothing around it: for a README, an email, a widget on a phone. No browser is involved.
//
//   svg(block, { width, css, dark, moves, padding })     block: what blockOf() gives, or a template's text
//     moves    it draws itself when it's opened; "loop", again every ten seconds
//   film(text, sets, { seconds, … })      the same block with one set of values after another, round and round
//   -> the text of the SVG

import { drawing } from "../elements/kit/draw.mjs";
import { at, open } from "./read.mjs";
import { colours, solid } from "./theme.mjs";

const GAP = 20, BESIDE = 28, NARROW = 440;
const safe = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const HOME = { x: 0, y: 0, k: 1 };

function one(element, model, width) {
  const least = 0.5;
  let k = 1, out = element.shapes(model, { width, done: true, tall: null, state: {}, view: HOME });
  for (let i = 0; i < 3 && (out.wide ?? 0) * k > width + 1 && k > least; i++) { k = Math.max(least, width / out.wide); out = element.shapes(model, { width: width / k, done: true, tall: null, state: {}, view: HOME }); }
  return { shapes: out.shapes, w: (out.wide ?? width / k) * k, h: out.height * k, k, says: out.says ?? "" };
}
/** Every part with its place -> { parts: [{ x, y, … }], h, says } */
function laid(block, width, data) {
  if (block.element) { const { model, faults, empty } = block.element.read(block.code, { done: true }); if (empty || faults.some((f) => f.hides)) throw new Error(faults[0]?.say ?? "Nothing is drawn."); const p = one(block.element, model, width); return { parts: [{ ...p, x: Math.max(0, (width - p.w) / 2), y: 0 }], h: p.h, says: p.says }; }
  const tpl = block.live ?? open(block.text ?? block), now = at(tpl, block.set ?? {}, { data }), faults = [...tpl.faults, ...now.faults, ...now.parts.flatMap((p) => p.faults.filter((f) => f.hides))];
  if (faults.length) throw new Error(faults[0].say);
  const rows = [];
  for (const p of now.parts) if (p.aside && rows.length && width >= NARROW) rows.at(-1).beside.push(p); else rows.push({ own: p, beside: [] });
  const parts = [], says = [];
  let y = 0;
  for (const { own, beside } of rows) {
    const element = (p) => block.elements?.get(p.kind) ?? now.kinds.get(p.kind), small = ["glyph", "dial"].includes(own.kind), left = !beside.length ? width : small ? 150 : (width - BESIDE) * 0.61, right = width - left - BESIDE;
    const a = one(element(own), own.model, left), bs = beside.map((p) => one(element(p), p.model, right)), high = bs.reduce((h, b, i) => h + b.h + (i ? GAP : 0), 0), h = Math.max(a.h, high);
    parts.push({ ...a, x: beside.length || own.kind === "note" || own.kind === "table" ? 0 : Math.max(0, (left - a.w) / 2), y: y + (h - a.h) / 2 });
    let by = y + (h - high) / 2;
    for (const b of bs) { parts.push({ ...b, x: (small ? Math.max(a.w, 60) : left) + BESIDE, y: by }); by += b.h + GAP; }
    says.push(a.says, ...bs.map((b) => b.says));
    y += h + GAP;
  }
  return { parts, h: y - GAP, says: says.filter(Boolean).join(" ") };
}
const inside = (parts, each) => parts.map((p) => `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})${p.k < 1 ? ` scale(${p.k.toFixed(3)})` : ""}">${drawing(p.shapes, each)}</g>`).join("\n");
function whole(body, { width, height, padding, css, dark, says, style = "", bare }) {
  const c = colours(css, { dark }), w = width + padding * 2, h = Math.ceil(height + padding * 2);
  return solid(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" font-family="${safe(c.font)}" xml:space="preserve"><title>${safe(says)}</title>${style && `<style>${style}</style>`}${bare ? "" : `<rect width="${w}" height="${h}" rx="${c.radius}" fill="var(--blocks-paper)"/>`}<g transform="translate(${padding} ${padding})">\n${body}\n</g></svg>\n`, c);
}

export function svg(block, { width = 640, padding = 24, css = "", dark = false, moves = false, bare = false, data } = {}) {
  const { parts, h, says } = laid(block, width, data);
  const wait = (s, i) => `${Math.min(1600, (s.after ?? 0) + i * 9)}ms`;
  const each = moves ? (s, i) => (s.grow && !s.dash ? ` class="grow" pathLength="1" style="animation-delay:${wait(s, i)}"` : ` class="in" style="animation-delay:${wait(s, i)}"`) : undefined;
  const loop = moves === "loop", still = "@media(prefers-reduced-motion:reduce){.in,.grow{animation:none}}";
  const style = !moves ? "" : loop
    ? `.in{animation:in 10s cubic-bezier(.2,.8,.2,1) infinite both}.grow{stroke-dasharray:1 1;animation:grow 10s cubic-bezier(.3,.7,.2,1) infinite both}@keyframes in{0%,100%{opacity:0}6%,82%{opacity:1}86%{opacity:0}}@keyframes grow{0%,100%{stroke-dashoffset:1;opacity:1}11%,82%{stroke-dashoffset:0;opacity:1}86%,99.9%{stroke-dashoffset:0;opacity:0}}${still}`
    : `.in{animation:in .6s cubic-bezier(.2,.8,.2,1) backwards}.grow{stroke-dasharray:1 1;animation:grow 1.1s cubic-bezier(.3,.7,.2,1) backwards}@keyframes in{from{opacity:0}}@keyframes grow{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}${still}`;
  return whole(inside(parts, each), { width, height: h, padding, css, dark, says, style, bare });
}

export function film(text, sets, { width = 640, padding = 24, css = "", dark = false, seconds = 8, bare = false, data } = {}) {
  const all = sets.map((set) => laid({ text, set }, width, data)), n = all.length, height = Math.max(...all.map((a) => a.h));
  const style = `.f{visibility:hidden;animation:f ${seconds}s step-end infinite}@keyframes f{0%{visibility:visible}${(100 / n).toFixed(4)}%{visibility:hidden}}@media(prefers-reduced-motion:reduce){.f{animation:none}.f:first-of-type{visibility:visible}}`;
  const body = all.map((a, i) => `<g class="f" style="animation-delay:${((i * seconds) / n).toFixed(3)}s">${inside(a.parts)}</g>`).join("\n");
  return whole(body, { width, height, padding, css, dark, says: all[0].says, style, bare });
}
