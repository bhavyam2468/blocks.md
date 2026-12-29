// What a chart looks like. A bar is a line stood upright on the ground, 12 thick with a round end; a pie is
// that line bent into a ring. Numbers are written at the marks wherever there's room, and then there's no
// scale: nobody should have to read a value off an axis. All sizes are from kit/look.mjs.

import { arc } from "../kit/draw.mjs";
import { plain as plainWords } from "../kit/label.mjs";
import { APART, AREA, BAR, DOT, GAP, HAIR, LINE, NAME, NEAR, REST, ROW, SHADES, SMALL, SWELL, THIN, WIDEST, bar, seed, turn } from "../kit/look.mjs";
import { nice, say, ticks } from "../kit/scale.mjs";
import { fit, widthOf, wrap } from "../kit/text.mjs";

/** A place on the ground for one name: this wide, more for long names, and at most. */
const SLOT = { usual: 56, most: 96, least: 18, spread: 150 }; // spread: with a height to fill, the width is too
const HIGH = 200, LOW = 160, TOP = 34, UNDER = 20;
const WRITTEN = 8; // up to this many values are written at their marks

const shade = (i, n) => (n > 3 ? (i ? 0.5 : "hot") : SHADES[i] ?? SHADES.at(-1));
const f = (n) => +n.toFixed(2);
const sum = (l) => l.reduce((a, b) => a + b, 0);
const words = (id, x, y, text, more) => ({ type: "text", id, x, y, text, size: SMALL, ink: "soft", ...more });
const name = (id, x, y, text, more) => words(id, x, y, text, { size: NAME, weight: 500, ink: "ink", ...more });
const line = (id, x1, y1, x2, y2, more) => ({ type: "line", id, x1, y1, x2, y2, width: HAIR, ink: "hair", ...more });
/** Catches the pointer for a thing that's too small to hit. */
const catcher = (id, x, y, w, h, group) => ({ type: "rect", id: `hit:${id}`, x, y, w, h, group });

const MONTHS = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun)[a-z]*$/i;
const isYear = (v) => Number.isInteger(v) && v >= 1500 && v <= 2200;
const nameOf = (v) => (typeof v === "number" ? (isYear(v) ? String(v) : say(v)) : String(v));

/** How values are written: ones from memory are rounded and wear a ≈. */
const writer = (memory, all) => {
  const step = all.some((v) => v % 1) && Math.max(...all.map(Math.abs)) < 1000 ? undefined : 0;
  const most = Math.max(...all.map((v) => Math.abs(v) || 0));
  return (v) => (v && Math.abs(v) < most * 1e-5 ? "≈0" : memory ? `≈${say(+v.toPrecision(2))}` : say(step === undefined ? +v.toPrecision(4) : v)).replace(/^≈0$/, "0");
};

/** A name for a line across: past its end where there's room, otherwise on it. */
const beside = (id, x, y, text, width) => (x + 8 + widthOf(plainWords(text), SMALL) <= width ? [words(id, x + 8, y, text, { anchor: "start" })] : [words(id, x, y - 9, fit(plainWords(text), x, SMALL), { anchor: "end", halo: true })]);

/** The names along the bottom, and which slot each value belongs in. */
function places(ax) {
  const bars = ax.series.filter((s) => s.type === "bar"), all = bars.length ? bars : ax.series.filter((s) => s.type !== "hist");
  const axis = bars[0]?.lying ? ax.y : ax.x;
  const text = all.find((s) => s.x.some((x) => typeof x === "string"));
  if (text) {
    const cats = [...new Set(all.flatMap((s) => s.x.map(String)))];
    for (const s of ax.series) if (s.type !== "hist") s.slot = s.x.map((x) => (typeof x === "string" ? cats.indexOf(x) : Math.round(x)));
    return cats;
  }
  if (!bars.length && !axis.names) return null;
  const at = axis.at?.filter((a) => typeof a === "number");
  if (axis.names && (bars.length || all.every((s) => s.x.every((x) => at?.includes(x))))) {
    for (const s of ax.series) s.slot = s.type === "bar" ? s.x.map((_, i) => i) : s.x.map((x) => (at ?? []).indexOf(x));
    if (axis.names.length >= Math.max(...all.map((s) => s.x.length))) return axis.names;
  }
  if (!bars.length) return null;
  for (const s of ax.series) s.slot = s.x.map((_, i) => i);
  const longest = bars.reduce((a, b) => (b.x.length > a.x.length ? b : a));
  return (axis.names ?? longest.x).map(nameOf);
}
/** The one bar in another colour than all the rest: that's the one it's about. */
function oddOne(s) {
  const c = Array.isArray(s.colour) ? s.colour : null;
  if (!c || c.length !== s.y.length || c.length < 3) return -1;
  const alone = c.filter((x) => c.filter((y) => y === x).length === 1);
  return new Set(c).size === 2 && alone.length === 1 ? c.indexOf(alone[0]) : -1;
}

/** Names under their slots: on one or two lines, shortened for days and months, thinned out for numbers.
 *  null: they don't fit that way. */
function under(cats, slot) {
  const room = slot - 6;
  if (cats.every((c) => widthOf(plainWords(c), SMALL) <= room)) return cats.map((c) => [c]);
  if (cats.every((c) => MONTHS.test(c))) return thin(cats.map((c) => c.slice(0, 3)), slot);
  if (cats.every((c) => /^[-\d.,:/ %]+$/.test(c)) || slot < 30) return cats.every((c) => c.length <= 8) ? thin(cats, slot) : null;
  const lines = cats.map((c) => wrap(c, room, SMALL));
  return lines.every((l) => l.length <= 2 && l.every((t) => widthOf(t, SMALL) <= room)) ? lines : null;
}
const thin = (cats, slot) => { const every = Math.ceil((Math.max(...cats.map((c) => widthOf(c, SMALL))) + 12) / slot); return cats.map((c, i) => (i % every ? [] : [c])); };

// ---- The top line, and other things every chart has -----------------------------------------------

function head(ax, title, id) {
  const y = (ax.series[0]?.lying ? ax.x : ax.y).name, t = title ?? ax.title;
  const text = y && !/^(values?|y|amount|count|frequency|percentage|score)s?$/i.test(y) ? y : t ?? y;
  return text ? [text, id] : null;
}

// ---- Standing bars, and lines over named places -----------------------------------------------------

function standing(ax, cats, at, id) {
  const bars = ax.series.filter((s) => s.type === "bar"), over = ax.series.filter((s) => s.type === "line" || s.type === "dots" || s.type === "area");
  const stacked = bars.some((s) => s.from), across = stacked ? 1 : Math.max(1, bars.length);
  const all = ax.series.flatMap((s) => s.y.map((v, i) => v + (s.from?.[i] ?? 0)));
  const write = writer(at.memory, all), scaled = ax.series.length > 1 ? cats.length * ax.series.length > WRITTEN + 2 || over.length > 0 : cats.length > WRITTEN;
  // Side by side, they stand as far apart as their values need.
  const wants = across > 1 && !scaled ? Math.max(BAR + 3, ...all.map((v) => widthOf(write(v), SMALL) + 6)) : BAR + 3, apart = (across * wants + GAP) * cats.length <= at.width ? wants : BAR + 3, group = across * apart;
  const x0 = scaled ? 40 : 0, longest = Math.max(...cats.map((c) => widthOf(plainWords(c), SMALL)));
  let slot = Math.max(group + GAP, Math.min(SLOT.most, Math.max(SLOT.usual, longest + APART)));
  if (at.tall) slot = Math.max(slot, SLOT.spread);
  slot = Math.min(slot, (at.width - x0) / cats.length);
  const names = under(cats, slot);
  // Numbers in a row can stand closer: only some of them are written.
  const least = cats.length > 14 && cats.every((c) => /^-?[\d.,]+$/.test(c)) ? 7 : SLOT.least;
  if (!names || slot < Math.max(least, across * 5)) return null;
  const step = across > 1 ? Math.max(Math.min(apart, (slot - 4) / across), Math.min(WIDEST, (slot * 0.8) / across)) : slot, thick = across > 1 ? Math.max(3, step - 3) : Math.min(WIDEST, slot * 0.66);

  const room = at.tall ? Math.max(LOW, at.tall - TOP - 60) : at.width < 360 ? LOW : HIGH;
  const onlyLines = !bars.length, across2 = ax.refs.filter((r) => r.a === "y").map((r) => r.v), low = Math.min(...all, ...across2), most = Math.max(...all, ...across2);
  const free = onlyLines && low > 0 && low > most * 0.35; // a line may start above zero; a bar never
  const lift = free ? 40 / (room - 40) * (most - low || 1) : 0;
  let min = free ? low - lift : Math.min(0, low), max = Math.max(free ? most : 0, most);
  if (max === min) max = min + 1;
  const scale = scaled ? ticks(min, scaled && !free ? nice(max) : max, 4) : null;
  if (scaled && !free) max = Math.max(max, scale.at.at(-1));
  const top = at.top, y = (v) => top + room - ((v - min) / (max - min)) * room, x = (i) => x0 + slot * (i + 0.5);
  const base = free ? top + room : y(0), out = [], groups = cats.map((_, i) => `${id}${i}`), odd = bars.length === 1 ? oddOne(bars[0]) : -1;

  if (scale) for (const v of scale.at) if (v !== 0 || free) out.push(line(`${id}scale:${v}`, 0, y(v), x0 + slot * cats.length, y(v), { opacity: 0.6 }), words(`${id}scale:${v}:n`, 0, y(v) - 9, say(v, scale.step), { anchor: "start" }));
  const n = ax.series.length, hi = all.indexOf(Math.max(...all)), lo = all.indexOf(Math.min(...all));
  const sums = Array(cats.length).fill(0);
  bars.forEach((s, k) => s.y.forEach((v, i) => {
    const c = s.slot?.[i] ?? i, mid = x(c) + (stacked ? 0 : (k - (bars.length - 1) / 2) * step), from = s.from?.[i] ?? 0;
    const g = groups[c], here = at.focus === g;
    out.push({ type: "path", id: `${id}m:${k}:${c}`, d: bar(mid, y(from), v ? y(from + v) : y(from) - 1, { round: at.round, thick: at.focus === g ? thick + SWELL : thick }), fill: shade(k, bars.length), opacity: odd >= 0 && odd !== i ? REST : 1, group: g, from: { opacity: 1 }, after: turn(c) });
    sums[c] += v;
    const told = !stacked && (!scaled || here || (n === 1 && (s.y.indexOf(v) === i && (v === Math.max(...s.y) || v === Math.min(...s.y))))) && (across === 1 || step >= widthOf(write(v), SMALL) + 2 || here);
    // Too close together for their values: pointed at, those stand in a row above all of them.
    const tight = across > 1 && step < widthOf(write(v), SMALL) + 6, w = Math.max(...bars.map((b) => widthOf(write(b.y[i] ?? 0), NAME, 500))) + 8, row = Math.max((w * across) / 2, Math.min(at.width - (w * across) / 2, x(c)));
    if (told) out.push((here || odd === i ? name : words)(`${id}v:${k}:${c}`, tight ? row + (k - (across - 1) / 2) * w : Math.max(widthOf(write(v), SMALL) / 2, Math.min(at.width - widthOf(write(v), SMALL) / 2, mid)), (tight ? Math.min(...bars.map((b) => y(b.y[i] ?? 0))) : y(v)) + (v < 0 ? 12 : -12), write(v), { ...(!here && odd !== i && { ink: "ink" }), group: g, halo: tight }));
  }));
  if (stacked) cats.forEach((_, c) => { if (!scaled || at.focus === groups[c]) out.push(words(`${id}v:sum:${c}`, x(c), y(sums[c]) - 12, write(sums[c]), { ink: "ink", group: groups[c] })); });
  over.forEach((s, k) => {
    const pts = s.y.map((v, i) => [x(s.slot?.[i] ?? i), y(v)]), only = ax.series.length === 1;
    if (s.type !== "dots") out.push({ type: "path", id: `${id}l:${k}`, d: `M${pts.map((p) => p.map(f).join(" ")).join("L")}`, width: LINE, ink: shade(k, over.length), grow: true });
    if (only || s.type === "dots" || slot >= 40) pts.forEach(([px, py], i) => out.push({ type: "path", id: `${id}m:${bars.length + k}:${i}`, d: seed(px, py), fill: shade(k, over.length), group: groups[s.slot?.[i] ?? i], after: turn(i) }));
    if (only) s.y.forEach((v, i) => {
      const g = groups[s.slot?.[i] ?? i];
      if (scaled && at.focus !== g && v !== Math.max(...s.y) && v !== Math.min(...s.y)) return;
      const before = s.y[i - 1] ?? s.y[i + 1] ?? v, next = s.y[i + 1] ?? before, down = v < before && v <= next || v < next && v <= before;
      out.push((at.focus === g ? name : words)(`${id}v:0:${i}`, pts[i][0], pts[i][1] + (down ? 15 : -15), write(v), { ink: "ink", group: g }));
    });
  });
  let under2 = -Infinity; // two lines at nearly one height have their names one under the other
  for (const [i, r] of [...ax.refs.entries()].sort(([, p], [, q]) => q.v - p.v)) if (r.a === "y") { const ny = Math.max(y(r.v), under2 + 15); under2 = ny; out.push(line(`${id}ref:${i}`, 0, y(r.v), x0 + slot * cats.length, y(r.v), { ink: "soft" }), ...beside(`${id}ref:${i}:n`, x0 + slot * cats.length, ny, `${r.name ?? ""} ${write(r.v)}`.trim(), at.width)); }

  const deepest = min < 0 && !free ? y(min) + 12 : base, foot = deepest + UNDER;
  out.push(line(`${id}line`, 0, base, x0 + slot * cats.length, base, { width: LINE }));
  names.forEach((l, i) => l.forEach((t, k) => out.push(words(`${id}n:${i}:${k}`, x(i), foot + k * 15, t, { group: groups[i], ...(at.focus === groups[i] && { ink: "ink" }) }))));
  cats.forEach((_, i) => out.push(catcher(`${id}${i}`, x0 + slot * i, top - 20, slot, foot - top + 36, groups[i])));
  const lines = Math.max(1, ...names.map((l) => l.length));
  return { out, end: foot + (lines - 1) * 15 + 10, wide: x0 + slot * cats.length, groups, pen: odd >= 0 ? { x: x(odd), y: foot + lines * 15 } : null, base };
}

// ---- Lying bars: long names, many things, or each on its own scale --------------------------------

function lying(rows, series, at, id, { own = false, percent = false } = {}) {
  const all = series.flatMap((s) => s.y), write = writer(at.memory, all), total = sum(series[0].y);
  const say2 = (s, v) => (percent ? `${write(v)}  ${Math.round((v / total) * 100)}%` : write(v));
  const names = rows.map((r) => fit(plainWords(r), at.width * 0.42, SMALL)), left = Math.max(...names.map((n) => widthOf(n, SMALL))) + 12;
  const wide = Math.max(...series.flatMap((s) => s.y.map((v) => widthOf(say2(s, v), SMALL)))) + 12;
  const thick = series.length > 4 ? 8 : BAR, tall = series.length * thick + (series.length - 1) * 3, row = Math.max(ROW, tall + GAP);
  const neg = Math.min(0, ...all), long = Math.min(at.tall ? 900 : 320, at.width - left - wide - (neg < 0 ? wide : 0));
  const out = [], groups = rows.map((_, i) => `${id}${i}`), odd = series.length === 1 ? oddOne(series[0]) : -1;
  rows.forEach((_, i) => {
    const mid = at.top - 14 + row * (i + 0.5), g = groups[i], most = own ? Math.max(...series.map((s) => Math.abs(s.y[i] ?? 0))) || 1 : Math.max(...all.map(Math.abs)) || 1;
    const span = long / (own ? 1 : (Math.max(0, ...all) - neg) / most), zero = left + (neg < 0 ? wide - 12 + (own ? 0 : (-neg / most) * span) : 0);
    out.push(words(`${id}n:${i}:0`, left - 12, mid, names[i], { anchor: "end", group: g, ...((at.focus === g || odd === i) && { ink: "ink" }) }));
    series.forEach((s, k) => {
      const v = s.y[i];
      if (v === undefined) return;
      const y = mid + (k - (series.length - 1) / 2) * (thick + 3), to = zero + (v / most) * span;
      out.push({ type: "path", id: `${id}m:${k}:${i}`, d: bar(y, zero, v ? to : zero + 1, { lying: true, round: at.round, thick: at.focus === g ? thick + SWELL : thick }), fill: shade(k, series.length), opacity: odd >= 0 && odd !== i ? REST : 1, group: g, from: { opacity: 1 }, after: turn(i) });
      out.push(words(`${id}v:${k}:${i}`, to + (v < 0 ? -NEAR : NEAR), y, say2(s, v), { anchor: v < 0 ? "end" : "start", ink: "ink", group: g }));
    });
    out.push(catcher(`${id}${i}`, 0, mid - row / 2, left + long + wide, row, g));
  });
  const end = at.top - 14 + row * rows.length;
  if (neg >= 0) out.unshift(line(`${id}line`, left, at.top - 14, left, end, { width: LINE }));
  return { out, end: end + 4, wide: left + long + wide, groups, pen: odd >= 0 ? { x: left - 12 - widthOf(names[odd], SMALL) - NEAR, y: at.top - 14 + row * (odd + 0.5) } : null };
}

// ---- Curves over numbers, dots, counted bars ------------------------------------------------------

function curves(ax, at, id) {
  const lines = ax.series.filter((s) => s.type !== "hist"), hist = ax.series.filter((s) => s.type === "hist");
  const xs = ax.series.flatMap((s) => s.x).filter(Number.isFinite), ys = ax.series.flatMap((s) => [...s.y, ...(s.from ?? [])]).filter(Number.isFinite);
  if (!xs.length || !ys.length) return null;
  const log = (a) => (a.log ? Math.log10 : (v) => v), lx = log(ax.x), ly = log(ax.y);
  const named = lines.filter((s) => s.name && s.type !== "area"), write = writer(at.memory, ys), years = xs.every(isYear);
  const several = named.length > 1 && named.length <= 8;
  const near = (s, v) => s.x.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(s.x[b] - v) ? i : b), 0);
  const last = (s) => (at.focus?.startsWith(`${id}x`) ? s.y[near(s, picked)] : s.y[s.x.indexOf(Math.max(...s.x))]);
  const stops = [...new Set(lines.flatMap((s) => s.x))].sort((a, b) => a - b), every = Math.ceil(stops.length / 60), zones = stops.filter((_, i) => i % every === 0 || i === stops.length - 1);
  const picked = at.focus?.startsWith(`${id}x`) ? zones[+at.focus.slice(id.length + 1)] : null;
  const side = several ? Math.min(at.width * 0.36, Math.max(...named.map((s) => widthOf(`${plainWords(s.name)} ${write(Math.max(...s.y.map(Math.abs)))}`, SMALL))) + 24) : 6;
  const x0 = 40, W = Math.min(at.tall ? 1200 : 640, at.width - side), room = at.tall ? Math.max(LOW, at.tall - TOP - 60) : at.width < 360 ? LOW : HIGH;
  let lo = ax.x.lo ?? Math.min(...xs), hi = ax.x.hi ?? Math.max(...xs);
  if (!(hi > lo)) { lo -= 1; hi += 1; }
  let min = Math.min(...ys, ...ax.refs.filter((r) => r.a === "y").map((r) => r.v)), max = Math.max(...ys, ...ax.refs.filter((r) => r.a === "y").map((r) => r.v));
  if (!ax.y.log && (hist.length || lines.some((s) => s.type === "area") || (min > 0 && min < max * 0.35))) min = Math.min(0, min);
  if (max === min) max = min + 1;
  const scale = ax.y.log ? { at: Array.from({ length: 8 }, (_, i) => 10 ** (Math.floor(Math.log10(Math.max(min, 1e-9))) + i)).filter((v) => v <= max * 1.01), step: 0 } : ticks(min, max, 4);
  if (min > 0 && !ax.y.log) min -= (max - min) * 0.16;
  const top = at.top, a = lx(lo), b = lx(hi), c = ly(ax.y.log ? Math.max(min, 1e-9) : min), d = ly(max);
  const x = (v) => x0 + ((lx(v) - a) / (b - a)) * (W - x0), y = (v) => top + room - ((ly(ax.y.log ? Math.max(v, 1e-9) : v) - c) / (d - c)) * room;
  const base = top + room, out = [];

  for (const v of scale.at) if (y(v) < base - 6 || min < 0) out.push(line(`${id}scale:${v}`, 0, y(v), W, y(v), { opacity: 0.6 }), words(`${id}scale:${v}:n`, 0, y(v) - 9, say(v, scale.step), { anchor: "start" }));
  hist.forEach((s, k) => s.y.forEach((v, i) => { if (v) { const l = x(s.x[i]), r = x(s.x[i + 1]); out.push({ type: "path", id: `${id}m:${k}:${i}`, d: `M${f(l + 1)} ${f(base)}L${f(l + 1)} ${f(y(v))}L${f(Math.max(l + 2, r - 1))} ${f(y(v))}L${f(Math.max(l + 2, r - 1))} ${f(base)}Z`, fill: shade(k, hist.length), opacity: hist.length > 1 ? 0.6 : 1, group: `${id}b${i}`, after: turn(i) }); if (at.focus === `${id}b${i}`) out.push(name(`${id}v:${i}`, (l + r) / 2, y(v) - 12, write(v), { group: `${id}b${i}`, halo: true })); out.push(catcher(`${id}b${i}`, l, top, r - l, room, `${id}b${i}`)); } }));
  const curvesOnly = lines.filter((s) => s.type === "line");
  lines.forEach((s, k) => {
    const pts = s.x.map((v, i) => [v, s.y[i]]).filter(([u, v]) => Number.isFinite(u) && Number.isFinite(v) && (!ax.x.log || u > 0)).map(([u, v]) => [x(u), y(v)]);
    if (!pts.length) return;
    const ink = shade(curvesOnly.indexOf(s), curvesOnly.length), path = (l) => l.map((p) => p.map(f).join(" ")).join("L");
    if (s.type === "area") { out.push({ type: "path", id: `${id}a:${k}`, d: `M${path(pts)}L${path(s.x.map((u, i) => [x(u), y(s.from[i])]).reverse())}Z`, fill: AREA + 0.04 }); return; }
    if (s.type === "line") out.push({ type: "path", id: `${id}l:${k}`, d: `M${path(pts)}`, width: LINE, ink, grow: true, group: several ? `${id}s${k}` : undefined, ...(s.dashed && lines.length > 1 && { dash: "dash" }) });
    if (s.type === "dots" || (curvesOnly.length === 1 && pts.length < 24 && (W - x0) / pts.length > 24)) pts.forEach(([px, py], i) => out.push({ type: "path", id: `${id}m:${k}:${i}`, d: seed(px, py), fill: s.type === "dots" ? 0.75 : ink, after: turn(i) }));
    if (picked !== null) { const i = near(s, picked), px = x(s.x[i]), py = y(s.y[i]); out.push({ type: "dot", id: `${id}at:${k}`, x: px, y: py, r: DOT, fill: "ink", from: { opacity: 1 } }); if (!several) out.push(name(`${id}at:${k}:n`, Math.min(W - 24, Math.max(24, px)), py - 14, write(s.y[i]), { halo: true })); }
  });
  // With one line, its highest and lowest are written: that's what everybody looks for.
  if (!several && picked === null && curvesOnly.length === 1 && lines.length === 1 && curvesOnly[0].y.length < 60) for (const [w, v, by] of [["hi", Math.max(...curvesOnly[0].y), -14], ["lo", Math.min(...curvesOnly[0].y), 14]]) { const s = curvesOnly[0], t = write(v), half = widthOf(t, SMALL) / 2; if (!ax.refs.some((r) => r.a === "x" && r.name)) out.push(words(`${id}v:${w}`, Math.min(W - half, Math.max(x0 + half, x(s.x[s.y.indexOf(v)]))), Math.min(base - 8, y(v) + by), t, { ink: "ink", halo: true })); }
  if (several) {
    const at2 = named.map((s) => ({ s, y: y(last(s)) })).sort((p, q) => p.y - q.y);
    for (let i = 1; i < at2.length; i++) at2[i].y = Math.max(at2[i].y, at2[i - 1].y + 17);
    for (let i = at2.length - 1, limit = base - 4; i >= 0; i--) { at2[i].y = Math.min(at2[i].y, limit); limit = at2[i].y - 17; }
    for (const { s, y: py } of at2) { const k = lines.indexOf(s), v = write(last(s)); out.push(words(`${id}s:${k}`, W + 14, py, `${fit(plainWords(s.name), side - 20 - widthOf(v, SMALL), SMALL)} ${v}`, { anchor: "start", ink: "ink", group: `${id}s${k}` })); }
  }
  // Lines straight up are named over their heads, as many as have room beside each other.
  let taken = -Infinity;
  for (const [i, r] of [...ax.refs.entries()].sort(([, p], [, q]) => (q.a === "x" && p.a === "x" ? p.v - q.v : 0))) if (r.a === "y") out.push(line(`${id}ref:${i}`, x0, y(r.v), W, y(r.v), { ink: "soft" }), ...(r.name && !several ? beside(`${id}ref:${i}:n`, W, y(r.v), r.name, at.width) : [])); else if (r.v >= lo && r.v <= hi) {
    out.push(line(`${id}ref:${i}`, x(r.v), top, x(r.v), base, { ink: "soft", width: HAIR, opacity: 0.6 }));
    const t = r.name && plainWords(r.name), half = t ? widthOf(t, SMALL) / 2 : 0, px = Math.min(at.width - half, Math.max(half, x(r.v)));
    if (t && px - half > taken + 10) { taken = px + half; out.push(words(`${id}ref:${i}:n`, px, top - 12, r.name)); }
  }
  if (picked !== null) out.push(line(`${id}now`, x(picked), top, x(picked), base, { width: HAIR }));
  out.push(line(`${id}line`, 0, base, W, base, { width: LINE }));

  const own = ax.x.names && ax.x.at ? ax.x.at.map((v, i) => [v, ax.x.names[i]]) : stops.length <= 12 && !hist.length && !ax.x.log ? stops.map((v) => [v, years ? String(v) : say(v)]) : null;
  const grid = ax.x.log ? [10 ** Math.ceil(a), 10 ** Math.floor(b)] : ticks(lo, hi, Math.max(2, W / 90)), marks = own ?? (Array.isArray(grid) ? grid.map((v) => [v, say(v)]) : grid.at.map((v) => [v, years ? String(v) : say(v, grid.step)]));
  let edge = -Infinity;
  for (const [v, t] of marks) { if (typeof v !== "number" || v < lo - 1e-9 || v > hi + 1e-9 || t === undefined) continue; const half = widthOf(plainWords(t), SMALL) / 2, px = Math.max(half, Math.min(at.width - half, x(v))); if (px - half < edge + 10) continue; edge = px + half; out.push(words(`${id}x:${v}`, px, base + UNDER, t, picked === v ? { ink: "ink" } : {})); }
  const tail = ax.x.name && !years ? ax.x.name : null;
  let end = base + UNDER + 10;
  if (tail) { out.push(words(`${id}xn`, x0 + (W - x0) / 2, end + 10, fit(plainWords(tail), W, SMALL))); end += 22; }
  if (lines.length) zones.forEach((v, i) => { const l = i ? (x(zones[i - 1]) + x(v)) / 2 : x0, r = i < zones.length - 1 ? (x(v) + x(zones[i + 1])) / 2 : W; out.push(catcher(`${id}x${i}`, l, top, Math.max(1, r - l), room, `${id}x${i}`)); });
  return { out, end, wide: W + (several ? side : 0), groups: lines.length ? zones.map((_, i) => `${id}x${i}`) : hist[0].y.map((_, i) => `${id}b${i}`) };
}

// ---- Parts of a whole -------------------------------------------------------------------------------

const RING = 78, ACROSS = 174, PIE = ["hot", 0.85, 0.62, 0.45, 0.32, 0.22]; // the biggest part first
function ring({ values, names }, at, id) {
  const total = sum(values), write = writer(at.memory, values), cats = names ?? values.map(() => "");
  const side = Math.max(...cats.map((c, i) => Math.max(widthOf(plainWords(c), SMALL), widthOf(write(values[i]), SMALL))));
  if (values.length > 6 || at.width < 380 || ACROSS + 2 * (side + 14) > at.width || values.some((v) => v / total < 0.02)) return lying(cats, [{ y: values }], at, id, { percent: true });
  const lifted = values.some((v, i) => Math.abs((sum(values.slice(0, i)) + v / 2) / total - 0.5) > 0.38); // a name stands over the ring
  const order = values.map((_, i) => i).sort((a, b) => values[b] - values[a]);
  const out = [], cy = at.top + (lifted ? 96 : 78), groups = values.map((_, i) => `${id}${i}`), gap = ((BAR + 3) / 2 / RING) * (180 / Math.PI);
  let a = -90;
  const parts = values.map((v, i) => { const part = (v / total) * 360, from = a, mid = a + part / 2; a += part; const rad = (mid * Math.PI) / 180; return { i, v, from: from + Math.min(gap, part / 2 - 0.05), to: from + part - Math.min(gap, part / 2 - 0.05), right: Math.cos(rad) >= -0.001, y: cy + (ACROSS / 2 + 14) * Math.sin(rad), x: Math.cos(rad) * (ACROSS / 2 + 14) }; });
  for (const right of [true, false]) {
    const l = parts.filter((p) => p.right === right).sort((p, q) => p.y - q.y);
    for (let i = 1; i < l.length; i++) l[i].y = Math.max(l[i].y, l[i - 1].y + 34);
    for (let i = l.length - 1, limit = cy + ACROSS / 2 + 18; i >= 0; i--) { l[i].y = Math.min(l[i].y, limit); limit = l[i].y - 34; }
  }
  const leftmost = Math.max(ACROSS / 2, ...(parts.some((p) => !p.right) ? [side + ACROSS / 2 + 14] : [])), cx = leftmost;
  for (const p of parts) {
    const g = groups[p.i], off = Math.max(0, Math.abs(p.y - cy) - 16), px = cx + (p.right ? 1 : -1) * Math.max(10, Math.sqrt(Math.max(0, (ACROSS / 2 + 14) ** 2 - off ** 2))), anchor = p.right ? "start" : "end";
    out.push({ type: "path", id: `${id}m:0:${p.i}`, d: arc(cx, cy, RING, p.from, Math.max(p.to, p.from + 0.1)), width: at.focus === g ? BAR + SWELL : BAR, ink: PIE[order.indexOf(p.i)] ?? 0.2, grow: true, group: g, after: turn(p.i) });
    out.push(words(`${id}n:${p.i}:0`, px, p.y - 7, cats[p.i], { anchor, ink: "ink", group: g }), words(`${id}v:0:${p.i}`, px, p.y + 8, write(p.v), { anchor, group: g }));
  }
  const here = groups.indexOf(at.focus);
  out.push(words(`${id}middle`, cx, cy, here >= 0 ? `${Math.round((values[here] / total) * 100)}%` : write(total), { size: 24, weight: 500, ink: "ink" }));
  return { out, end: Math.max(cy + ACROSS / 2, ...parts.map((p) => p.y + 14)) + 8, wide: cx + ACROSS / 2 + 14 + side, groups };
}

// ---- A table of strengths, and spreads ---------------------------------------------------------------

function heat(ax, at, id) {
  const m = ax.heat, rows = m.length, cols = m[0].length, all = m.flat(), lo = Math.min(...all), hi = Math.max(...all);
  const rn = ax.y.names ?? [], cn = ax.x.names ?? [], left = rn.length ? Math.min(at.width * 0.3, Math.max(...rn.map((n) => widthOf(plainWords(n), SMALL)))) + 10 : 0;
  const w = Math.min(56, (at.width - left) / cols), h = Math.min(36, Math.max(14, w)), write = writer(at.memory, all), out = [], groups = [], told = w >= Math.max(...all.map((v) => widthOf(write(v), SMALL))) + 6;
  m.forEach((r, i) => { if (rn[i]) out.push(words(`${id}r:${i}`, left - 10, at.top - 14 + h * (i + 0.5), fit(plainWords(rn[i]), left - 10, SMALL), { anchor: "end" })); r.forEach((v, j) => { const s = 0.06 + 0.86 * ((v - lo) / (hi - lo || 1)), g = `${id}${i}-${j}`; groups.push(g); out.push({ type: "rect", id: `${id}m:${i}:${j}`, x: left + w * j + 1, y: at.top - 14 + h * i + 1, w: w - 2, h: h - 2, r: DOT, fill: s, group: g, after: turn(i + j) }); if (told || at.focus === g) out.push(words(`${id}v:${i}:${j}`, left + w * (j + 0.5), at.top - 14 + h * (i + 0.5), write(v), { ink: s > 0.5 ? "paper" : "ink", group: g })); }); });
  const foot = at.top - 14 + h * rows + 14;
  thin(cn, w).forEach((l, j) => l.forEach((t) => out.push(words(`${id}c:${j}`, left + w * (j + 0.5), foot, t))));
  return { out, end: foot + (cn.length ? 10 : -8), wide: left + w * cols, groups };
}
function spreads({ sets, names }, at, id) {
  const part = (l, q) => { const s = [...l].sort((a, b) => a - b), i = (s.length - 1) * q, k = Math.floor(i); return s[k] + ((s[k + 1] ?? s[k]) - s[k]) * (i - k); };
  const all = sets.flat(), lo = Math.min(...all), hi = Math.max(...all), label = sets.map((_, i) => names[i] ?? ""), left = Math.max(0, ...label.map((n) => widthOf(plainWords(n), SMALL))) + (names.length ? 12 : 0), W = Math.min(at.width - 10, left + 420), x = (v) => left + ((v - lo) / (hi - lo || 1)) * (W - left - 10) + 5;
  const out = [], scale = ticks(lo, hi, 4), end = at.top - 14 + ROW * sets.length, groups = sets.map((_, i) => `${id}${i}`), write = writer(false, all);
  sets.forEach((s, i) => { const y = at.top - 14 + ROW * (i + 0.5), q = [0, 0.25, 0.5, 0.75, 1].map((p) => part(s, p)), g = groups[i]; out.push(words(`${id}n:${i}`, left - 12, y, label[i], { anchor: "end", group: g }), line(`${id}w:${i}`, x(q[0]), y, x(q[4]), y, { ink: "soft", width: THIN, group: g }), { type: "path", id: `${id}m:${i}`, d: `M${f(x(q[1]) + 6)} ${y}L${f(Math.max(x(q[1]) + 6.1, x(q[3]) - 6))} ${y}`, width: BAR, ink: "ink", grow: true, group: g }, { type: "dot", id: `${id}h:${i}`, x: x(q[2]), y, r: DOT, fill: "paper", group: g }, catcher(`${id}${i}`, 0, y - ROW / 2, W, ROW, g)); if (at.focus === g) out.push(name(`${id}t:${i}`, x(q[2]), y - 15, write(q[2]), { group: g, halo: true })); });
  for (const v of scale.at) out.push(words(`${id}x:${v}`, x(v), end + 14, say(v, scale.step)));
  return { out, end: end + 24, wide: W, groups };
}

// ---- Before it's known what they'll be --------------------------------------------------------------

/** Names stretch the ground, and numbers land on it as dots; once their list is whole they rise. */
function landing({ values, names, open }, at) {
  const n = Math.max(names?.length ?? 0, values?.length ?? 0, 1), slot = Math.min(SLOT.most, Math.max(SLOT.usual, ...(names ?? []).map((c) => widthOf(plainWords(c), SMALL) + APART)), at.width / n);
  const room = at.width < 360 ? LOW : HIGH, base = at.top + room, x = (i) => slot * (i + 0.5), out = [line("a:line", 0, base, slot * n, base, { width: LINE })];
  const max = Math.max(0, ...(values ?? [])), min = Math.min(0, ...(values ?? [])), write = writer(at.memory, values ?? [0]);
  (names && under(names, slot) || []).forEach((l, i) => l.forEach((t, k) => out.push(words(`a:n:${i}:${k}`, x(i), base + UNDER + k * 15, t))));
  values?.forEach((v, i) => {
    const y = open || max === min ? base : base - ((v - Math.min(0, min)) / (max - min)) * room;
    out.push({ type: "path", id: `a:m:0:${i}`, d: seed(x(i), y), fill: "ink", from: { opacity: 0 } });
    if (slot > 30 || i === values.length - 1) out.push(words(`a:v:0:${i}`, x(i), y - 14, write(v), { ink: "ink" }));
  });
  return { out, end: base + UNDER + 10, wide: slot * n, groups: [], pen: { x: values ? Math.min(at.width - 4, x(values.length)) : slot * n, y: base } };
}

// ---- All of it --------------------------------------------------------------------------------------

/** One chart, in the form that shows its numbers best in the room there is. */
function one(ax, at, id) {
  if (ax.pie) return ring(ax.pie, at, id);
  if (ax.heat?.[0]?.length) return heat(ax, at, id);
  if (ax.boxes) return spreads(ax.boxes, at, id);
  const cats = places(ax), bars = ax.series.filter((s) => s.type === "bar");
  if (!cats) return curves(ax, at, id);
  const by = (s) => ({ ...s, y: cats.map((_, c) => s.y[s.slot ? s.slot.indexOf(c) : c]) });
  // Measured in different things (a battery and a price): each has a scale of its own.
  const tops = cats.map((_, c) => Math.max(...bars.map((s) => Math.abs(by(s).y[c] ?? 0)))).filter(Boolean), odds = bars.length > 1 && cats.length <= 10 && !bars.some((s) => s.from) && Math.max(...tops) / Math.min(...tops) > 40;
  const flat = () => lying(cats, bars.map(by), at, id, { own: odds });
  // The same, the other way round in the code: every series is one of the things measured.
  const each = bars.map((s) => Math.max(...s.y.map(Math.abs))).filter(Boolean);
  if (bars.length > 2 && !odds && bars.every((s) => s.name) && cats.length <= 4 && Math.max(...each) / Math.min(...each) > 40) return lying(bars.map((s) => s.name), cats.map((c, i) => ({ name: c, y: bars.map((s) => by(s).y[i]) })), at, id, { own: true });
  if (bars.length && !bars.some((s) => s.from) && (bars[0].lying || bars.length > 3 || odds)) return flat();
  // Two lines or more need their names, and those stand at the end of each.
  const told = !bars.length && ax.series.length > 1 && ax.series.every((q) => q.name && q.type === "line");
  return (told ? null : standing(ax, cats, at, id)) ?? (bars.length ? flat() : curves({ ...ax, x: { ...ax.x, at: cats.map((_, i) => i), names: cats }, series: ax.series.map((s) => ({ ...s, x: s.slot ?? s.x.map((_, i) => i) })) }, at, id));
}
/** Which shade is which, on the top line, when the marks don't say it themselves. */
function key(ax) {
  const tops = ax.series.map((x) => Math.max(...x.y.map((v) => Math.abs(v) || 0))).filter(Boolean), cats = ax.series.length > 2 && ax.series.every((x) => x.type === "bar" && x.name) ? places(ax) : null;
  if (cats && cats.length <= 4 && Math.max(...tops) / Math.min(...tops) > 40) return cats.map((c, i) => [c, shade(i, cats.length)]);
  const s = ax.series.filter((x) => x.type === "bar" || x.type === "hist");
  return s.length > 1 && s.every((x) => x.name) && ax.series.length ? s.map((x, i) => [x.name, shade(i, s.length)]) : [];
}

export function shapes(model, { width, tall, done, focus, round }) {
  const out = [], groups = [];
  let y = 0, wide = 0, top = 0, pen = null;
  if (model.pending) {
    const l = landing(model.pending, { width, top: TOP + 8, memory: model.memory });
    return { height: l.end, shapes: l.out, pen: l.pen, groups: [], says: "" };
  }
  const { axes } = model, each = tall ? tall / axes.length : null;
  axes.forEach((ax, n) => {
    const id = `${String.fromCharCode(97 + n)}:`, h = head(ax, axes.length === 1 ? model.title : null, id), marks = key(ax);
    let x = 0, row = y + 7;
    if (h) { const t = fit(plainWords(h[0]), width, NAME, 500), keep = t.endsWith("…") ? t : h[0]; out.push(name(`${id}top`, 0, row, keep, { anchor: "start" })); x = widthOf(t, NAME, 500) + APART; top = Math.max(top, x - APART); }
    const need = sum(marks.map(([t]) => widthOf(t, SMALL) + 14 + GAP));
    if (marks.length && x + need > width) { x = 0; if (h) row += 20; }
    marks.forEach(([t, s], i) => { const k = fit(plainWords(t), width - x - 14, SMALL); out.push({ type: "dot", id: `${id}key:${i}`, x: x + DOT, y: row, r: DOT, fill: s }, words(`${id}key:${i}:n`, x + 14, row, k, { anchor: "start" })); x += widthOf(k, SMALL) + 14 + GAP; top = Math.max(top, x - GAP); });
    const r = one(ax, { width, tall: each, top: row - 7 + (h || marks.length ? TOP + 8 : 20), focus, round, memory: model.memory }, id);
    if (!r) return;
    out.push(...r.out);
    groups.push(...r.groups);
    wide = Math.max(wide, r.wide);
    pen ??= r.pen;
    y = r.end + (n < axes.length - 1 ? 32 : 0);
  });
  return { height: Math.max(40, y), wide: Math.max(wide, top), shapes: out, groups, pen: done ? pen : pen ?? { x: Math.min(width - 4, wide), y: out.find((s) => s.id === "a:line")?.y1 ?? y / 2 }, says: tells(model) };
}

/** In one sentence, for people who can't see it. */
function tells({ axes, title }) {
  return axes.map((ax) => {
    const t = title ?? ax.title ?? ax.y.name ?? "Chart", cats = places(ax);
    if (ax.pie) return `${t}: ${ax.pie.values.map((v, i) => `${ax.pie.names?.[i] ?? ""} ${say(v)}`).join(", ")}`;
    const s = ax.series[0];
    if (!s) return t;
    if (cats && cats.length <= 12 && ax.series.length <= 3) return `${t}: ${ax.series.map((q) => `${q.name && ax.series.length > 1 ? `${q.name}, ` : ""}${q.y.map((v, i) => `${cats[q.slot?.[i] ?? i]} ${say(v)}`).join(", ")}`).join("; ")}`;
    return `${t}: ${ax.series.map((q) => `${q.name ?? (q.type === "hist" ? "counts" : "a line")} from ${say(Math.min(...q.y))} to ${say(Math.max(...q.y))}`).join("; ")}`;
  }).map(plainWords).join(". ");
}
