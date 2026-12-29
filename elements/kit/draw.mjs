// A shape as SVG: the same for the window, where the stage keeps it moving, and for a picture saved in a
// file. A kind only ever says what a shape is and how strong its ink is; here that becomes a colour of
// the app's own, so another theme changes every picture there is.
//
//   every shape   { type, id, ink, opacity, group, from, after }
//   line          { x1, y1, x2, y2, width, dash, arrow }
//   path          { d, width, dash, fill, arrow, grow }       d in absolute M, L, C, Q and Z (arc() for round things)
//   rect          { x, y, w, h, r, fill, width }
//   dot           { x, y, r, fill, width }
//   text          { x, y, text, size, weight, anchor, halo, angle }   y is the middle of the line
//
// ink (the line, or the words) and fill: "ink" "soft" "faint" "hair" "hot" "paper", or a number, how much
// of the way from the paper (0) to the ink (1). A shape with a fill and no ink has no outline.

import { label } from "./label.mjs";

const NAMED = { ink: "var(--blocks-ink)", soft: "var(--blocks-soft)", faint: "var(--blocks-faint)", hair: "var(--blocks-line)", hot: "var(--blocks-accent)", paper: "var(--blocks-ground, var(--blocks-paper))" };
export const colour = (ink) => (typeof ink === "number" ? `color-mix(in oklab, var(--blocks-ink) ${Math.round(ink * 100)}%, var(--blocks-ground, var(--blocks-paper)))` : NAMED[ink] ?? "none");

const DASH = { dash: "6 5", dot: "0.1 5" };
/** What of each shape is a number that can move. */
export const MOVES = {
  line: ["x1", "y1", "x2", "y2", "width"], path: ["width"], rect: ["x", "y", "w", "h", "r", "width"], dot: ["x", "y", "r", "width"], text: ["x", "y", "size", "angle"],
};
export const USUAL = { width: 1.5, r: 0, size: 12, angle: 0 };
const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

/** A path's numbers, and the path without them: two with the same bones can turn into each other. */
export const bones = (d) => ({ n: (d.match(NUMBER) ?? []).map(Number), like: d.replace(NUMBER, "#") });
export const flesh = (like, n) => { let i = 0; return like.replace(/#/g, () => +n[i++].toFixed(2)); };

const f = (n) => +(+n).toFixed(2);
/** An arrow's head at (x, y), pointing along (dx, dy). */
function head(x, y, dx, dy, width) {
  const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, long = 5 + width * 2, wide = 2.4 + width * 1.1;
  const p = (a, b) => `${f(x - ux * a + uy * b)} ${f(y - uy * a - ux * b)}`;
  return `M${p(long, wide)}L${f(x)} ${f(y)}L${p(long, -wide)}`;
}
/** The arrows on a shape, from how it is right now. */
function heads(type, g, arrow, d) {
  if (!arrow) return "";
  let a, b, c, e; // starts at a, leaving towards b; ends at e, coming from c
  if (type === "line") { a = [g.x1, g.y1]; b = e = [g.x2, g.y2]; c = a; } else {
    const n = bones(d.replace(/Z\s*$/i, "")).n;
    if (n.length < 4) return "";
    a = n.slice(0, 2); b = n.slice(2, 4); e = n.slice(-2); c = n.slice(-4, -2);
  }
  if (Math.hypot(e[0] - a[0], e[1] - a[1]) < 1 && type === "line") return "";
  return `${arrow === "start" || arrow === "both" ? head(...a, a[0] - b[0], a[1] - b[1], g.width) : ""}${arrow !== "start" ? head(...e, e[0] - c[0], e[1] - c[1], g.width) : ""}`;
}

/** One shape, its moving numbers taken from `g` -> { tag, attrs, style, heads } */
export function svgOf(shape, g, d = shape.d) {
  const { type } = shape, stroke = shape.ink === undefined && type !== "text" ? "none" : colour(shape.ink ?? "ink");
  const line = { stroke, "stroke-width": f(g.width ?? 1.5), "stroke-linecap": "round", "stroke-linejoin": "round", ...(shape.dash && { "stroke-dasharray": DASH[shape.dash] ?? shape.dash }) };
  const fill = shape.fill === undefined ? "none" : colour(shape.fill);
  if (type === "line") return { tag: "line", attrs: { x1: f(g.x1), y1: f(g.y1), x2: f(g.x2), y2: f(g.y2), fill: "none", ...line }, heads: heads(type, g, shape.arrow) };
  if (type === "path") return { tag: "path", attrs: { d, fill, ...line }, heads: heads(type, g, shape.arrow, d) };
  if (type === "rect") return { tag: "rect", attrs: { x: f(g.w < 0 ? g.x + g.w : g.x), y: f(g.h < 0 ? g.y + g.h : g.y), width: f(Math.abs(g.w)), height: f(Math.abs(g.h)), rx: f(Math.max(0, Math.min(g.r, Math.abs(g.w) / 2, Math.abs(g.h) / 2))), fill, ...line } };
  if (type === "dot") return { tag: "circle", attrs: { cx: f(g.x), cy: f(g.y), r: f(Math.max(0, g.r)), fill, ...line } };
  return {
    tag: "text",
    attrs: {
      x: f(g.x), y: f(g.y), "font-size": f(g.size), "font-weight": shape.weight ?? 400, "text-anchor": shape.anchor ?? "middle", "dominant-baseline": "central", fill: colour(shape.ink ?? "ink"),
      ...(g.angle && { transform: `rotate(${f(g.angle)} ${f(g.x)} ${f(g.y)})` }),
      ...(shape.halo && { stroke: colour("paper"), "stroke-width": 5, "stroke-linejoin": "round", "paint-order": "stroke" }),
    },
  };
}

/** A text shape's runs, as tspans want them: { t, attrs }. */
export function spans(shape, size) {
  let up = 0;
  return label(shape.text).map((r) => {
    const want = (r.up ?? 0) * size, dy = up - want, dx = (-(r.back ?? 0)) * size;
    up = want;
    return { t: r.t, attrs: { ...(dy && { dy: f(dy) }), ...(dx && { dx: f(dx) }), ...(r.scale && { "font-size": f(size * r.scale) }), ...(r.slant && { "font-style": "italic" }), ...(r.bold && { "font-weight": 500 }) } };
  });
}

/** Its numbers as they'll end up. */
export const numbersOf = (shape) => Object.fromEntries(MOVES[shape.type].map((k) => [k, shape[k] ?? USUAL[k] ?? 0]));

/** Part of a circle as curves, always four of them, so that any two can turn into each other. In degrees from
 *  three o'clock, clockwise on the page. `ry` makes it an ellipse; `on`: it carries on a path (no M). */
export function arc(cx, cy, r, from, to, { ry = r, on = false } = {}) {
  const rad = Math.PI / 180, step = ((to - from) / 4) * rad, k = (4 / 3) * Math.tan(step / 4);
  const at = (a) => [cx + r * Math.cos(a), cy + ry * Math.sin(a)], lean = (a) => [-r * Math.sin(a) * k, ry * Math.cos(a) * k];
  let a = from * rad, d = `${on ? "L" : "M"}${at(a).map(f).join(" ")}`;
  for (let i = 0; i < 4; i++, a += step) {
    const [x0, y0] = at(a), [x1, y1] = at(a + step), [u0, v0] = lean(a), [u1, v1] = lean(a + step);
    d += `C${[x0 + u0, y0 + v0, x1 - u1, y1 - v1, x1, y1].map(f).join(" ")}`;
  }
  return d;
}

const safe = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const attrsText = (a) => Object.entries(a).map(([k, v]) => ` ${k}="${safe(v)}"`).join("");
/** The shapes as the inside of an SVG. `each(shape, i)`: what else its tag says, such as how it arrives. */
export const drawing = (shapes, each = () => "") => shapes.map((shape, i) => {
  const g = numbersOf(shape), s = svgOf(shape, g), o = shape.opacity ?? 1, more = each(shape, i);
  if (o <= 0) return "";
  const inside = shape.type === "text" ? spans(shape, g.size).map((r) => `<tspan${attrsText(r.attrs)}>${safe(r.t)}</tspan>`).join("") : "";
  const one = `<${s.tag}${attrsText(s.attrs)}${o < 1 ? ` opacity="${f(o)}"` : ""}${more}>${inside}</${s.tag}>`;
  return s.heads ? `${one}<path d="${s.heads}" fill="none" stroke="${safe(colour(shape.ink ?? "ink"))}" stroke-width="${f(g.width)}" stroke-linecap="round" stroke-linejoin="round"${more && ' class="in"'}/>` : one;
}).join("\n");
/** The whole picture as the text of an SVG file. `theme` gives the app's colours: { fg, bg, muted, … }. */
export function picture(shapes, { width, height, theme = {}, says = "", font = "Google Sans, system-ui, sans-serif" }) {
  const vars = { "blocks-ink": "#17171A", "blocks-paper": "#FFFFFF", "blocks-soft": "#6B6B74", "blocks-faint": "#A3A3AB", "blocks-line": "rgb(0 0 0 / .15)", "blocks-accent": "#DE3500", ...theme };
  const body = drawing(shapes);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(width)} ${f(height)}" width="${f(width)}" height="${f(height)}" font-family="${safe(font)}" style="${Object.entries(vars).map(([k, v]) => `--${k}: ${v}`).join("; ")}; background: var(--blocks-paper)" xml:space="preserve">${says ? `<title>${safe(says)}</title>` : ""}\n${body}\n</svg>\n`;
}
