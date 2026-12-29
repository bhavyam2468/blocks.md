// The sizes and shares every kind draws with, so that they all look like one hand. What each is for, and
// why, is in look.md. A kind imports these and never types one of them itself.

/** The app's dot: 7 across, whatever it stands for. */
export const DOT = 3.5;
/** Line weights: the data; what holds it together; what only helps to read it. */
export const LINE = 2, THIN = 1.5, HAIR = 1;
/** How thick a bar is that lies down, or is bent into a ring. Standing, it's as wide as its place allows. */
export const BAR = 18, WIDEST = 76;
/** The corner of anything with corners. The stage takes it from the theme (--blocks-radius) and hands it over as `round`. */
export const ROUND = 10;
/** Pointed at, it gets this much thicker. Only across: how long it is, is the number. */
export const SWELL = 3;
/** Text: a name; what's around a picture; words that are the content. */
export const NAME = 13, SMALL = 12, WORDS = 14;
/** Distances. */
export const NEAR = 8, GAP = 16, APART = 24, ROW = 30;
/** Two or three things side by side; everything else while one is picked or pointed at; an area. */
export const SHADES = ["hot", 0.8, 0.4], REST = 0.42, AREA = 0.06;
/** One after another, in ms, and the most a whole picture may be held back. */
const STEP_MS = 45, MOST_MS = 360;
export const turn = (i) => Math.min(MOST_MS, i * STEP_MS);

const f = (n) => +n.toFixed(2);
const K = 0.5523; // how far a curve's handles reach to make a quarter of a circle
/** A round-ended shape, always with the same bones, so a dot can turn into a bar and a bar into a longer one.
 *  `end` rounds the side away from the ground, `foot` the side on it (0: it stands flat). */
function pill(x, y, w, h, tl, tr, br, bl) {
  const c = (r) => r * (1 - K);
  return `M${f(x)} ${f(y + h - bl)}L${f(x)} ${f(y + tl)}C${f(x)} ${f(y + c(tl))} ${f(x + c(tl))} ${f(y)} ${f(x + tl)} ${f(y)}L${f(x + w - tr)} ${f(y)}C${f(x + w - c(tr))} ${f(y)} ${f(x + w)} ${f(y + c(tr))} ${f(x + w)} ${f(y + tr)}L${f(x + w)} ${f(y + h - br)}C${f(x + w)} ${f(y + h - c(br))} ${f(x + w - c(br))} ${f(y + h)} ${f(x + w - br)} ${f(y + h)}L${f(x + bl)} ${f(y + h)}C${f(x + c(bl))} ${f(y + h)} ${f(x)} ${f(y + h - c(bl))} ${f(x)} ${f(y + h - bl)}Z`;
}
/** A bar from the ground at `ground` to `to`, its middle at `at`; `lying`, from left to right. */
export function bar(at, ground, to, { thick = BAR, lying = false, round = ROUND } = {}) {
  const long = Math.max(0, Math.abs(to - ground)), r = Math.min(thick / 2, long, round), over = to < ground;
  if (lying) return over ? pill(to, at - thick / 2, long, thick, r, 0, 0, r) : pill(ground, at - thick / 2, long, thick, 0, r, r, 0);
  return over ? pill(at - thick / 2, to, thick, long, r, r, 0, 0) : pill(at - thick / 2, ground, thick, long, 0, 0, r, r);
}
/** A number that isn't a bar yet: the dot, with a bar's bones. */
export const seed = (x, y, r = DOT) => pill(x - r, y - r, r * 2, r * 2, r, r, r, r);
