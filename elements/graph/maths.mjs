// One expression of maths: its words, its tree, and a function that works it out. Written by hand
// because the window's security policy forbids eval, and because the linter has to know which word was
// wrong, not only that something was.
//
//   tokens(text, known)          known: { funcs, names } the code defines itself
//   parse(tokens)                -> { parts, ops }   a chain: a, or a = b, or 0 < x <= 3
//   compile(tree, book)          -> (scope) => number. book: { funcs: name -> { params, body }, defs: name -> tree }
//   free(tree, book)             the names it needs a value for
//   tex(tree)                    as a label writes it

/** What's wrong, in words that can go to the model as they are. */
export class Wrong extends Error {}

const BUILT = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: (v) => 1 / Math.cos(v), csc: (v) => 1 / Math.sin(v), cot: (v) => 1 / Math.tan(v),
  asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh,
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2,
  floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign, min: Math.min, max: Math.max, atan2: Math.atan2, pow: (a, b) => power(a, b),
  mod: (a, b) => a - b * Math.floor(a / b), root: (a, n) => power(a, 1 / n), factorial: (v) => factorial(v),
};
const ALIAS = { arcsin: "asin", arccos: "acos", arctan: "atan", ceiling: "ceil", sgn: "sign", cosec: "csc", arsinh: "asinh", arcosh: "acosh", artanh: "atanh" };
/** Drawn, not worked out: lines.mjs reads these. */
export const FIGURES = ["segment", "line", "polygon"];
export const CONSTANTS = { pi: Math.PI, e: Math.E, inf: Infinity };
const GREEK = ["alpha", "beta", "gamma", "delta", "epsilon", "theta", "lambda", "mu", "omega", "phi", "psi", "sigma", "rho", "tau", "eta", "kappa", "nu", "xi", "Delta", "Omega", "Phi"];
const WORDS = [...Object.keys(BUILT), ...Object.keys(ALIAS), ...GREEK, ...FIGURES, "pi", "inf"].sort((a, b) => b.length - a.length);
export const isFunction = (name) => name in BUILT || name in ALIAS;

export function power(a, b) {
  if (a >= 0 || Number.isInteger(b)) return a ** b;
  // A cube root of a negative number is real, and x^(1/3) is meant to be drawn on both sides.
  for (let q = 3; q <= 9; q += 2) {
    const p = b * q;
    if (Math.abs(p - Math.round(p)) < 1e-9) return (Math.round(p) % 2 ? -1 : 1) * (-a) ** b;
  }
  return NaN;
}
function factorial(v) {
  if (!Number.isInteger(v) || v < 0 || v > 170) return NaN;
  let out = 1;
  for (let i = 2; i <= v; i++) out *= i;
  return out;
}

const TOKEN = /\s*(?:((?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?)|(\p{L}+)|(<=|>=|!=|[-+*/^=<>()[\]{}|,!':;√])|(\S))/uy;

/** A run of letters is one name, or several multiplied: `xy`, `2pix`, `xsin`. */
function split(run, known, called, out, space) {
  if (known.funcs.has(run) || known.names.has(run)) return void out.push({ t: "name", v: run, space });
  if (isFunction(run) || FIGURES.includes(run)) return void out.push({ t: "name", v: run, space });
  if (called && run.length > 2 && !WORDS.some((w) => run.endsWith(w))) throw new Wrong(`There is no function ${run}. Write it out with sqrt, sin, ln, exp or abs.`);
  // Vmax, Km: one quantity, the way science writes it.
  if (/^\p{Lu}\p{Ll}{1,3}$/u.test(run) && !WORDS.some((w) => run.startsWith(w))) return void out.push({ t: "name", v: run, space });
  let loose = 0;
  for (let i = 0; i < run.length;) {
    const word = [...known.funcs, ...known.names].find((w) => w.length > 1 && run.startsWith(w, i)) ?? WORDS.find((w) => run.startsWith(w, i));
    const v = word ?? run[i];
    loose = word ? 0 : loose + 1;
    if (loose > 3) throw new Wrong(`"${run}" is not maths. Write only expressions, one on each line.`);
    out.push({ t: "name", v, space: i ? false : space });
    i += v.length;
  }
}

export function tokens(text, known = { funcs: new Set(), names: new Set() }) {
  const out = [];
  TOKEN.lastIndex = 0;
  for (let m; (m = TOKEN.exec(text));) {
    const space = /^\s/.test(m[0]);
    if (m[1]) out.push({ t: "num", v: +m[1], space });
    else if (m[2]) {
      let run = m[2];
      // Its number or what's written under it belongs to the last letter: v0, x_1, V_max.
      const sub = /^(?:((?:_[\p{L}\d]+)+)|(\d+(?![\d.])))/u.exec(text.slice(TOKEN.lastIndex));
      const under = sub?.[1]?.slice(1) ?? sub?.[2];
      if (sub && !(run === "log" && /^(2|10)$/.test(under))) {
        TOKEN.lastIndex += sub[0].length;
        if (run === "log") { out.push({ t: "name", v: "log", base: under, space }); continue; }
        split(run, known, false, out, space);
        out.at(-1).v += `_${under}`;
      } else {
        if (sub) { run += under; TOKEN.lastIndex += sub[0].length; }
        split(run, known, text[TOKEN.lastIndex] === "(", out, space);
      }
    } else if (m[3]) out.push({ t: "op", v: m[3], space });
    else throw new Wrong(`"${m[4]}" can't be used in an expression.`);
  }
  // A name is a function's when it's called: one the code defines, or f, g and h, which nobody multiplies by.
  out.forEach((t, i) => {
    if (t.t === "name" && ["(", "'"].includes(out[i + 1]?.v) && (known.funcs.has(t.v) || out[i + 1].v === "'" || (/^[fgh]$/.test(t.v) && !known.names.has(t.v)))) t.func = true;
  });
  return out;
}

const num = (v) => ({ n: v });
const op = (o, a, b) => ({ o, a, b });
const RELATIONS = ["=", "<", ">", "<=", ">="];

export function parse(list) {
  let i = 0, bars = 0;
  const peek = () => list[i], is = (v) => list[i]?.t === "op" && list[i].v === v;
  const eat = (v) => (is(v) ? (i++, true) : false);
  // A bracket left open at the end of a line closes there.
  const close = (v) => { if (!eat(v) && i < list.length) throw new Wrong(`A ${v} is missing.`); };
  const many = (end) => {
    const all = [expression()];
    while (eat(",") || eat(";")) all.push(expression());
    close(end);
    return all;
  };

  function expression() {
    let a = term();
    while (is("+") || is("-")) a = op(list[i++].v, a, term());
    return a;
  }
  /** Whether what comes next is multiplied on without a sign. */
  const joins = () => { const t = peek(); return t && (t.t === "num" || t.t === "name" || ["(", "√", "["].includes(t.v) || (t.v === "|" && !bars) || (t.v === "{" && i > 0)); };
  function term() {
    let a = unary();
    for (;;) {
      if (is("*") || is("/")) a = op(list[i++].v, a, unary());
      else if (joins()) a = op("*", a, powered());
      else return a;
    }
  }
  function unary() {
    if (eat("-")) return { neg: unary() };
    if (eat("+")) return unary();
    return powered();
  }
  function powered() {
    const a = postfix();
    if (!eat("^")) return a;
    let b = unary();
    // e^-2t and e^0.5x: nobody means (e^-2)·t.
    const bare = b.neg ?? b;
    if (a.v === "e" && bare.n !== undefined && peek()?.t === "name" && !peek().space) b = op("*", b, powered());
    return op("^", a, b);
  }
  function postfix() {
    let a = primary();
    while (eat("!")) a = { fn: "factorial", args: [a] };
    return a;
  }
  /** What a function takes when it isn't in brackets: `sin 2x` is the sine of 2x, `sin x cos x` two of them. */
  function loose() {
    let a = unary();
    while (joins() && !(peek().t === "name" && isFunction(peek().v)) && !is("(")) a = op("*", a, powered());
    return a;
  }
  function call({ v: name, base }) {
    let fn = ALIAS[name] ?? name, raise = null;
    if (eat("^")) raise = unary();
    if (raise?.neg?.n === 1 && ["sin", "cos", "tan"].includes(fn)) { fn = `a${fn}`; raise = null; }
    let args;
    if (eat("(")) args = many(")");
    else if (eat("{")) args = many("}");
    else if (peek()) args = [loose()];
    else throw new Wrong(`${name} needs something in brackets after it.`);
    let out = { fn, args };
    if (base) out = op("/", { fn: "ln", args }, { fn: "ln", args: [num(+base || Math.E)] });
    else if (args.length < BUILT[fn].length && fn !== "min" && fn !== "max") throw new Wrong(`${name} needs ${BUILT[fn].length} values in its brackets.`);
    return raise ? op("^", out, raise) : out;
  }
  function primary() {
    const t = list[i++];
    if (!t) throw new Wrong("Something is missing at the end of this line.");
    if (t.t === "num") return num(t.v);
    if (t.t === "name") {
      if (isFunction(t.v)) return call(t);
      if (FIGURES.includes(t.v)) { if (!eat("(")) throw new Wrong(`${t.v} needs its points in brackets.`); return { figure: t.v, args: many(")") }; }
      let primes = 0;
      while (eat("'")) primes++;
      if (t.func || primes) {
        if (!eat("(")) return { user: t.v, primes, args: null };
        return { user: t.v, primes, args: many(")") };
      }
      return { v: t.v };
    }
    if (t.v === "(") {
      const all = many(")");
      return all.length > 1 ? { tuple: all } : { group: all[0] };
    }
    if (t.v === "[") return { list: many("]") };
    if (t.v === "|") {
      bars++;
      const a = expression();
      bars--;
      close("|");
      return { fn: "abs", args: [a] };
    }
    if (t.v === "√") return { fn: "sqrt", args: [powered()] };
    if (t.v === "{") return braces();
    throw new Wrong(`There is something missing before "${t.v}".`);
  }
  /** `{x<0: -1, 1}`, or only brackets that group. */
  function braces() {
    const cases = [];
    let other = null;
    do {
      const first = chain();
      if (eat(":")) cases.push([first, expression()]);
      else if (first.ops.length) cases.push([first, num(1)]);
      else other = first.parts[0];
    } while (eat(","));
    close("}");
    return cases.length ? { cases, other } : { group: other };
  }
  function chain() {
    const parts = [expression()], ops = [];
    while (RELATIONS.includes(peek()?.v) && peek().t === "op") { ops.push(list[i++].v); parts.push(expression()); }
    return { parts, ops };
  }
  const out = chain();
  if (i < list.length) throw new Wrong(`"${list[i].v}" doesn't belong there.`);
  return out;
}

/** The tree with brackets that only group taken off. */
export const bare = (t) => (t.group ? bare(t.group) : t);
const inside = (t) => (t.neg ? [t.neg] : t.group ? [t.group] : t.o ? [t.a, t.b] : t.tuple ?? t.list ?? t.args ?? (t.cases ? [...t.cases.flatMap(([c, v]) => [...c.parts, v]), ...(t.other ? [t.other] : [])] : []));

export function free(tree, book, out = new Set(), seen = new Set()) {
  if (tree.v !== undefined) {
    if (tree.v in CONSTANTS && !book.taken?.has(tree.v)) return out;
    const def = book.defs.get(tree.v);
    if (def && !seen.has(tree.v)) free(def, book, out, new Set(seen).add(tree.v));
    else if (!def) out.add(tree.v);
    return out;
  }
  if (tree.user) {
    const f = book.funcs.get(tree.user);
    if (f && !seen.has(tree.user)) {
      const inner = free(f.body, book, new Set(), new Set(seen).add(tree.user));
      for (const v of inner) if (!f.params.includes(v)) out.add(v);
    }
  }
  for (const t of inside(tree)) free(t, book, out, seen);
  return out;
}
/** Every function and figure a tree calls on, for the checks. */
export function walk(tree, visit) {
  visit(tree);
  for (const t of inside(tree)) walk(t, visit);
}

const TESTS = { "=": (a, b) => Math.abs(a - b) < 1e-9, "<": (a, b) => a < b, ">": (a, b) => a > b, "<=": (a, b) => a <= b + 1e-9, ">=": (a, b) => a >= b - 1e-9 };

/** A chain's test: whether all of it holds. */
export function condition({ parts, ops }, book, open) {
  const all = parts.map((p) => compile(p, book, open));
  return (s) => {
    let a = all[0](s);
    for (let i = 0; i < ops.length; i++) {
      const b = all[i + 1](s);
      if (!TESTS[ops[i]](a, b)) return false;
      a = b;
    }
    return true;
  };
}

/** `open`: the definitions being built right now, so that one that needs itself stops. */
export function compile(t, book, open = new Set()) {
  const go = (x) => compile(x, book, open);
  if (t.n !== undefined) return () => t.n;
  if (t.v !== undefined) {
    const name = t.v, def = book.defs.get(name);
    if (def) {
      if (open.has(name)) throw new Wrong(`${name} is defined by itself.`);
      return compile(def, book, new Set(open).add(name));
    }
    if (name in CONSTANTS && !book.taken?.has(name)) { const v = CONSTANTS[name]; return () => v; }
    return (s) => s[name] ?? NaN;
  }
  if (t.group) return go(t.group);
  if (t.neg) { const a = go(t.neg); return (s) => -a(s); }
  if (t.o) {
    const a = go(t.a), b = go(t.b);
    if (t.o === "+") return (s) => a(s) + b(s);
    if (t.o === "-") return (s) => a(s) - b(s);
    if (t.o === "*") return (s) => a(s) * b(s);
    if (t.o === "/") return (s) => a(s) / b(s);
    return (s) => power(a(s), b(s));
  }
  if (t.fn) {
    const f = BUILT[t.fn], args = t.args.map(go);
    if (args.length === 1) { const a = args[0]; return (s) => f(a(s)); }
    return (s) => f(...args.map((a) => a(s)));
  }
  if (t.cases) {
    const cases = t.cases.map(([c, v]) => [condition(c, book, open), go(v)]), other = t.other ? go(t.other) : () => NaN;
    return (s) => (cases.find(([c]) => c(s))?.[1] ?? other)(s);
  }
  if (t.user) return userCall(t, book, open);
  throw new Wrong(t.tuple ? "A pair in brackets can't be used inside a sum." : t.list ? "A list can't be used inside a sum." : "That can't be worked out.");
}
/** A function the code defines itself, or its slope. */
function userCall(t, book, open) {
  const f = book.funcs.get(t.user);
  if (!f) throw new Wrong(`${t.user} is used but never defined. Define it first, or write the expression out.`);
  if (open.has(t.user)) throw new Wrong(`${t.user} is defined by itself.`);
  const body = compile(f.body, book, new Set(open).add(t.user));
  const args = (t.args ?? f.params.map((v) => ({ v }))).map((a) => compile(a, book, open));
  if (args.length !== f.params.length) throw new Wrong(`${t.user} takes ${f.params.length} value${f.params.length > 1 ? "s" : ""}.`);
  const at = (s, values) => {
    const had = f.params.map((p) => s[p]);
    f.params.forEach((p, i) => { s[p] = values[i]; });
    const out = body(s);
    f.params.forEach((p, i) => { s[p] = had[i]; });
    return out;
  };
  let slope = at;
  for (let n = 0; n < t.primes; n++) {
    const of = slope, h = n ? 1e-4 : 1e-5;
    slope = (s, [v, ...more]) => (of(s, [v + h, ...more]) - of(s, [v - h, ...more])) / (2 * h);
  }
  return (s) => slope(s, args.map((a) => a(s)));
}

const TEX = { pi: "\\pi ", inf: "∞", ...Object.fromEntries(GREEK.map((g) => [g, `\\${g} `])) };
const named = (v) => { const [head, sub] = v.split("_"); return `${TEX[head] ?? head}${sub ? `_{${sub}}` : ""}`; };
export function tex(t) {
  if (t.n !== undefined) return String(+t.n.toPrecision(6));
  if (t.v !== undefined) return named(t.v);
  if (t.group) return `(${tex(t.group)})`;
  if (t.neg) return `-${tex(t.neg)}`;
  if (t.o === "^") return `${tex(t.a)}^{${tex(bare(t.b))}}`;
  if (t.o === "*") { const a = tex(t.a), b = tex(t.b); return /^[\d.]/.test(b) ? `${a}·${b}` : `${a}${/^\\?[a-z]{2,}/.test(b) && !/^\\(pi|theta|omega|phi)/.test(b) ? " " : ""}${b}`; }
  if (t.o === "/") return `${tex(t.a)}/${tex(t.b)}`;
  if (t.o) return `${tex(t.a)} ${t.o} ${tex(t.b)}`;
  if (t.fn === "abs") return `|${tex(t.args[0])}|`;
  if (t.fn === "sqrt") return `\\sqrt{${tex(t.args[0])}}`;
  if (t.fn) { const a = t.args.map(tex).join(", "); return `\\${t.fn} ${/^(\\?[a-z]+ ?|[\d.]*[a-z]?)$/i.test(a) ? a : `(${a})`}`; }
  if (t.user) return `${named(t.user)}${"′".repeat(t.primes)}(${(t.args ?? []).map(tex).join(", ")})`;
  if (t.tuple) return `(${t.tuple.map(tex).join(", ")})`;
  return "";
}
