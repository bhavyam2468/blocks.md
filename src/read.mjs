// A template: something ready-made to look at and to use, put together from the other kinds. One plain Markdown text, so
// that any model can write one without tools:
//
//   ---
//   id: half-adder-nand          its name, and how the chat's model asks for it
//   title, subject, about, asks  what it is and what people ask when it's what they need
//   ---
//   ## inputs                    what can be changed: A = switch(0), m = slider(1, 10, value=2, unit="kg")
//   ## work                      Python: whatever follows from the inputs
//   ## figure                    a part, in that kind's own language. {{ m*9.81 :.1f }} stands for a value
//   ## note aside                a part beside the one before it
//   ## checks                    A=1, B=1 -> S=0, C=1
//
//   ## data                      now: https://api.example.com/today?lat={{ lat }}     live JSON, if the page allows it
//   ## sample                    now: {"temp": 21}     what that looks like, for the checks and until it's there
//
//   open(text) -> { head, inputs, work, parts, checks, faults }    only taken apart; quick, and it never throws
//   at(tpl, set, { data }) -> { values, inputs, env, parts: [{ kind, code, model, aside, faults, line }], faults }
//                          what it is with the inputs at `set`: everything worked out and every part read
//   addresses(tpl, set) -> { name: url }
//   values(tpl, words) -> what of "A=1 v=40" can be set, as { A: 1, v: 40 }
//   checked(tpl) -> what its own checks find wrong
//
// Only the Python here runs, which can't reach anything and stops by itself (chart/python.mjs).

import { Arr, numpy, plain } from "../elements/chart/np.mjs";
import { elements } from "../elements/index.mjs";
import { math } from "../elements/chart/maths.mjs";
import { format, run, show, truth } from "../elements/chart/python.mjs";

/** Its own sections. Every other one is a part, named after an element. */
export const OWN = ["inputs", "data", "sample", "work", "checks"];
const isPart = (name) => elements.has(name);
const HEAD = ["id", "title", "subject", "about", "asks", "set", "by", "source"];
const NAME = /^[A-Za-z_]\w*$/;

// ---- Taken apart ----------------------------------------------------------------------------------

export function open(text) {
  const lines = String(text).replace(/\r/g, "").split("\n"), faults = [], tpl = { head: {}, inputs: [], data: [], sample: {}, work: "", workAt: 0, parts: [], checks: [], faults };
  let into = null, last = null, i = 0;
  while (i < lines.length && !lines[i].trim()) i++;
  if (/^---\s*$/.test(lines[i] ?? "")) i++;
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (/^---\s*$/.test(l) && !into) continue;
    const section = /^##\s+([a-z]+)(?:\s+(aside))?\s*$/i.exec(l), name = section?.[1].toLowerCase();
    if (section && (OWN.includes(name) || isPart(name))) {
      into = { name, aside: Boolean(section[2]), at: i + 1, lines: [] };
      (tpl.sections ??= []).push(into);
      continue;
    }
    if (section && !into?.name.match(/work|chart/)) { faults.push({ line: i, say: `There is no section "${section[1]}". There are: ${[...OWN, ...elements.keys()].join(", ")}.` }); into = { name: "?", at: i + 1, lines: [] }; continue; }
    if (into) { into.lines.push(l); continue; }
    if (!l.trim()) continue;
    const [, key, value] = /^([a-z]+)\s*:\s*(.*)$/i.exec(l) ?? [];
    if (key && HEAD.includes(key.toLowerCase())) { last = key.toLowerCase(); tpl.head[last] = last === "asks" ? value.split("|").map((s) => s.trim()).filter(Boolean) : value.trim().replace(/^(["'])(.*)\1$/, "$2"); }
    else if (last === "asks" && /^\s*-\s+/.test(l)) tpl.head.asks.push(l.replace(/^\s*-\s+/, "").trim().replace(/^(["'])(.*)\1$/, "$2"));
    else if (last && /^\s+\S/.test(l) && typeof tpl.head[last] === "string") tpl.head[last] += ` ${l.trim()}`;
    else faults.push({ line: i, say: key ? `There is no "${key}" at the head. There are: id, title, subject, about, asks.` : `"${l.trim().slice(0, 40)}" stands outside any section.` });
  }
  for (const s of tpl.sections ?? []) {
    const code = s.lines.join("\n").replace(/^\s*\n/, "").trimEnd(), at = s.at + (s.lines.findIndex((x) => x.trim()) > 0 ? s.lines.findIndex((x) => x.trim()) : 0);
    if (s.name === "inputs") tpl.inputs.push(...inputsIn(s.lines, s.at, faults));
    else if (s.name === "data") s.lines.forEach((l, n) => {
      if (!l.trim() || l.trim().startsWith("#")) return;
      const [, name, url] = /^\s*([A-Za-z_]\w*)\s*[:=]\s*(https:\/\/\S.*?)\s*$/.exec(l) ?? [];
      if (name) tpl.data.push({ name, url, line: s.at + n }); else faults.push({ line: s.at + n, say: "Data is a name and an https address: now: https://api.example.com/today?city={{ city }}" });
    });
    else if (s.name === "sample") {
      let name = null, text = "", from = 0;
      const end = () => { if (!name) return; try { tpl.sample[name] = JSON.parse(text); } catch { faults.push({ line: from, say: `The sample for ${name} isn't proper JSON.` }); } name = null; };
      s.lines.forEach((l, n) => { const m = /^([A-Za-z_]\w*)\s*[:=]\s*([[{"\d-].*)$/.exec(l); if (m) { end(); [, name, text] = m; from = s.at + n; } else if (name) text += `\n${l}`; });
      end();
    } else if (s.name === "work") { tpl.work = `${s.lines.join("\n").trimEnd()}\n`; tpl.workAt = s.at; } else if (s.name === "checks") s.lines.forEach((l, n) => { if (l.trim() && !/^\s*(#|\/\/)/.test(l)) tpl.checks.push({ line: s.at + n, text: l.trim().replace(/^[-*]\s+/, "") }); });
    else if (s.name !== "?") tpl.parts.push({ kind: s.name, aside: s.aside, code, line: at });
  }
  for (const d of tpl.data) if (!(d.name in tpl.sample)) faults.push({ line: d.line, say: `Under ## sample, give one real answer of ${d.name} as JSON: ${d.name}: {...}. It's shown until the live one is there.` });
  if (tpl.head.set) tpl.set = values(tpl, tpl.head.set);
  return tpl;
}

const LIMITS = { inputs: 8, options: 8, numbers: 24, words: 60 };
const INPUTS = {
  switch: ([value = 0], kw) => ({ type: "switch", value: +truth(kw.value ?? value) }),
  slider([min, max], kw) {
    if (typeof min !== "number" || typeof max !== "number" || min >= max) throw new Error("slider needs its least and its most: slider(1, 10, value=2)");
    const step = kw.step ?? (Number.isInteger(min) && Number.isInteger(max) && max - min >= 5 ? 1 : 10 ** Math.floor(Math.log10((max - min) / 50))), value = kw.value ?? min;
    if (!(step > 0)) throw new Error("A slider's step is above 0");
    if (value < min || value > max) throw new Error(`Its value ${value} is outside ${min} to ${max}`);
    return { type: "slider", min, max, step, value };
  },
  choice(all, kw) {
    const options = (Array.isArray(all[0]) ? all[0] : all).map(String);
    if (options.length < 2 || options.length > LIMITS.options) throw new Error(`choice has 2 to ${LIMITS.options} options`);
    const value = String(kw.value ?? options[0]);
    if (!options.includes(value)) throw new Error(`"${value}" isn't one of its options`);
    return { type: "choice", options, value };
  },
  numbers(all, kw) { const value = Array.isArray(all[0]) ? all[0] : all; if (!value.length || value.some((v) => typeof v !== "number")) throw new Error("numbers holds the numbers it starts with: numbers(5, 3, 8)"); return { type: "numbers", value: [...value], most: Math.min(LIMITS.numbers, kw.most ?? 12) }; },
  words: ([value = ""], kw) => ({ type: "words", value: String(value), most: Math.min(LIMITS.words, kw.most ?? 24) }),
  steps([count]) { if (typeof count !== "number" && !NAME.test(count ?? "")) throw new Error('steps needs how many there are, or the name in work that says it: steps("count")'); return { type: "steps", count, value: 0 }; },
};
function inputsIn(lines, from, faults) {
  const out = [];
  lines.forEach((raw, n) => {
    const l = raw.trim().replace(/^[-*]\s+/, "");
    if (!l || l.startsWith("#")) return;
    const line = from + n, bad = (say) => faults.push({ line, say });
    const [, name, type] = /^([A-Za-z_]\w*)\s*=\s*(\w+)\s*\(/.exec(l) ?? [];
    if (!name) return bad(`An input is a line such as A = switch(0). There are: ${Object.keys(INPUTS).join(", ")}.`);
    if (!INPUTS[type]) return bad(`There is no input "${type}". There are: ${Object.keys(INPUTS).join(", ")}.`);
    if (out.some((o) => o.name === name)) return bad(`There are two inputs named ${name}.`);
    try {
      let own;
      const said = run(l, { modules: { it: (args, kw) => { try { own = { ...INPUTS[type](args, kw), label: kw.label ?? (type === "steps" ? "Step" : name), unit: kw.unit ?? "" }; } catch (e) { own = { wrong: e.message }; } return 0; } }, names: { [type]: "it" } });
      if (said.faults.length) return bad(said.faults[0].say);
      if (!own || own.wrong) return bad(`${name}: ${own?.wrong ?? "it can't be read"}.`);
      out.push({ name, ...own, line });
    } catch (e) { bad(`${name}: ${e.message}`); }
  });
  if (out.length > LIMITS.inputs) faults.push({ line: from, say: `At most ${LIMITS.inputs} inputs. Keep those that show something.` });
  return out;
}

// ---- Values ---------------------------------------------------------------------------------------

/** What an input makes of what it's given; undefined when that's nothing it can be. */
export function fitting(input, v) {
  if (v === undefined || v === null) return undefined;
  const text = String(v).trim();
  switch (input.type) {
    case "switch": return /^(1|true|on|yes|high)$/i.test(text) ? 1 : /^(0|false|off|no|low)$/i.test(text) ? 0 : undefined;
    case "steps": case "slider": {
      const n = typeof v === "number" ? v : /^[-+]?(\d|\.\d)/.test(text) ? parseFloat(text) : NaN; // its unit may be behind it
      if (!Number.isFinite(n)) return undefined;
      return input.type === "steps" ? Math.max(0, Math.round(n)) : Math.min(input.max, Math.max(input.min, n));
    }
    case "choice": return input.options.find((o) => o === text) ?? input.options.find((o) => o.toLowerCase() === text.toLowerCase()); // "AA" and "Aa" can be two
    case "numbers": { const all = (Array.isArray(v) ? v : text.match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number).filter(Number.isFinite).slice(0, input.most); return all.length ? all : undefined; }
    default: return text.slice(0, input.most);
  }
}
/** "A=1, v = 40 m/s, xs=[5, 3, 8], word=\"level\"" -> what of it fits an input. */
export function values(tpl, words) {
  const out = {}, all = [...String(words ?? "").matchAll(/([A-Za-z_]\w*)\s*=\s*(\[[^\]]*\]|"[^"]*"|'[^']*'|[^,;=()\s]+(?=[\s,;)]|$))/g)];
  for (const [, name, raw] of all) {
    const input = tpl.inputs.find((i) => i.name === name) ?? tpl.inputs.find((i) => i.name.toLowerCase() === name.toLowerCase());
    const v = input && fitting(input, raw.replace(/^(["'])(.*)\1$/, "$2"));
    if (v !== undefined) out[input.name] = v;
  }
  return out;
}
export const starting = (tpl) => Object.fromEntries(tpl.inputs.map((i) => [i.name, tpl.set?.[i.name] ?? i.value]));

// ---- Worked out -----------------------------------------------------------------------------------

/** The places in a part's code that stand for a value: [{ from, to, text, spec }]. */
function holes(code) {
  return [...code.matchAll(/\{\{(?!\{)([^]*?)\}\}/g)].map((m) => {
    const [, text, spec = ""] = /^([^]*?)(?:\s*:\s*((?:[<>^])?[+,]?\d*,?(?:\.\d+)?[dfgeEsx%b]?))?$/.exec(m[1].trim()) ?? [null, m[1], ""];
    return { from: m.index, to: m.index + m[0].length, text: text.trim(), spec };
  });
}
/** A value as it's written into code: numbers without the dust of their sums. */
const said = (v, spec) => {
  if (v instanceof Arr) v = plain(v);
  if (spec) return format(v, spec);
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(+v.toPrecision(8));
  if (typeof v === "boolean") return v ? "1" : "0";
  if (Array.isArray(v)) return show(v.map((x) => (typeof x === "number" ? +x.toPrecision(8) : x)));
  return v === null || v === undefined ? "" : show(v);
};
const pythonicAll = (o) => Object.fromEntries(Object.entries(o).map(([n, v]) => [n, pythonic(v)]));
const copied = (v) => (Array.isArray(v) ? v.map(copied) : v instanceof Map ? new Map([...v].map(([k, x]) => [k, copied(x)])) : v);
/** JSON as Python has it: an object is a dict. */
const pythonic = (v) => (Array.isArray(v) ? v.map(pythonic) : v && typeof v === "object" ? new Map(Object.entries(v).map(([k, x]) => [k, pythonic(x)])) : v);
const python = (code, names) => run(code, { given: Object.fromEntries(Object.entries(names).map(([n, v]) => [n, copied(v)])), names: { np: "numpy", math: "math" }, modules: { numpy: numpy(), math: math() } });

/** The addresses its data comes from with the inputs at `set`: { name: url }. Whoever draws it decides whether to ask. */
export function addresses(tpl, set = {}) {
  const values = { ...starting(tpl), ...set }, out = {};
  for (const { name, url } of tpl.data) {
    let text = "", from = 0;
    for (const h of holes(url)) {
      const r = python(`_hole = (${h.text})`, values);
      if (r.faults.length) return { fault: `{{ ${h.text} }}: ${r.faults[0].say} Only inputs can stand in an address.` };
      text += url.slice(from, h.from) + encodeURIComponent(said(r.env.get("_hole"), h.spec));
      from = h.to;
    }
    out[name] = text + url.slice(from);
  }
  return out;
}

export function at(tpl, set = {}, { data = {}, kinds = elements } = {}) {
  const values = starting(tpl), faults = [];
  for (const i of tpl.inputs) { const v = fitting(i, set[i.name]); if (v !== undefined) values[i.name] = v; }
  // Circuits say what their wires carry; that's there for the sums and for every other part.
  const wires = {}, ready = new Map();
  for (const p of tpl.parts) {
    const kind = kinds.get(p.kind);
    if (!kind?.values) continue;
    const r = kind.read(p.code, { done: true });
    ready.set(p, r);
    if (!r.faults.some((x) => x.hides)) Object.assign(wires, kind.values(r.model, values));
  }
  const known = { ...pythonicAll({ ...tpl.sample, ...data }), ...Object.fromEntries(Object.entries(wires).filter(([n]) => !(n in values))), ...values };
  const wants = tpl.parts.map((p) => (ready.has(p) ? [] : holes(p.code)));
  let env = new Map(), inputs = tpl.inputs;
  const work = (all) => {
    const r = python(tpl.work, all);
    if (r.faults.length) faults.push({ line: Math.max(tpl.workAt, r.faults[0].line + tpl.workAt), say: `In work: ${r.faults[0].say}`, hides: true });
    return r;
  };
  let r = work(known);
  // How many steps there are may only come out of the sums.
  const step = inputs.find((i) => i.type === "steps");
  if (step && !faults.length) {
    const count = Math.round(typeof step.count === "number" ? step.count : Number(r.env.get(step.count)));
    if (!(count > 0)) faults.push({ line: step.line, say: `steps: there is no number named ${step.count} above 0 in work.`, hides: true });
    else {
      inputs = inputs.map((i) => (i === step ? { ...i, min: 0, max: count - 1, step: 1 } : i));
      if (values[step.name] > count - 1) { values[step.name] = known[step.name] = count - 1; r = work(known); }
    }
  }
  env = r.env;
  // Every {{ }} in one go: the sums are only done once.
  const all = wants.flatMap((hs, n) => hs.map((h, i) => `_${n}_${i} = (${h.text})`)), filled = all.length && !faults.length ? python(`${tpl.work}\n${all.join("\n")}`, known) : null, every = filled && !filled.faults.length ? filled.env : null;
  const parts = tpl.parts.map((p, n) => {
    const kind = kinds.get(p.kind), part = { kind: p.kind, aside: p.aside, line: p.line, faults: [], code: p.code, model: null };
    if (!kind) { part.faults.push({ line: p.line, say: `There is no ${p.kind} here.`, hides: true }); return part; }
    let read = ready.get(p);
    if (!read) {
      if (faults.length) return part;
      let code = "", from = 0;
      for (const [i, h] of wants[n].entries()) {
        let v = every?.get(`_${n}_${i}`);
        if (!every) { // one of them doesn't work: which?
          const own = python(`${tpl.work}\n_hole = (${h.text})`, known), wrong = own.faults[0];
          if (wrong) { part.faults.push({ line: p.line + p.code.slice(0, h.from).split("\n").length - 1, say: `{{ ${h.text} }}: ${wrong.say}`, hides: true }); return part; }
          v = own.env.get("_hole");
        }
        if ([plain(v)].flat(3).some((x) => typeof x === "number" && !Number.isFinite(x))) { part.faults.push({ line: p.line, say: `{{ ${h.text} }} isn't a number with these inputs. Keep them where it is one, or say something else there.`, hides: true }); return part; }
        code += p.code.slice(from, h.from) + said(v, h.spec);
        from = h.to;
      }
      part.code = code + p.code.slice(from);
      try { read = kind.read(part.code, { done: true }); } catch { read = { code: part.code, model: null, empty: true, faults: [{ line: 0, say: "This can't be read.", hides: true }] }; }
    }
    part.empty = read.empty;
    part.faults.push(...read.faults.map((x) => ({ ...x, line: p.line + x.line })));
    part.model = read.model && { ...read.model, now: { ...wires, ...values }, inputs: p.kind === "logic" ? read.model.inputs : tpl.inputs.map((i) => i.name) };
    return part;
  });
  return { values, inputs, env, wires, parts, faults, kinds };
}

// ---- Its own checks -------------------------------------------------------------------------------

/** "S=0, C=1" cut where a new name begins, not inside brackets or words. */
function pairs(text) {
  const out = [];
  let deep = 0, quote = "", from = 0;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (quote) { if (c === quote) quote = ""; continue; }
    if (c === '"' || c === "'") quote = c;
    else if ("([{".includes(c ?? " ")) deep++;
    else if (")]}".includes(c ?? " ")) deep--;
    else if (c === undefined || (c === "," && !deep)) { if (text.slice(from, i).trim()) out.push(text.slice(from, i).trim()); from = i + 1; }
  }
  return out;
}
export function checked(tpl) {
  const out = [];
  for (const { line, text } of tpl.checks) {
    const [given, then] = text.split(/\s*(?:->|=>|→)\s*/);
    if (!then) { out.push({ line, say: `A check is a line such as A=1, B=1 -> S=0, C=1.` }); continue; }
    const set = {};
    let odd = null;
    for (const p of pairs(given)) {
      const [, name, raw] = /^([A-Za-z_]\w*)\s*==?\s*([^]+)$/.exec(p) ?? [], input = tpl.inputs.find((i) => i.name === name), v = input && fitting(input, raw.replace(/^(["'])(.*)\1$/, "$2"));
      if (v === undefined || (input.type === "slider" && Math.abs(v - parseFloat(raw)) > 1e-9)) odd = name ? (input ? `${name} can't be ${raw}` : `There is no input ${name}`) : `"${p}" isn't a value for an input`;
      else set[name] = v;
    }
    if (odd) { out.push({ line, say: `In this check: ${odd}.` }); continue; }
    const now = at(tpl, set);
    if (now.faults.length) { out.push(...now.faults); continue; }
    for (const p of pairs(then)) {
      const [, what, sign, want] = /^([^]+?)\s*(==?|≈|~=|<=|>=|<|>)\s*([^=][^]*)$/.exec(p) ?? [];
      if (!what) { out.push({ line, say: `"${p}" isn't something to check. Write name=value.` }); continue; }
      const r = python(`${tpl.work}\n_a = (${what})\n_b = (${want})`, { ...pythonicAll(tpl.sample), ...now.wires, ...now.values });
      if (r.faults.length) { out.push({ line, say: `In this check: ${r.faults[0].say}` }); continue; }
      const [a, b] = ["_a", "_b"].map((n) => plain(r.env.get(n)));
      if (!holds(a, sign, b, want)) out.push({ line, say: `With ${given || "nothing changed"}, ${what} is ${said(a)}, not ${sign.length === 1 && "<>".includes(sign) ? `${sign} ` : ""}${want}. Either the check or the sums are wrong.` });
    }
  }
  return out;
}
function holds(a, sign, b, written) {
  if (sign === "<") return a < b;
  if (sign === ">") return a > b;
  if (sign === "<=") return a <= b;
  if (sign === ">=") return a >= b;
  if (typeof a === "boolean") a = +a;
  if (typeof b === "boolean") b = +b;
  if (typeof a === "number" && typeof b === "number") { // as exact as it's written: 3.14 holds for pi
    const digits = /\.(\d+)\s*$/.exec(written)?.[1].length;
    return Math.abs(a - b) <= Math.max(digits === undefined ? 0 : 0.5000001 * 10 ** -digits, 1e-9 * Math.max(1, Math.abs(b)));
  }
  return show(a, 1) === show(b, 1);
}
