// What the statements add up to: curves, shaded areas, points and sliders, each with a function that
// works it out. This half of the linter knows the whole: which letter is whose, what is defined, what is
// used by nothing.

import { CONSTANTS, FIGURES, Wrong, bare, compile, condition, free, tex, walk } from "./maths.mjs";

/** Letters that can run along the horizontal axis when a curve has no x, most likely first. */
const ALONG = ["x", "t", "theta", "q", "r", "V", "v", "d", "n", "s", "h", "m", "P", "f", "S"];
const RUNS = ["t", "theta", "u", "s"];
const FAMILY = 6;
const TRIG = /^(sin|cos|tan|sec|csc|cot)$/;

const isName = (t) => bare(t).v !== undefined;
const has = (tree, test) => { let yes = false; walk(tree, (t) => { yes ||= test(t); }); return yes; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** The tree with a name swapped for what it stands for. */
function swapped(t, name, by) {
  if (Array.isArray(t)) return t.map((x) => swapped(x, name, by));
  if (!t || typeof t !== "object") return t;
  if (t.v === name) return { group: by };
  return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === "object" ? swapped(v, name, by) : v]));
}

/** Sorts the statements into what they are. `s`: { line, parts, ops, conds, name, text } */
export function build(list, { done }) {
  const faults = [];
  const book = { funcs: new Map(), defs: new Map(), taken: new Set() };
  const model = { curves: [], regions: [], points: [], segments: [], sliders: [], xr: null, yr: null, axes: ["x", "y"], trig: false };
  const literal = new Map(), bounds = new Map(), lone = [], later = [];
  const fault = (s, say, hides = false) => faults.push({ line: s.line, say, hides });
  const attempt = (s, work) => { try { work(); } catch (e) { if (!(e instanceof Wrong)) throw e; if (done || !/never defined/.test(e.message)) fault(s, e.message); } };
  const value = (tree) => compile(tree, book)({});

  // ---- What is defined --------------------------------------------------------------------------

  let lastY = null;
  const rest = [];
  for (const s of list) {
    const { parts, ops } = s;
    const [left, right] = parts;
    const head = left && bare(left);
    if (ops[0] === "=" && right && head.user && head.args?.every(isName) && !["x", "y", "r"].includes(head.user)) {
      const name = head.user + "'".repeat(head.primes), params = head.args.map((a) => bare(a).v);
      let body = bare(right);
      if (lastY && !params.includes("y") && has(body, (t) => t.v === "y")) body = swapped(body, "y", lastY);
      // Given twice, both are drawn; whoever calls it after that means the latest.
      if (!head.primes) book.funcs.set(name, { params, body });
      rest.push({ ...s, fn: { name: head.user, primes: head.primes, params, body } });
      continue;
    }
    if (ops[0] === "=" && head?.user === "y" && head.primes && right) {
      // y' = 2y(1 − y), about the y above it.
      parts[0] = { v: "y'" };
      if (lastY) parts[1] = swapped(right, "y", lastY);
    } else if (ops[0] === "=" && right && head.fn && head.args.every(isName)) {
      parts[0] = { v: "y" };
      s.name ??= tex(head);
    }
    if (ops[0] === "=" && bare(parts[0]).v === "y" && right) lastY = bare(right);
    rest.push(s);
  }
  // A name given a plain number is a slider; given several, one curve for each.
  for (const s of rest) {
    const { parts, ops } = s;
    if (s.fn || ops.length !== 1 || ops[0] !== "=") continue;
    const name = bare(parts[0]).v;
    if (name === undefined || ["x", "y"].includes(name)) continue;
    const rhs = bare(parts[1]);
    if (rhs.tuple || rhs.list) continue;
    if (free(rhs, book).size === 0 && !has(rhs, (t) => t.user || t.cases)) {
      const v = value(rhs);
      if (!Number.isFinite(v)) continue;
      if (!literal.has(name)) literal.set(name, { values: [], line: s.line });
      const all = literal.get(name).values;
      if (!all.includes(v)) all.push(v);
      s.param = name;
      if (name in CONSTANTS) book.taken.add(name);
    }
  }
  // r = 1 is a circle, unless something else is measured with that r.
  if (literal.has("r") && !rest.some((s) => s.param !== "r" && s.parts.some((p) => free(p, book).has("r")))) { literal.delete("r"); for (const s of rest) if (s.param === "r") delete s.param; }
  // A name given something worked out from other names that have values.
  const named = new Map(); // name -> statement
  for (const s of rest) {
    if (s.fn || s.param || s.ops.length !== 1 || s.ops[0] !== "=") continue;
    const name = bare(s.parts[0]).v, rhs = bare(s.parts[1]);
    if (name === undefined || ["x", "y", "r"].includes(name) || rhs.tuple || rhs.list) continue;
    named.set(name, s);
  }
  const usedBy = (name, but) => rest.some((o) => o !== but && [...o.parts, ...o.conds.flatMap((c) => c.parts), ...(o.fn ? [o.fn.body] : [])].some((p) => has(p, (t) => t.v === name)));
  for (let again = true; again;) {
    again = false;
    for (const [name, s] of named) {
      const rhs = bare(s.parts[1]);
      const open = [...free(rhs, book)].filter((v) => !literal.has(v));
      if (open.some((v) => ["x", "y", "t", "theta"].includes(v))) continue;
      // With letters nobody gave a value, it is a curve over one of them, unless something else uses it.
      if (open.length && !usedBy(name, s)) continue;
      book.defs.set(name, rhs);
      s.derived = name;
      named.delete(name);
      again = true;
    }
  }
  // y1 = … may be used by name further on.
  for (const [name, s] of named) if (usedBy(name, s)) { book.defs.set(name, bare(s.parts[1])); s.alias = true; }

  // ---- What is drawn ----------------------------------------------------------------------------

  const unknown = new Set();
  const lists = new Map(), spots = new Map();
  /** The names a tree needs that aren't the ones it's drawn along; they become sliders. */
  const needs = (tree) => free(tree, book);
  const setLater = (names, along) => { for (const v of names) if (!along.includes(v) && !literal.has(v)) unknown.add(v); };
  const compileAll = (s, extra = []) => s.conds.filter((c) => c.ops.length).map((c) => {
    const vars = new Set(c.parts.flatMap((p) => [...needs(p)]));
    setLater(vars, ["x", "y", "t", "theta", ...extra]);
    return { test: condition(c, book), chain: c, vars };
  });
  const add = (s, curve) => {
    const label = s.name ?? curve.label;
    model.curves.push({ line: s.line, conds: [], ...curve, label, given: !!s.name });
  };
  const trig = (tree, along) => {
    const look = (t, seen) => has(t, (n) => {
      if (n.user && book.funcs.has(n.user) && !seen.has(n.user)) return look(book.funcs.get(n.user).body, new Set(seen).add(n.user));
      return TRIG.test(n.fn ?? "") && n.args.some((a) => needs(a).has(along));
    });
    if (look(tree, new Set())) model.trig = true;
  };
  /** y = tree, along a letter. */
  function explicit(s, tree, { along, label, out = "y" }) {
    const vars = needs(tree);
    // y = 2q + 3 runs along q. A curve named something else runs along whatever letter has no value.
    along ??= ["x", "t", "theta", "u"].find((v) => vars.has(v)) ?? ALONG.find((v) => vars.has(v) && !literal.has(v)) ?? (out !== "y" ? [...vars].find((v) => !literal.has(v)) : undefined);
    setLater(vars, [along]);
    const f = compile(tree, book), at = along ?? "x";
    const conds = compileAll(s, [at]);
    trig(tree, at);
    add(s, { type: "y", tree, along: at, out, flat: along === undefined, f, conds, vars: new Set([...vars, ...conds.flatMap((c) => [...c.vars])]), label });
  }
  /** "x - (-4) + (4)" is what numbers put into a formula look like; nobody writes that. */
  const written = (tree) => `$${tex(tree).replace(/([-+])\s*\((-?)([\d.]+)\)(?!\s*[\^({\d\w])/g, (_, sign, minus, n) => `${(sign === "-") === Boolean(minus) ? "+" : "-"} ${n}`)}$`;

  function figure(s, node) {
    const at = node.args.map(spot);
    if (node.figure === "polygon") model.segments.push({ line: s.line, at, closed: true });
    else {
      if (at.length !== 2) throw new Wrong(`${node.figure} takes two points.`);
      model.segments.push({ line: s.line, at, closed: false });
    }
  }
  /** A point, as two functions. */
  function spot(node) {
    const t = bare(node);
    if (t.v !== undefined && spots.has(t.v)) return spots.get(t.v);
    if (!t.tuple || t.tuple.length !== 2) throw new Wrong(t.v !== undefined ? `There is no point named ${t.v}. Write its two numbers in brackets.` : "A point is two numbers in brackets.");
    const vars = new Set(t.tuple.flatMap((p) => [...needs(p)]));
    setLater(vars, []);
    return { x: compile(t.tuple[0], book), y: compile(t.tuple[1], book), vars };
  }
  function tuple(s, node, name) {
    if (node.tuple.length !== 2) throw new Wrong("A point is two numbers in brackets.");
    const [a, b] = node.tuple.map(bare);
    if ((a.list || lists.has(a.v)) && (b.list || lists.has(b.v))) {
      const xs = a.list ?? lists.get(a.v), ys = b.list ?? lists.get(b.v);
      if (xs.length !== ys.length) throw new Wrong(`The two lists have ${xs.length} and ${ys.length} numbers. They must be the same length.`);
      xs.forEach((x, i) => tuple(s, { tuple: [x, ys[i]] }, null));
      return;
    }
    const vars = new Set([a, b].flatMap((p) => [...needs(p)]));
    const open = [...vars].filter((v) => !literal.has(v));
    const along = RUNS.find((v) => open.includes(v)) ?? (open.length === 1 && open[0].length === 1 ? open[0] : null);
    if (along) {
      setLater(vars, [along]);
      return void add(s, { type: "param", along, fx: compile(a, book), fy: compile(b, book), conds: compileAll(s, [along]), vars, label: undefined, trees: [a, b] });
    }
    const p = { ...spot(node), line: s.line, name: name ?? s.name, call: null, conds: compileAll(s), written: node.tuple };
    model.points.push(p);
    if (name) spots.set(name, p);
  }

  /** x = f(t) and y = g(t) are one curve. */
  const pairs = { x: [], y: [] };
  for (const s of rest) {
    if (s.fn || s.ops.length !== 1 || s.ops[0] !== "=") continue;
    const side = bare(s.parts[0]).v;
    if (side !== "x" && side !== "y") continue;
    const vars = needs(s.parts[1]);
    const along = RUNS.find((v) => vars.has(v) && !literal.has(v));
    if (along && !vars.has("x") && !vars.has("y")) pairs[side].push({ s, along });
  }
  for (const [i, { s, along }] of pairs.x.entries()) {
    const other = pairs.y[i];
    if (!other || other.along !== along) continue;
    attempt(s, () => {
      const a = s.parts[1], b = other.s.parts[1], vars = new Set([...needs(a), ...needs(b)]);
      setLater(vars, [along]);
      add(s, { type: "param", along, fx: compile(a, book), fy: compile(b, book), conds: [...compileAll(s, [along]), ...compileAll(other.s, [along])], vars, label: undefined, trees: [a, b] });
    });
    s.done = other.s.done = true;
  }
  // x = r cos r with r given a value is two numbers, not a curve.
  const wound = (side) => rest.find((s) => !s.done && s.ops[0] === "=" && bare(s.parts[0]).v === side && has(s.parts[1], (n) => TRIG.test(n.fn ?? "") && n.args.some((a) => [...needs(a)].some((v) => literal.has(v)))));
  const [across, upward] = [wound("x"), wound("y")];
  if (across && upward && ![across, upward].some((s) => [...needs(s.parts[1])].some((v) => !literal.has(v)))) {
    fault(across, "x and y are single numbers here. Write both with t, and give t no value.", true);
    across.done = upward.done = true;
  }

  for (const s of rest) {
    if (s.done) continue;
    attempt(s, () => {
      const { parts, ops } = s;
      if (s.fn) {
        const { name, primes, params, body } = s.fn, [along, ...others] = params;
        setLater(others, []);
        let tree = body, label = `$${name}${"′".repeat(primes)}(${along})$`;
        if (params.length === 1 && needs(body).size === 0 && literal.size === 0 && !has(body, (t) => t.user)) tree = body;
        return explicit(s, tree, { along, label, out: ALONG.includes(name) || name.length > 1 || "ghpfy".includes(name) ? "y" : name });
      }
      const [left, right] = parts.map(bare);
      if (!ops.length) return alone(s, left);
      if (s.param) return;
      const name = left.v;
      if (s.derived) return void later.push(s);
      if (ops[0] === "=" || ops[0] === ":") {
        if (name !== undefined && right.tuple && name !== "r") return tuple(s, right, name);
        if (name !== undefined && right.list) {
          if (right.list.every((t) => bare(t).tuple)) return right.list.forEach((t) => tuple(s, bare(t), null));
          return void lists.set(name, right.list);
        }
        if (left.user && left.args?.length === 2) return tuple(s, { tuple: left.args }, left.user);
        if (left.o === "*" && left.a.v !== undefined && left.a.v.length === 1 && left.b.group?.tuple) return tuple(s, left.b.group, left.a.v);
        const vars = needs(right);
        if (name === "r" && (vars.has("theta") || (!vars.has("x") && !vars.has("y")))) {
          setLater(vars, ["theta"]);
          return add(s, { type: "polar", along: "theta", f: compile(right, book), conds: compileAll(s, ["theta"]), vars, tree: right, label: written(right) });
        }
        if (name === "y'" || (name === "y" && !vars.has("y"))) return explicit(s, right, { label: written(right) });
        if (name === "x" && !vars.has("x")) {
          setLater(vars, ["y"]);
          return add(s, { type: "x", tree: right, flat: !vars.has("y"), along: "y", f: compile(right, book), conds: compileAll(s), vars, label: written(right) });
        }
        if (name !== undefined && !["x", "y", "r"].includes(name) && !vars.has(name) && !vars.has("y")) return explicit(s, right, { out: name, label: written(right) });
        if (right.v === "y" && !needs(left).has("y")) return explicit(s, left, { label: written(left) });
        return implicit(s, left, right);
      }
      region(s);
    });
  }

  function alone(s, t) {
    if (t.tuple) return tuple(s, t, s.name);
    if (t.list) return t.list.forEach((x) => (bare(x).tuple ? tuple(s, bare(x), null) : null));
    if (t.figure) return figure(s, t);
    if (t.o === "*" && t.a.v !== undefined && /^\p{Lu}/u.test(t.a.v) && t.b.group === undefined && t.b.tuple) return tuple(s, t.b, t.a.v);
    if (t.user && t.args && !t.args.some((a) => needs(a).has("x"))) {
      const f = book.funcs.get(t.user);
      if (f && t.args.length === 1) {
        setLater(needs(t.args[0]), []);
        const call = compile(t, book);
        model.points.push({ line: s.line, x: compile(t.args[0], book), y: call, name: null, call: tex(t), conds: [], vars: new Set([...needs(t.args[0]), ...needs(t)]) });
        return;
      }
    }
    const vars = needs(t);
    if (![...vars].some((v) => ["x", "t", "theta"].includes(v)) && !t.user) throw new Wrong("That line draws nothing. Write an equation or a function of x.");
    s.prefix = true;
    explicit(s, t, { label: written(t) });
  }

  function implicit(s, left, right) {
    const tree = { o: "-", a: left, b: right }, vars = needs(tree);
    if (!vars.has("x") && !vars.has("y")) throw new Wrong("That equation has no x or y in it, so there is nothing to draw.");
    setLater(vars, ["x", "y"]);
    const f = compile(tree, book), conds = compileAll(s);
    // In x alone it is where a curve crosses zero: the curve says more than lines standing at those places.
    if (!vars.has("y")) {
      const at = (x) => f(Object.assign(Object.fromEntries([...vars].map((v) => [v, literal.get(v)?.values[0] ?? 1])), { x }));
      if (Math.abs(at(2.3) - 2 * at(1.3) + at(0.3)) > 1e-6) return explicit(s, right.n === 0 ? left : tree, { along: "x", label: written(right.n === 0 ? left : tree) });
    }
    add(s, { type: "implicit", f, conds, vars, label: `${written(left)} = ${written(right)}`.replace("$ = $", " = ") });
  }

  function region(s) {
    const { parts, ops } = s;
    const vars = new Set(parts.flatMap((p) => [...needs(p)]));
    const ends = [parts[0], parts.at(-1)].map(bare);
    const fixed = (t) => needs(t).size === 0;
    // -5 <= x <= 5 is where to look, 0 <= a <= 10 how far a slider goes.
    if (parts.length === 3 && ends.every(fixed) && bare(parts[1]).v !== undefined && !s.conds.length) {
      const name = bare(parts[1]).v, [a, b] = ends.map(value), span = [Math.min(a, b), Math.max(a, b)];
      if (!(span[1] > span[0])) throw new Wrong("That range is empty.");
      if (literal.has(name)) return void bounds.set(name, span);
      if (name === "y") return void (model.yr = span);
      return void lone.push({ s, name, span, both: true });
    }
    if (parts.length === 2 && ops[0] !== "=") {
      const [a, b] = parts.map(bare);
      const name = a.v ?? b.v, other = a.v !== undefined ? b : a;
      if (name !== undefined && fixed(other)) {
        const low = (ops[0][0] === ">") === (a.v !== undefined), v = value(other);
        if (literal.has(name)) return void bounds.set(name, low ? [v, null] : [null, v]);
        return void lone.push({ s, name, span: low ? [v, null] : [null, v] });
      }
    }
    if (!vars.has("x") && !vars.has("y") && !vars.has("r")) throw new Wrong("That has no x or y in it, so there is nothing to shade.");
    shade(s);
  }
  function shade(s) {
    const { parts, ops } = s;
    const vars = new Set(parts.flatMap((p) => [...needs(p)]));
    setLater(vars, ["x", "y", "theta"]);
    const sides = ops.map((op, i) => {
      const [a, b] = op[0] === "<" ? [parts[i], parts[i + 1]] : [parts[i + 1], parts[i]];
      // Positive where it holds.
      return { f: compile({ o: "-", a: b, b: a }, book), strict: op.length === 1, a, b };
    });
    model.regions.push({ line: s.line, sides, conds: compileAll(s), vars, parts, ops });
  }

  // A limit on x (or on the letter the curves run along) is where to look when nothing is shaded; with
  // several areas about, x >= 0 is one of them.
  const areas = model.regions.length;
  for (const { s, name, span, both } of lone) {
    const along = model.curves.some((c) => c.along === name);
    const alsoBound = lone.some((o) => o.name === "y" || o.name !== name);
    if ((name === "x" || along) && (both || (!areas && !alsoBound && model.curves.length))) {
      if (name !== "x" && model.curves.some((c) => c.type !== "y" && c.along === name)) for (const c of model.curves) { if (c.along === name) c.range = span; }
      else model.xr = [span[0] ?? model.xr?.[0] ?? null, span[1] ?? model.xr?.[1] ?? null];
    } else if (name === "x" || name === "y") attempt(s, () => shade(s));
    else if (done) fault(s, `Nothing is drawn along ${name}. Leave that line out, or write it for x.`);
  }
  // An area of x alone is read off a curve: draw the curve too.
  if (!model.curves.length && model.regions.length === 1) {
    const [r] = model.regions;
    if (!r.vars.has("y") && r.parts.length === 2 && bare(r.parts[1]).n === 0) explicit({ line: r.line, conds: [], name: null }, r.parts[0], { along: "x", label: written(r.parts[0]) });
  }

  // ---- Sliders, families, and what nothing uses -------------------------------------------------

  const drawn = [...model.curves, ...model.regions, ...model.points, ...model.segments.flatMap((g) => g.at)];
  const used = new Set();
  const take = (v) => {
    if (used.has(v)) return;
    used.add(v);
    const d = book.defs.get(v);
    if (d) walk(d, (t) => t.v !== undefined && take(t.v));
  };
  for (const d of drawn) for (const v of d.vars ?? []) take(v);
  for (const s of rest) for (const p of [...s.parts, ...s.conds.flatMap((c) => c.parts), ...(s.fn ? [s.fn.body] : [])]) if (!s.param && !s.derived) walk(p, (t) => t.v !== undefined && take(t.v));
  for (const s of later) if (!used.has(s.derived) && done) fault(s, `Nothing uses ${s.derived}. Use it in an expression, or leave the line out.`);
  const whole = new Set();
  const exponents = (tree) => walk(tree, (t) => { if (t.o === "^" || t.fn === "factorial") for (const v of free(t.o ? t.b : t.args[0], book)) if (bare(t.o ? t.b : t.args[0]).v === v) whole.add(v); });
  for (const c of model.curves) if (c.tree) exponents(c.tree);

  const family = [];
  for (const [name, { values, line }] of literal) {
    if (!used.has(name)) { if (done) faults.push({ line, say: `Nothing uses ${name}. Put it into an expression, or leave the line out.`, hides: false }); continue; }
    if (values.length > 1) family.push({ name, values: values.slice(0, FAMILY) });
    else model.sliders.push(slider(name, values[0], bounds.get(name), whole.has(name)));
  }
  for (const name of unknown) if (!literal.has(name) && !book.defs.has(name) && !["x", "y"].includes(name)) model.sliders.push(slider(name, 1, bounds.get(name), name === "n" || whole.has(name)));
  if (family.length) expand(model, family);

  // Lines of one height or width, beside real curves, only point something out.
  const real = model.curves.some((c) => !c.flat);
  for (const c of model.curves) c.guide = real && !!c.flat && !c.conds.length;
  const alongs = new Set(model.curves.filter((c) => c.type === "y" && !c.flat).map((c) => c.along));
  const outs = new Set(model.curves.filter((c) => c.type === "y" && !c.flat).map((c) => c.out));
  if (alongs.size === 1) model.axes[0] = [...alongs][0];
  if (outs.size === 1) model.axes[1] = [...outs][0];
  return { model, faults, book };
}

/** How far a slider goes, and in what steps. */
function slider(name, value, bound, whole) {
  const letter = name.split("_")[0];
  const round = (v) => { const ten = 10 ** Math.floor(Math.log10(Math.abs(v) || 1)); return [1, 2, 5, 10].map((n) => n * ten).find((n) => n >= Math.abs(v) * 0.999); };
  const count = whole && Number.isInteger(value);
  let min, max;
  if (!value) [min, max] = count ? [0, 10] : [-10, 10];
  else {
    const far = count ? Math.max(10, round(value * 2)) : Math.max(5, round(value * 2.5));
    // A coefficient may change sign; a length, a time or a temperature that was given positive may not.
    [min, max] = /^[abcdhkm]$/.test(letter) && !count ? [-far, far] : value > 0 ? [0, far] : [-far, 0];
    if (count && value > 0) min = Math.min(1, value);
  }
  if (bound) [min, max] = [bound[0] ?? Math.min(min, value), bound[1] ?? Math.max(max, value)];
  let step = count ? 1 : (round((max - min) / 200) || 0.1);
  // The value it was given has to be one the slider can stand on.
  while (!count && Math.abs((value - min) / step - Math.round((value - min) / step)) > 1e-6 && step > (max - min) / 1e6) step /= 10;
  return { name, value, min: Math.min(min, value), max: Math.max(max, value), step: +step.toPrecision(3) };
}

/** One curve for each value of the letters that were given several. */
function expand(model, family) {
  for (const list of ["curves", "regions", "points"]) {
    model[list] = model[list].flatMap((item) => {
      const mine = family.filter((f) => item.vars?.has(f.name));
      if (!mine.length) return item;
      // Lists of the same length go together, value by value.
      const together = mine.every((f) => f.values.length === mine[0].values.length);
      let sets = together ? mine[0].values.map((_, i) => Object.fromEntries(mine.map((f) => [f.name, f.values[i]])))
        : mine.reduce((all, f) => all.flatMap((set) => f.values.map((v) => ({ ...set, [f.name]: v }))), [{}]);
      return sets.slice(0, FAMILY).map((env) => ({ ...item, env, label: Object.entries(env).map(([k, v]) => `$${tex({ v: k })}$ = ${v}`).join(", "), given: true }));
    });
  }
}
