// Whether a template is fit for the library, without anyone looking at it. What it says goes back to whoever wrote it,
// so every line of it says what to do.
//
//   lint(text, { others }) -> { id, title, wrong: ["…"], tpl }      wrong: empty, and it can go in
//   split(text) -> [text]       the templates in what a model answered, whatever else it said around them
//   alike(tpl, others)          the one there is already that's nearly the same, or null
//
// It's opened with its inputs at their ends, in the middle and at every choice; each time every part has to be read
// without a fault, stay inside its place in three widths with no words on each other, and its own checks have to hold.

import { elements } from "../elements/index.mjs";
import { label, labelWidth, plain } from "../elements/kit/label.mjs";
import { numbersOf } from "../elements/kit/draw.mjs";
import { inputsOf } from "../elements/table/kind.mjs";
import { addresses, at, checked, open, starting } from "./read.mjs";

const WIDTHS = [300, 640, 900], TRIES = 48, SAME = 0.6, MOST = { parts: 5, chars: 9000, says: 6 };
const NAME = /^[a-z0-9]+(-[a-z0-9]+){1,6}$/;

export function split(text) {
  const lines = String(text).replace(/\r/g, "").split("\n").map((l) => l.replace(/^\u200b/, "")), out = [];
  let own = null;
  const end = () => { if (own) { while (own.length && (!own.at(-1).trim() || /^\s*(-{3,}|`{3,}|~{3,})\s*$/.test(own.at(-1)))) own.pop(); out.push(own.join("\n") + "\n"); own = null; } };
  lines.forEach((l, i) => {
    if (/^\s*(["'*]*)id\1\s*:\s*\S/.test(l) && !(own && own.length < 3)) { end(); own = ["---", l.trim()]; return; }
    if (!own) return;
    if (/^\s*(`{3,}|~{3,})/.test(l)) { if (/^\s*(`{3,}|~{3,})\s*$/.test(l) && own.some((x) => x.startsWith("## "))) end(); return; } // its fence ends: what follows is talk
    if (/^---\s*$/.test(l) && /^\s*id\s*:/.test(lines[i + 1] ?? "")) return end();
    own.push(l);
  });
  end();
  return out;
}

const SMALL = new Set("a an and the of for to in on with by from is are what how why does do show me make draw explain between vs it its as at be or".split(" "));
const wordsOf = (t) => new Set(String(t).toLowerCase().match(/[a-z0-9]+/g)?.filter((w) => !SMALL.has(w)).map((w) => w.replace(/(ies)$/, "y").replace(/(?<=\w{3})s$/, "")) ?? []);
const share = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / (Math.min(a.size, b.size) || 1) * (Math.min(a.size, b.size) > 1 ? 1 : 0.5); };
/** The same by its name, or by title and what people ask for it. */
export function alike({ head }, others) {
  const title = wordsOf(`${head.title} ${head.id?.replace(/-/g, " ")}`);
  for (const o of others) {
    if (o.head.id === head.id) return o;
    const theirs = wordsOf(`${o.head.title} ${o.head.id.replace(/-/g, " ")}`);
    if (Math.max(title.size, theirs.size) && [...title].filter((w) => theirs.has(w)).length / new Set([...title, ...theirs]).size >= SAME) return o;
    const asks = (head.asks ?? []).filter((q) => o.head.asks.some((p) => p.toLowerCase().trim() === q.toLowerCase().trim()));
    if (asks.length > 1) return o;
  }
  return null;
}

/** What's wrong with a picture, whatever kind it is. */
function messy({ shapes, height }, width) {
  const all = shapes.filter((s) => s.type === "text" && s.text && (s.opacity ?? 1) > 0.05).map((s) => {
    const g = numbersOf(s), w = labelWidth(label(s.text), g.size, s.weight), x = s.anchor === "start" ? g.x : s.anchor === "end" ? g.x - w : g.x - w / 2;
    return { t: plain(s.text), x0: x, x1: x + w, y0: g.y - g.size * 0.42, y1: g.y + g.size * 0.42 };
  });
  if (shapes.some((s) => Object.values(numbersOf(s)).some((v) => !Number.isFinite(v)) || /NaN|undefined|Infinity/.test(s.d ?? ""))) return "something in it has no place: a value it's drawn with isn't a number";
  const raw = all.find((b) => /\$[^$]*\$|\\[a-z]/i.test(b.t.replace(/\$\s?\d/g, "")));
  if (raw) return `"${raw.t}" shows its code. Maths goes between $ signs with no space just inside them, and only common LaTeX works`;
  const out = all.find((b) => b.x0 < -3 || b.x1 > width + 3 || b.y0 < -4 || b.y1 > height + 4);
  if (out) return `"${out.t}" doesn't fit in it. Make it shorter`;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (a.x0 < b.x1 - 3 && b.x0 < a.x1 - 3 && a.y0 < b.y1 - 2 && b.y0 < a.y1 - 2) return `"${a.t}" stands on "${b.t}". Move one of them or make it shorter`; }
  return null;
}

/** The inputs' values it's tried with: everything on its own first, then the corners together. */
function tries(tpl) {
  const from = starting(tpl), of = (i) => (i.type === "switch" ? [0, 1] : i.type === "choice" ? i.options : i.type === "slider" ? [i.min, i.max, i.min + Math.round((i.max - i.min) / 2 / i.step) * i.step] : i.type === "steps" ? [0, 1, 2, 5, 1e6] : i.type === "numbers" ? [i.value, [1], [2, 2, 1], Array.from({ length: i.most }, (_, n) => (n * 7) % 10)] : [i.value, "a", "W".repeat(i.most)]);
  const all = [{}];
  for (const i of tpl.inputs) for (const v of of(i)) all.push({ [i.name]: v });
  let corners = [{}];
  for (const i of tpl.inputs) corners = corners.flatMap((c) => of(i).slice(0, i.type === "slider" ? 2 : 3).map((v) => ({ ...c, [i.name]: v }))).slice(0, 256);
  const step = Math.max(1, corners.length / Math.max(1, TRIES - all.length));
  for (let n = 0; n < corners.length && all.length < TRIES; n += step) all.push(corners[Math.floor(n)]);
  return all.map((t) => ({ ...from, ...t }));
}
const named = (tpl, set) => { const from = starting(tpl), other = Object.entries(set).filter(([n, v]) => JSON.stringify(v) !== JSON.stringify(from[n])); return other.length ? ` with ${other.map(([n, v]) => `${n}=${Array.isArray(v) ? `[${v}]` : String(v).slice(0, 20)}`).join(", ")}` : ""; };

export function lint(text, { kinds = elements, others = [] } = {}) {
  const tpl = open(text), { head } = tpl, wrong = [], say = (line, what) => { const s = line === null ? what : `Line ${line + 1}: ${what}`; if (!wrong.includes(s)) wrong.push(s); };
  const done = () => ({ id: head.id ?? "", title: head.title ?? "", wrong: wrong.slice(0, MOST.says), tpl });
  for (const f of tpl.faults) say(f.line, f.say);
  // What it says of itself is all it's ever found by.
  if (!NAME.test(head.id ?? "")) say(null, "id: two to seven short words in lower case with - between them.");
  if (!head.title || head.title.length > 60) say(null, "title: what it is, in at most 60 letters.");
  if (!head.subject || head.subject.length > 40) say(null, "subject: the field it belongs to, in one to three words.");
  if (!head.about || head.about.length < 40 || head.about.length > 260) say(null, "about: one or two sentences, 40 to 260 letters, that say what it shows and what can be changed.");
  if (!(head.asks?.length >= 4) || head.asks.some((q) => q.length < 6 || q.length > 140)) say(null, "asks: at least four different ways someone would ask for this, on lines starting with - .");
  else if (new Set(head.asks.map((q) => [...wordsOf(q)].sort().join(" "))).size < head.asks.length) say(null, "asks: two of them are the same words. Say it the way different people would.");
  if (/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(text)) say(null, "No emoji anywhere.");
  if (text.length > MOST.chars) say(null, `It's too long. Keep it under ${MOST.chars} letters.`);
  if (!tpl.parts.length) say(null, "It has no parts. Add at least one, such as ## figure.");
  if (tpl.parts.length > MOST.parts) say(null, `At most ${MOST.parts} parts.`);
  if (tpl.parts.length && tpl.parts.every((p) => p.kind === "note")) say(null, "Only notes is only text. Add something to look at.");
  if (tpl.parts[0]?.aside) say(tpl.parts[0].line - 1, "The first part can't be aside: there's nothing beside it.");
  const twin = head.id && alike(tpl, others);
  if (twin) say(null, `This is in the library already, as "${twin.head.id}" (${twin.head.title}). Make something else.`);
  if (wrong.length) return done();

  const first = at(tpl, {});
  for (const f of [...first.faults, ...first.parts.flatMap((p) => p.faults)]) say(f.line, f.say);
  first.parts.forEach((p) => { if (p.empty && !p.faults.length) say(p.line, `Nothing is drawn in ${p.kind}.`); });
  if (wrong.length) return done();

  for (const set of tries(tpl)) {
    const now = at(tpl, set), where = named(tpl, now.values);
    for (const f of now.faults) say(f.line, `${f.say}${where && ` (${where.trim()})`}`);
    for (const p of now.parts) {
      for (const f of p.faults) say(f.line, `${f.say}${where && ` (${where.trim()})`}`);
      if (p.empty && !p.faults.length) say(p.line, `Nothing is drawn in ${p.kind}${where}.`);
      if (!p.model || p.empty || p.faults.length) continue;
      const kind = kinds.get(p.kind);
      for (const width of WIDTHS) {
        let out, odd = null;
        try { out = kind.shapes(p.model, { width, done: true, tall: null, state: {} }); } catch { odd = "it can't be drawn"; }
        // Kinds that are moved around in are made smaller to fit, or pulled (kit/stage.mjs).
        odd ??= messy(out, Math.max(width, out.wide ?? 0)) ?? (out.height > (width < 400 ? 3000 : 1400) ? "it's far too tall" : null);
        if (odd) { say(p.line, `In ${p.kind}${where}, ${width} wide: ${odd}.`); break; }
      }
    }
    if (wrong.length >= MOST.says) return done();
  }
  if (tpl.data.length) { const to = addresses(tpl); if (to.fault) say(tpl.data[0].line, to.fault); }
  // Everything that can be set has to do something.
  const from = { ...first.values };
  for (const i of first.inputs) {
    if (tpl.data.some((d) => new RegExp(`\\{\\{[^}]*\\b${i.name}\\b`).test(d.url))) continue; // it asks for other data
    if (first.parts.some((p) => p.kind === "logic" && p.model.inputs.includes(i.name))) continue;
    const others = tries(tpl).filter((t) => JSON.stringify(t[i.name]) !== JSON.stringify(from[i.name]));
    if (!others.some((t) => { const a = at(tpl, t), b = at(tpl, { ...t, [i.name]: from[i.name] }); return JSON.stringify(a.parts.map((p) => p.code)) !== JSON.stringify(b.parts.map((p) => p.code)); }) && !first.parts.some((p) => p.kind === "table" && inputsOf(p.model).includes(i.name))) say(i.line, `Changing ${i.name} changes nothing. Use it in a part, or leave it out.`);
  }
  for (const p of first.parts) if (p.kind === "logic") for (const n of p.model.inputs) { const i = tpl.inputs.find((x) => x.name === n); if (!i || i.type !== "switch") say(p.line, `The circuit's input ${n} needs a switch of the same name under ## inputs: ${n} = switch(0)`); }

  // A truth table is checked against what it's the truth about.
  first.parts.forEach((p, n) => {
    if (p.kind !== "table" || !p.model?.head) return;
    const names = inputsOf(p.model), others = p.model.head.map((c, j) => (names[j] ? null : [...first.env.keys()].includes(plain(c.text)) && !/\{\{/.test(tpl.parts[n].code) ? plain(c.text) : null));
    if (!names.some(Boolean) || !others.some(Boolean)) return;
    for (const r of p.model.rows) {
      const set = Object.fromEntries(names.flatMap((name, j) => (name ? [[name, r[j].text]] : []))), now = at(tpl, set);
      others.forEach((name, j) => { const v = name && now.env.get(name); if (name && typeof v === "number" && Number.isFinite(Number(r[j].text)) && Math.abs(v - Number(r[j].text)) > 0.5 * 10 ** -(/\.(\d+)$/.exec(r[j].text)?.[1].length ?? 0) + 1e-9) say(p.line, `In the table, ${Object.entries(set).map(([a, b]) => `${a}=${b}`).join(", ")} says ${name} is ${r[j].text}, but it comes out as ${+v.toPrecision(6)}.`); });
    }
  });

  if (tpl.checks.length < (tpl.inputs.length || tpl.work.trim() ? 3 : 0)) say(null, "## checks: at least three, with answers you know from somewhere else than the code, such as a textbook: A=1, B=1 -> S=0, C=1");
  for (const f of checked(tpl)) say(f.line, f.say);
  return done();
}
