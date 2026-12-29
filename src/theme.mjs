// The theme as plain colours, for pictures that can't read CSS: an SVG in a README, a widget, an email.
//
//   colours(css, { dark }) -> { ink, paper, soft, faint, line, wash, accent, font, radius }
//   solid(text, colours) -> the same SVG text with every var() and color-mix() as a colour

const hex = (c) => { const s = c.trim().replace("#", ""), l = s.length < 6 ? [...s].map((x) => x + x).join("") : s; return [0, 2, 4].map((i) => parseInt(l.slice(i, i + 2), 16) / 255); };
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), fromLinear = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const oklab = (c) => {
  const [r, g, b] = hex(c).map(toLinear), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const rgb = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return `#${[4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.round(Math.min(1, Math.max(0, fromLinear(v))) * 255).toString(16).padStart(2, "0")).join("")}`;
};
/** `share` of the way from b to a, the way color-mix(in oklab) does it. */
export const mix = (a, b, share) => { const x = oklab(a), y = oklab(b); return rgb(x.map((v, i) => v * share + y[i] * (1 - share))); };

const USUAL = { ink: ["#17171a", "#ededef"], paper: ["#ffffff", "#0f0f11"], accent: ["#de3500", "#ff5a26"], font: "Google Sans, system-ui, sans-serif", radius: 14 };
export function colours(css = "", { dark = false } = {}) {
  const say = (name) => [...css.matchAll(new RegExp(`--blocks-${name}\\s*:\\s*([^;]+);`, "g"))].at(-1)?.[1].trim();
  const pick = (name) => { const v = say(name), both = /^light-dark\(\s*(#\w+)\s*,\s*(#\w+)\s*\)$/.exec(v ?? ""); return both ? both[dark ? 2 : 1] : /^#\w+$/.test(v ?? "") ? v : USUAL[name][dark ? 1 : 0]; };
  const ink = pick("ink"), paper = pick("paper"), accent = pick("accent");
  return { ink, paper, accent, soft: mix(ink, paper, 0.62), faint: mix(ink, paper, 0.42), line: mix(ink, paper, 0.17), wash: mix(ink, paper, 0.07), font: (say("font") ?? USUAL.font).replace(/"/g, ""), radius: parseFloat(say("radius") ?? USUAL.radius) };
}
export const solid = (text, c) => text
  .replace(/color-mix\(in oklab, var\(--blocks-ink\) (\d+)%, var\(--blocks-ground, var\(--blocks-paper\)\)\)/g, (_, n) => mix(c.ink, c.paper, n / 100))
  .replace(/var\(--blocks-ground, var\(--blocks-paper\)\)/g, c.paper)
  .replace(/var\(--blocks-(ink|paper|accent|soft|faint|line|wash)\)/g, (_, n) => c[n]);
