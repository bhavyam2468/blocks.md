// A small Python: as much of the language as models write around a chart. It reads code that's still being
// written, puts right what can only mean one thing, and runs it one statement at a time, from the start,
// every time. Nothing in it can reach anything outside, and it gives up after STEPS steps.
//
//   run(code, { done, modules, names })  -> { code, faults, env, open }
//     modules   what can be imported: { numpy: {...}, "matplotlib.pyplot": {...} }
//     names     what a module is usually called, for when the import is missing: { np: "numpy" }
//     given     names that are there already, with their values
//     env       the names as they are at the end
//     open      the last statement, if it isn't finished yet: its text
//
// Values are JavaScript's own: numbers, strings, true, null, arrays (a tuple is one with .tuple), Map for a
// dict, Set, functions called as f(args, kw). Anything else is an object that says how it behaves:
//   get(name)  op(sign, other, turned)  item(key)  put(key, value)  list()  text()  size

const STEPS = 400_000, LONGEST = 200_000;

export class Wrong extends Error { constructor(say, more) { super(say); this.say = say; Object.assign(this, more); } }
const wrong = (say, more) => { throw new Wrong(say, more); };

/** How many letters apart two names are, up to 3. */
export function apart(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i), two = null;
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
      if (two && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], two[j - 2] + 1);
    }
    two = row; row = next;
  }
  return Math.min(3, row[b.length]);
}
/** The one name that's close to `name`, if there's just one. */
export function closest(name, all) {
  const once = name.replace(/([a-z])\1/g, "$1"); // a letter too many: barr is bar, not barh
  if (once !== name && [...all].includes(once)) return once;
  const most = name.length > 5 ? 2 : name.length > 2 ? 1 : 0, low = name.toLowerCase();
  const found = [...new Set(all)].map((n) => [apart(low, n.toLowerCase()), n]).filter(([d]) => d <= most).sort(([a], [b]) => a - b);
  return found.length && (found.length === 1 || found[0][0] < found[1][0]) ? found[0][1] : null;
}

// ---- Statements ---------------------------------------------------------------------------------

const OPEN = { "(": ")", "[": "]", "{": "}" };
/** A line that can only be the start of something new. */
const FRESH = /^(?:(?:plt|ax\w*|fig|np)\.\w+|[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*\s*=(?!=)|(?:for|if|def|import|from|while|with)\s)/;

/** The code cut into whole statements: { text, line, indent }, brackets and strings running on over lines.
 *  Brackets that were never closed are closed where something new clearly starts. */
function statements(code, fix) {
  const lines = code.split("\n"), out = [];
  for (let i = 0; i < lines.length; i++) {
    let text = lines[i];
    if (!text.trim() || /^\s*#/.test(text)) continue;
    const line = i, indent = /^\s*/.exec(text)[0].replace(/\t/g, "    ").length;
    let so = scan(text);
    while ((so.deep.length || so.quote?.length === 3 || /\\\s*$/.test(text)) && i + 1 < lines.length) {
      if (so.deep.length && !so.quote && FRESH.test(lines[i + 1]) && !/[,([{=+\-*/]\s*$/.test(strip(lines[i]))) {
        const more = so.deep.map((c) => OPEN[c]).reverse().join("");
        fix(i, lines[i], `${strip(lines[i]).trimEnd()}${more}`);
        text += more;
        so = scan(text);
        break;
      }
      i++;
      text = `${text.replace(/\\\s*$/, " ")}\n${lines[i]}`;
      so = scan(text);
    }
    if (so.quote && so.quote.length === 1 && !so.deep.length && i + 1 < lines.length) { fix(i, lines[i], `${lines[i]}${so.quote}`); text += so.quote; so = scan(text); }
    out.push({ text, line, last: i, indent, unfinished: so.deep.length > 0 || Boolean(so.quote), deep: so.deep });
  }
  return out;
}
const strip = (l) => { const at = scan(l).comment; return at < 0 ? l : l.slice(0, at); };
/** What's still open at the end of `text`. */
function scan(text) {
  const deep = [];
  let quote = null, comment = -1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === "\\") i++;
      else if (text.startsWith(quote, i)) { i += quote.length - 1; quote = null; } else if (c === "\n" && quote.length === 1) quote = null;
      continue;
    }
    if (c === "#") { if (comment < 0 && !text.includes("\n")) comment = i; while (i < text.length && text[i] !== "\n") i++; } else if (c === '"' || c === "'") { quote = text.startsWith(c.repeat(3), i) ? c.repeat(3) : c; i += quote.length - 1; } else if (OPEN[c]) deep.push(c);
    else if (c === ")" || c === "]" || c === "}") { const k = deep.findLastIndex((o) => OPEN[o] === c); if (k >= 0) deep.length = k; }
  }
  return { deep, quote, comment };
}

// ---- Tokens and trees ---------------------------------------------------------------------------

const TOKEN = /\s+|\\\n|#[^\n]*|((?:[fFrRbBuU]{1,2})?(?:"""[^]*?"""|'''[^]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|((?:\d[\d_]*\.?[\d_]*|\.\d+)(?:[eE][+-]?\d+)?)|([\p{L}_][\p{L}\p{N}_]*)|(\*\*=|\/\/=|<<|>>|\*\*|\/\/|==|!=|<=|>=|<>|->|:=|[+\-*/%@&|^]=|[+\-*/%@&|^~<>()[\]{},:.;=])/uy;
const ESC = { n: "\n", t: "\t", "\\": "\\", "'": "'", '"': '"', r: "", 0: "" };

function tokens(text) {
  const out = [];
  for (TOKEN.lastIndex = 0; TOKEN.lastIndex < text.length;) {
    const at = TOKEN.lastIndex, m = TOKEN.exec(text);
    if (!m) wrong(`"${text.slice(at, at + 12).split("\n")[0]}" can't be read as Python.`);
    if (m[1]) {
      const head = /^[a-zA-Z]*/.exec(m[1])[0].toLowerCase(), q = m[1].slice(head.length), n = q.startsWith('"""') || q.startsWith("'''") ? 3 : 1, raw = q.slice(n, -n);
      out.push({ t: "str", v: head.includes("r") ? raw : raw.replace(/\\(u[0-9a-fA-F]{4}|\n|.)/g, (all, c) => (c[0] === "u" && c.length > 1 ? String.fromCharCode(parseInt(c.slice(1), 16)) : c === "\n" ? "" : ESC[c] ?? all)), f: head.includes("f") });
    } else if (m[2]) out.push({ t: "num", v: Number(m[2].replace(/_/g, "")) });
    else if (m[3]) out.push({ t: "name", v: m[3] });
    else if (m[4]) out.push({ t: m[4] });
  }
  return out;
}

const POWER = { or: 1, and: 2, in: 4, is: 4, "<": 4, ">": 4, "<=": 4, ">=": 4, "==": 4, "!=": 4, "<>": 4, "|": 5, "^": 6, "&": 7, "<<": 8, ">>": 8, "+": 9, "-": 9, "*": 10, "/": 10, "//": 10, "%": 10, "@": 10 };
const WORDS = new Set(["or", "and", "in", "is", "not", "if", "else", "for", "lambda"]);

class Reader {
  constructor(list) { this.list = list; this.i = 0; }
  get now() { return this.list[this.i]; }
  is(t) { const n = this.now; return n && (n.t === t || (n.t === "name" && n.v === t && WORDS.has(t))); }
  take(t) { if (!this.is(t)) return false; this.i++; return true; }
  need(t) { if (!this.take(t)) wrong(this.now ? `Here "${t}" is missing before "${this.now.v ?? this.now.t}".` : `The line ends too early: "${t}" is missing.`); }
  name() { const n = this.now; if (n?.t !== "name") wrong("A name is missing here."); this.i++; return n.v; }

  /** One or several with commas between: a tuple. */
  many(stop) {
    const first = this.take("*") ? { k: "star", a: this.expr() } : this.expr();
    if (!this.is(",")) return first;
    const all = [first];
    while (this.take(",")) { if (!this.now || stop?.some((s) => this.is(s))) break; all.push(this.take("*") ? { k: "star", a: this.expr() } : this.expr()); }
    return { k: "tuple", all };
  }
  expr() {
    if (this.take("lambda")) {
      const args = [];
      while (!this.is(":")) { const n = this.name(); args.push({ n, d: this.take("=") ? this.expr() : null }); if (!this.take(",")) break; }
      this.need(":");
      return { k: "lambda", args, body: this.expr() };
    }
    const a = this.binary(0);
    if (!this.take("if")) return a;
    const test = this.binary(0);
    this.need("else");
    return { k: "cond", test, a, b: this.expr() };
  }
  binary(min) {
    let a;
    if (this.take("not")) a = { k: "not", a: this.binary(3) }; else a = this.unary();
    for (;;) {
      let op = this.now && (this.now.t === "name" ? this.now.v : this.now.t);
      if (op === "not" && this.list[this.i + 1]?.v === "in") op = "not in";
      const p = op === "not in" ? 4 : POWER[op];
      if (!p || p <= min) return a;
      this.i += op === "not in" ? 2 : 1;
      if (op === "is" && this.take("not")) op = "is not";
      const b = this.binary(p);
      // 0 < x < 5
      a = p === 4 && a.k === "bin" && POWER[a.op] === 4 && !a.shut ? { k: "bin", op: "and", a, b: { k: "bin", op, a: a.b, b } } : { k: "bin", op, a, b };
    }
  }
  unary() {
    for (const s of ["-", "+", "~"]) if (this.take(s)) return { k: "sign", s, a: this.unary() };
    const a = this.after();
    return this.take("**") ? { k: "bin", op: "**", a, b: this.unary() } : a;
  }
  after() {
    let a = this.atom();
    for (;;) {
      if (this.take(".")) a = { k: "get", a, n: this.name() };
      else if (this.take("(")) a = { k: "call", f: a, ...this.args() };
      else if (this.take("[")) {
        const parts = [];
        do {
          let from = null, to = null, by = null, slice = false;
          if (!this.is(":")) from = this.expr();
          if (this.take(":")) { slice = true; if (!this.is(":") && !this.is("]") && !this.is(",")) to = this.expr(); if (this.take(":") && !this.is("]") && !this.is(",")) by = this.expr(); }
          parts.push(slice ? { k: "slice", from, to, by } : from);
        } while (this.take(",") && !this.is("]"));
        this.need("]");
        a = { k: "item", a, key: parts.length > 1 ? { k: "tuple", all: parts } : parts[0] };
      } else return a;
    }
  }
  args() {
    const args = [], kw = [];
    while (!this.is(")")) {
      if (this.take("**")) kw.push([null, this.expr()]);
      else if (this.take("*")) args.push({ k: "star", a: this.expr() });
      else if (this.now?.t === "name" && this.list[this.i + 1]?.t === "=") { const n = this.name(); this.i++; kw.push([n, this.expr()]); } else { const a = this.expr(); args.push(this.is("for") ? this.comp({ k: "list" }, a) : a); }
      if (!this.take(",")) break;
    }
    this.need(")");
    return { args, kw };
  }
  comp(as, a, b) {
    const loops = [];
    while (this.take("for")) {
      const to = this.targets();
      this.need("in");
      const over = this.binary(0), ifs = [];
      while (this.take("if")) ifs.push(this.binary(0));
      loops.push({ to, over, ifs });
    }
    return { k: "comp", as: as.k, a, b, loops };
  }
  targets() {
    const one = () => { if (this.take("(")) { const t = this.targets(); this.need(")"); return t; } return { k: "name", n: this.name() }; };
    const first = one();
    if (!this.is(",")) return first;
    const all = [first];
    while (this.take(",") && !this.is("in")) all.push(one());
    return { k: "tuple", all };
  }
  atom() {
    const n = this.now;
    if (!n) wrong("The line ends too early.");
    this.i++;
    if (n.t === "num") return { k: "val", v: n.v };
    if (n.t === "str") {
      const parts = [n];
      while (this.now?.t === "str") parts.push(this.list[this.i++]);
      return parts.some((p) => p.f) ? { k: "fstr", parts: parts.flatMap((p) => (p.f ? pieces(p.v) : [p.v])) } : { k: "val", v: parts.map((p) => p.v).join("") };
    }
    if (n.t === "name" && !WORDS.has(n.v)) return { k: "name", n: n.v };
    if (n.t === "(") {
      if (this.take(")")) return { k: "tuple", all: [] };
      const a = this.many([")"]);
      if (this.is("for")) { const c = this.comp({ k: "list" }, a); this.need(")"); return c; }
      this.need(")");
      return a.k === "bin" ? { ...a, shut: true } : a;
    }
    if (n.t === "[") {
      const all = [], one = () => (this.take("*") ? { k: "star", a: this.expr() } : this.expr());
      while (!this.is("]")) {
        all.push(one());
        if (all.length === 1 && this.is("for")) { const c = this.comp({ k: "list" }, all[0]); this.need("]"); return c; }
        if (!this.take(",")) break;
      }
      this.need("]");
      return { k: "list", all };
    }
    if (n.t === "{") {
      const all = [];
      while (!this.is("}")) {
        if (this.take("**")) { all.push([null, this.expr()]); if (!this.take(",")) break; continue; }
        const a = this.expr(), b = this.take(":") ? this.expr() : undefined;
        if (this.is("for")) { const c = this.comp({ k: b === undefined ? "set" : "dict" }, a, b); this.need("}"); return c; }
        all.push([a, b]);
        if (!this.take(",")) break;
      }
      this.need("}");
      return { k: all.length && all.every(([, b]) => b === undefined) ? "set" : "dict", all };
    }
    return wrong(`"${n.v ?? n.t}" doesn't belong here.`);
  }
}
/** An f-string's pieces: plain text, and { e, spec, conv }. */
function pieces(text) {
  const out = [];
  let at = 0;
  while (at < text.length) {
    const i = text.indexOf("{", at), j = text.indexOf("}}", at);
    if (j >= 0 && (i < 0 || j < i)) { out.push(text.slice(at, j + 1)); at = j + 2; continue; }
    if (i < 0) { out.push(text.slice(at)); break; }
    out.push(text.slice(at, i));
    if (text[i + 1] === "{") { out.push("{"); at = i + 2; continue; }
    let deep = 0, k = i + 1, split = -1, quote = null;
    for (; k < text.length; k++) {
      const c = text[k];
      if (quote) { if (c === quote) quote = null; continue; }
      if (c === "'" || c === '"') quote = c;
      else if ("([{".includes(c)) deep++;
      else if (c === "}" && !deep) break;
      else if (")]}".includes(c)) deep--;
      else if (!deep && split < 0 && (c === ":" || (c === "!" && text[k + 1] !== "="))) split = k;
    }
    const inside = text.slice(i + 1, split < 0 ? k : split), more = split < 0 ? "" : text.slice(split, k);
    out.push({ e: new Reader(tokens(inside.replace(/=$/, ""))).many(), spec: more.replace(/^![rsa]/, "").replace(/^:/, "") });
    at = k + 1;
  }
  return out;
}

// ---- Running ------------------------------------------------------------------------------------

export const truth = (v) => (v === null || v === undefined ? false : Array.isArray(v) ? v.length > 0 : v instanceof Map || v instanceof Set ? v.size > 0 : typeof v === "object" ? (v.size ?? 1) > 0 : Boolean(v));
export function list(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" || v instanceof Set) return [...v];
  if (v instanceof Map) return [...v.keys()];
  if (v && typeof v === "object" && v.list) return v.list();
  return wrong(`${show(v)} isn't a list.`);
}
const tuple = (all) => Object.assign(all, { tuple: true });
export function show(v, inside) {
  if (v === null || v === undefined) return "None";
  if (v === true) return "True";
  if (v === false) return "False";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(+v.toPrecision(12));
  if (typeof v === "string") return inside ? `'${v}'` : v;
  if (Array.isArray(v)) return v.tuple ? `(${v.map((x) => show(x, 1)).join(", ")})` : `[${v.map((x) => show(x, 1)).join(", ")}]`;
  if (v instanceof Map) return `{${[...v].map(([k, x]) => `${show(k, 1)}: ${show(x, 1)}`).join(", ")}}`;
  if (typeof v === "function") return "a function";
  return v.text?.() ?? "";
}
export function format(v, spec) {
  if (!spec) return show(v);
  const m = /^(?:(.)?([<>^=]))?([+ -])?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([a-zA-Z%])?$/.exec(spec);
  if (!m) return show(v);
  const [, pad, side, sign, , zero, width, group, prec, type] = m;
  let t;
  if (typeof v?.num === "function") v = v.num();
  if (typeof v === "number") {
    const n = Math.abs(type === "%" ? v * 100 : v), p = prec === undefined ? null : +prec;
    if (/^[bxXo]$/.test(type ?? "")) { t = Math.round(n).toString({ b: 2, x: 16, X: 16, o: 8 }[type]); if (type === "X") t = t.toUpperCase(); }
    else if (type === "e" || type === "E") t = n.toExponential(p ?? 6).replace(/e([+-])(\d)$/, "e$10$2");
    else if (type === "g") t = String(+n.toPrecision(p || 6));
    else if (type === "d" || (!type && p === null)) t = show(type === "d" ? Math.round(n) : n);
    else if (!type) t = String(+n.toPrecision(p || 1));
    else t = n.toFixed(p ?? 6);
    if (group) t = t.replace(/^\d+/, (d) => d.replace(/\B(?=(\d{3})+$)/g, group));
    if (type === "%") t += "%";
    t = `${v < 0 && /[1-9]/.test(t) ? "-" : sign === "+" ? "+" : ""}${t}`;
  } else t = prec === undefined ? show(v) : show(v).slice(0, +prec);
  const room = +(width ?? 0) - t.length;
  if (room <= 0) return t;
  const c = pad ?? (zero ? "0" : " "), way = side ?? (typeof v === "number" ? ">" : "<");
  return way === "<" ? t + c.repeat(room) : way === "^" ? c.repeat(room >> 1) + t + c.repeat(room - (room >> 1)) : c.repeat(room) + t;
}
const same = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i])));

export function arith(op, a, b) {
  if (a && typeof a === "object" && a.op) return a.op(op, b, false);
  if (b && typeof b === "object" && b.op) return b.op(op, a, true);
  if (typeof a === "boolean") a = +a;
  if (typeof b === "boolean") b = +b;
  if (typeof a === "number" && typeof b === "number") {
    switch (op) {
      case "+": return a + b; case "-": return a - b; case "*": return a * b;
      case "/": return b === 0 ? wrong("This divides by zero.") : a / b;
      case "//": return b === 0 ? wrong("This divides by zero.") : Math.floor(a / b);
      case "%": return b === 0 ? wrong("This divides by zero.") : ((a % b) + b) % b;
      case "**": return a ** b; case "&": return a & b; case "|": return a | b; case "^": return a ^ b; case "<<": return a * 2 ** b; case ">>": return Math.floor(a / 2 ** b);
    }
  }
  if (op === "+" && typeof a === "string" && typeof b === "string") return a + b;
  if (op === "+" && Array.isArray(a) && Array.isArray(b)) return a.tuple ? tuple([...a, ...b]) : [...a, ...b];
  if (op === "*" && (typeof b === "number" || typeof a === "number")) {
    const [x, n] = typeof b === "number" ? [a, b] : [b, a];
    if (typeof x === "string" && n * x.length < LONGEST) return x.repeat(Math.max(0, n));
    if (Array.isArray(x) && n * x.length < LONGEST) return Array.from({ length: Math.max(0, n) }, () => x).flat();
  }
  if (op === "%" && typeof a === "string") { const all = Array.isArray(b) ? [...b] : [b]; return a.replace(/%(%|[-+0 ]?\d*(?:\.\d+)?[sdfgeix])/g, (_, s) => (s === "%" ? "%" : /[si]$/.test(s) ? show(all.shift()) : format(all.shift(), s))); }
  if ((op === "-" || op === "|" || op === "&") && a instanceof Set) return new Set(op === "|" ? [...a, ...b] : [...a].filter((x) => b.has(x) === (op === "&")));
  if (Array.isArray(a) || Array.isArray(b)) return wrong(`A plain list can't be calculated with. Make it an np.array first.`);
  return wrong(`${kindOf(a)} and ${kindOf(b)} can't be put together with "${op}".`);
}
const kindOf = (v) => (v === null ? "None" : typeof v === "string" ? "Text" : typeof v === "number" ? "a number" : Array.isArray(v) ? "a list" : typeof v === "function" ? "a function" : "this");
function compare(op, a, b) {
  if (op === "is") return a === b;
  if (op === "is not") return a !== b;
  if (op === "in" || op === "not in") { const found = typeof b === "string" ? b.includes(a) : b instanceof Map || b instanceof Set ? b.has(a) : list(b).some((x) => same(x, a)); return found === (op === "in"); }
  if (a && typeof a === "object" && a.op) return a.op(op, b, false);
  if (b && typeof b === "object" && b.op) return b.op(op, a, true);
  if (op === "==") return same(a, b);
  if (op === "!=" || op === "<>") return !same(a, b);
  const c = order(a, b);
  return op === "<" ? c < 0 : op === ">" ? c > 0 : op === "<=" ? c <= 0 : c >= 0;
}
export function order(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) { for (let i = 0; i < Math.min(a.length, b.length); i++) { const c = order(a[i], b[i]); if (c) return c; } return a.length - b.length; }
  return a < b ? -1 : a > b ? 1 : 0;
}
const at = (i, n) => (i < 0 ? n + i : i);
export function sliced(all, { from, to, by }) {
  const n = all.length, step = by ?? 1, out = [];
  if (!step) wrong("A step can't be 0.");
  const edge = (v, d) => (v === null || v === undefined ? d : Math.max(step < 0 ? -1 : 0, Math.min(n, at(v, n))));
  if (step > 0) for (let i = edge(from, 0); i < edge(to, n); i += step) out.push(all[i]);
  else for (let i = Math.min(n - 1, edge(from, n - 1)); i > (to === null || to === undefined ? -1 : edge(to, -1)); i += step) out.push(all[i]);
  return out;
}

const TEXT = {
  upper: (s) => s.toUpperCase(), lower: (s) => s.toLowerCase(), title: (s) => s.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()), capitalize: (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(),
  strip: (s, [c]) => (c ? s.replace(new RegExp(`^[${c.replace(/[\]\\^-]/g, "\\$&")}]+|[${c.replace(/[\]\\^-]/g, "\\$&")}]+$`, "g"), "") : s.trim()), split: (s, [c]) => (c === undefined || c === null ? s.trim().split(/\s+/) : s.split(c)),
  join: (s, [l]) => list(l).map((x) => (typeof x === "string" ? x : wrong("join only takes text."))).join(s), replace: (s, [a, b]) => s.replaceAll(a, b), startswith: (s, [a]) => s.startsWith(a), endswith: (s, [a]) => s.endsWith(a), count: (s, [a]) => s.split(a).length - 1, find: (s, [a]) => s.indexOf(a), isdigit: (s) => /^\d+$/.test(s),
  index: (s, [a]) => (s.includes(a) ? s.indexOf(a) : wrong(`${show(a, 1)} isn't in that text.`)), rfind: (s, [a]) => s.lastIndexOf(a), isalpha: (s) => /^\p{L}+$/u.test(s), isalnum: (s) => /^[\p{L}\p{N}]+$/u.test(s), isupper: (s) => s !== s.toLowerCase() && s === s.toUpperCase(), islower: (s) => s !== s.toUpperCase() && s === s.toLowerCase(), isspace: (s) => /^\s+$/.test(s), splitlines: (s) => s.split("\n"),
  center: (s, [n]) => format(s, `^${n}`), ljust: (s, [n]) => format(s, `<${n}`), rjust: (s, [n]) => format(s, `>${n}`), zfill: (s, [n]) => s.padStart(n, "0"),
  format(s, args, kw) { let i = 0; return s.replace(/\{\{|\}\}|\{([^{}:!]*)(?:![rs])?(?::([^{}]*))?\}/g, (all, n, spec) => (all === "{{" ? "{" : all === "}}" ? "}" : format(n === "" || n === undefined ? args[i++] : /^\d+$/.test(n) ? args[+n] : kw[n], spec))); },
};
const LIST = {
  append: (l, [x]) => { l.push(x); return null; }, extend: (l, [x]) => { l.push(...list(x)); return null; }, insert: (l, [i, x]) => { l.splice(at(i, l.length), 0, x); return null; }, pop: (l, [i = -1]) => l.splice(at(i, l.length), 1)[0], remove: (l, [x]) => { const i = l.findIndex((y) => same(x, y)); if (i >= 0) l.splice(i, 1); return null; },
  index: (l, [x]) => { const i = l.findIndex((y) => same(x, y)); return i < 0 ? wrong(`${show(x, 1)} isn't in that list.`) : i; }, count: (l, [x]) => l.filter((y) => same(x, y)).length, reverse: (l) => { l.reverse(); return null; }, copy: (l) => [...l], clear: (l) => { l.length = 0; return null; },
  sort: (l, _, kw) => { l.splice(0, l.length, ...BUILT.sorted([l], kw)); return null; },
};
const DICT = {
  keys: (d) => [...d.keys()], values: (d) => [...d.values()], items: (d) => [...d].map(([k, v]) => tuple([k, v])), get: (d, [k, other = null]) => (d.has(k) ? d.get(k) : other), pop: (d, [k]) => { const v = d.get(k); d.delete(k); return v; }, update: (d, [m]) => { for (const [k, v] of m) d.set(k, v); return null; }, copy: (d) => new Map(d),
  setdefault: (d, [k, v = null]) => { if (!d.has(k)) d.set(k, v); return d.get(k); },
};
const SET = { add: (s, [x]) => { s.add(x); return null; }, union: (s, [o]) => new Set([...s, ...list(o)]) };

const spread = (args) => (args.length === 1 && typeof args[0] !== "number" ? list(args[0]) : args);
const best = (sign) => (args, kw) => {
  const all = spread(args);
  if (!all.length) return "default" in kw ? kw.default : wrong("There is nothing in that list.");
  const key = kw.key ?? ((a) => a[0]);
  return all.reduce((a, b) => (order(key([b], {}), key([a], {})) * sign > 0 ? b : a));
};
const BUILT = {
  range(args) { const [a, b, by = 1] = args.length === 1 ? [0, args[0]] : args; const out = []; if (!by) wrong("A step can't be 0."); for (let i = a; by > 0 ? i < b : i > b; i += by) { out.push(i); if (out.length > LONGEST) wrong("That range is too long."); } return out; },
  len: ([a]) => (typeof a === "string" ? a.length : a instanceof Map || a instanceof Set ? a.size : list(a).length), sum: ([a, from = 0]) => list(a).reduce((n, x) => arith("+", n, x), from), min: best(-1), max: best(1), abs: ([a]) => (a?.op ? a.map(Math.abs) : Math.abs(a)),
  round([a, n = 0]) { if (typeof a !== "number") return a?.map ? a.map((x) => BUILT.round([x, n])) : a; const k = 10 ** (n ?? 0), x = a * k, r = Math.round(x); return (Math.abs(x % 1) === 0.5 && r % 2 ? r - 1 : r) / k; },
  int: ([a = 0]) => (Number.isFinite(Number(typeof a === "string" ? a.trim() : a)) ? Math.trunc(Number(a)) : wrong(`${show(a, 1)} isn't a number.`)), float: ([a = 0]) => (a === "inf" ? Infinity : Number.isNaN(Number(a)) ? wrong(`${show(a, 1)} isn't a number.`) : Number(a)), str: ([a = ""]) => show(a), bool: ([a]) => truth(a), list: ([a = []]) => [...list(a)], tuple: ([a = []]) => tuple([...list(a)]), set: ([a = []]) => new Set(list(a)),
  dict([a], kw) { const m = new Map(a instanceof Map ? a : a ? list(a) : []); for (const [k, v] of Object.entries(kw)) m.set(k, v); return m; },
  enumerate: ([a, from], kw) => list(a).map((x, i) => tuple([i + (from ?? kw.start ?? 0), x])), zip: (all) => { const ls = all.map(list); return Array.from({ length: ls.length ? Math.min(...ls.map((l) => l.length)) : 0 }, (_, i) => tuple(ls.map((l) => l[i]))); },
  sorted: ([a], kw) => { const key = kw.key ?? ((x) => x[0]), out = [...list(a)].sort((x, y) => order(key([x], {}), key([y], {}))); return truth(kw.reverse) ? out.reverse() : out; }, reversed: ([a]) => [...list(a)].reverse(), map: ([f, ...ls]) => BUILT.zip(ls).map((a) => f([...a], {})), filter: ([f, a]) => list(a).filter((x) => truth(f ? f([x], {}) : x)),
  format: ([v, spec = ""]) => format(v, spec), bin: ([a]) => `${a < 0 ? "-" : ""}0b${Math.abs(a).toString(2)}`, hex: ([a]) => `${a < 0 ? "-" : ""}0x${Math.abs(a).toString(16)}`, ord: ([a]) => a.codePointAt(0), chr: ([a]) => String.fromCodePoint(a),
  any: ([a]) => list(a).some(truth), all: ([a]) => list(a).every(truth), print: () => null, isinstance: () => true, type: ([a]) => kindOf(a), pow: ([a, b]) => a ** b, divmod: ([a, b]) => tuple([Math.floor(a / b), arith("%", a, b)]), input: () => "", iter: ([a]) => list(a), next: ([a]) => list(a)[0],
};
const CONST = { True: true, False: false, None: null, true: true, false: false, null: null };

/** Something that lets everything be done to it and does nothing: styles, colours, whatever isn't known. */
export const nothing = Object.assign(() => nothing, { nothing: true });

class Machine {
  constructor(modules, names, fix) { Object.assign(this, { modules, names, fix, steps: 0, line: 0 }); }
  step() { if (++this.steps > STEPS) wrong("This runs for too long. Use fewer steps.", { hides: true }); }

  look(n, env) {
    for (let e = env; e; e = e.up) if (e.has.has(n)) return e.has.get(n);
    if (n in CONST) return CONST[n];
    if (Object.hasOwn(BUILT, n)) return BUILT[n];
    if (this.names[n]) return this.modules[this.names[n]]; // used without its import
    const mine = [];
    for (let e = env; e; e = e.up) mine.push(...e.has.keys());
    const near = closest(n, mine) ?? closest(n, [...Object.keys(BUILT), ...Object.keys(this.names)]);
    if (near) { this.fix(this.line, n, near, true); return this.look(near, env); }
    const own = mine.filter((m) => !this.names[m] && typeof this.look(m, env) !== "function").slice(-8);
    return wrong(`There is no ${n}.${own.length ? ` There ${own.length > 1 ? "are" : "is"}: ${own.join(", ")}.` : " Define it first."}`);
  }
  attr(o, n) {
    if (o === nothing) return nothing;
    const table = typeof o === "string" ? TEXT : Array.isArray(o) ? LIST : o instanceof Map ? DICT : o instanceof Set ? SET : null;
    if (table) {
      const f = table[n] ?? null;
      if (f) return (args, kw) => f(o, args, kw);
      const near = closest(n, Object.keys(table));
      if (near) { this.fix(this.line, n, near, true); return this.attr(o, near); }
      if (Array.isArray(o) && /^(mean|std|max|min|sum|argmax|argmin|shape|tolist|cumsum|astype|round|size)$/.test(n)) return this.attr(this.modules.numpy.get("array")([o], {}), n);
      return wrong(`${table === TEXT ? "Text" : "That"} has no .${n}.`);
    }
    if (o === null || o === undefined || typeof o === "number") return wrong(`${show(o)} has no .${n}.`);
    let v = o.get?.(n);
    if (v !== undefined) return v;
    const near = closest(n, o.keys?.() ?? []);
    if (near) { this.fix(this.line, n, near, true); return o.get(near); }
    if (o.lenient) return nothing;
    return wrong(`${o.name ?? "That"} has no ${n}.`);
  }
  call(f, args, kw) {
    if (typeof f !== "function") return wrong(`${f === null || f === undefined ? "None" : kindOf(f)} can't be called.`);
    return f(args, kw);
  }
  ev(e, env) {
    this.step();
    switch (e.k) {
      case "val": return e.v;
      case "name": return this.look(e.n, env);
      case "fstr": return e.parts.map((p) => (typeof p === "string" ? p : format(this.ev(p.e, env), p.spec.replace(/\{([^}]+)\}/g, (_, s) => show(this.ev(new Reader(tokens(s)).expr(), env)))))).join("");
      case "list": return this.items(e.all, env);
      case "tuple": return tuple(this.items(e.all, env));
      case "set": return new Set(e.all.map(([a]) => this.ev(a, env)));
      case "dict": { const m = new Map(); for (const [a, b] of e.all) if (a) m.set(this.ev(a, env), this.ev(b, env)); else for (const [k, v] of this.ev(b, env)) m.set(k, v); return m; }
      case "not": return !truth(this.ev(e.a, env));
      case "cond": return truth(this.ev(e.test, env)) ? this.ev(e.a, env) : this.ev(e.b, env);
      case "sign": { const v = this.ev(e.a, env); return e.s === "-" ? (v?.op ? arith("*", v, -1) : typeof v === "number" ? -v : arith("*", v, -1)) : v; }
      case "bin": {
        if (e.op === "and") { const a = this.ev(e.a, env); return truth(a) ? this.ev(e.b, env) : a; }
        if (e.op === "or") { const a = this.ev(e.a, env); return truth(a) ? a : this.ev(e.b, env); }
        const a = this.ev(e.a, env), b = this.ev(e.b, env);
        if (a === nothing || b === nothing) return nothing;
        return POWER[e.op] === 4 || e.op === "not in" || e.op === "is not" ? compare(e.op, a, b) : arith(e.op === "@" ? "*" : e.op, a, b);
      }
      case "get": return this.attr(this.ev(e.a, env), e.n);
      case "call": {
        const f = this.ev(e.f, env), kw = {};
        for (const [n, v] of e.kw) if (n) kw[n] = this.ev(v, env); else for (const [k, x] of this.ev(v, env)) kw[k] = x;
        return this.call(f, this.items(e.args, env), kw);
      }
      case "slice": return { slice: true, from: e.from && this.ev(e.from, env), to: e.to && this.ev(e.to, env), by: e.by && this.ev(e.by, env) };
      case "item": {
        const o = this.ev(e.a, env), key = this.ev(e.key, env);
        if (o === nothing) return nothing;
        if (o?.item) return o.item(key);
        if (o instanceof Map) return o.has(key) ? o.get(key) : wrong(`There is no ${show(key, 1)} in that dict. There are: ${[...o.keys()].slice(0, 8).map((k) => show(k, 1)).join(", ")}.`);
        const all = typeof o === "string" ? [...o] : list(o);
        if (key?.slice) { const s = sliced(all, key); return typeof o === "string" ? s.join("") : s; }
        if (typeof key !== "number") return wrong(`${show(key, 1)} can't pick something from a list.`);
        const i = at(key, all.length);
        return i in all ? all[i] : wrong(`That list has ${all.length} things, there is no number ${key}.`);
      }
      case "lambda": return this.func(e.args, env, (inner) => this.ev(e.body, inner));
      case "comp": {
        const out = [], inner = { has: new Map(), up: env };
        const loop = (i) => {
          if (i === e.loops.length) { out.push(e.as === "dict" ? [this.ev(e.a, inner), this.ev(e.b, inner)] : this.ev(e.a, inner)); return; }
          const { to, over, ifs } = e.loops[i];
          for (const x of list(this.ev(over, i ? inner : env))) { this.step(); this.assign(to, x, inner); if (ifs.every((c) => truth(this.ev(c, inner)))) loop(i + 1); }
        };
        loop(0);
        return e.as === "dict" ? new Map(out) : e.as === "set" ? new Set(out) : out;
      }
      case "star": return this.ev(e.a, env);
    }
    return null;
  }
  items(all, env) { return all.flatMap((a) => (a.k === "star" ? list(this.ev(a.a, env)) : [this.ev(a, env)])); }
  func(params, env, body) {
    const defaults = params.map((p) => (p.d ? this.ev(p.d, env) : undefined));
    return (args, kw = {}) => {
      if ((this.deep = (this.deep ?? 0) + 1) > 60) wrong("This calls itself too often.");
      const has = new Map();
      params.forEach((p, i) => {
        const v = p.star ? args.slice(i) : i < args.length ? args[i] : p.n in kw ? kw[p.n] : defaults[i];
        if (v === undefined) wrong(`${p.n} is missing in this call.`);
        has.set(p.n, v);
      });
      try { return body({ has, up: env }); } finally { this.deep--; }
    };
  }
  assign(to, v, env) {
    if (to.k === "name") env.has.set(to.n, v);
    else if (to.k === "tuple" || to.k === "list") {
      if (v === nothing) return to.all.forEach((t) => this.assign(t, nothing, env));
      const all = list(v), star = to.all.findIndex((t) => t.k === "star");
      if (star >= 0) { const after = to.all.length - star - 1; to.all.forEach((t, i) => this.assign(i === star ? t.a : t, i < star ? all[i] : i === star ? all.slice(star, all.length - after) : all[all.length - to.all.length + i], env)); return; }
      if (all.length !== to.all.length) wrong(`There are ${to.all.length} names on the left and ${all.length} values on the right.`);
      to.all.forEach((t, i) => this.assign(t, all[i], env));
    } else if (to.k === "item") {
      const o = this.ev(to.a, env), key = this.ev(to.key, env);
      if (o?.put) o.put(key, v); else if (o instanceof Map) o.set(key, v); else if (Array.isArray(o) && typeof key === "number") o[at(key, o.length)] = v;
    } else if (to.k === "get") this.ev(to.a, env)?.set?.(to.n, v);
    else wrong("Nothing can be put there.");
  }

  /** Runs a list of statements (parsed). `return`, `break` and `continue` come back as { stop, v }. */
  body(all, env) {
    for (const s of all) {
      this.line = s.line;
      this.step();
      const out = this.one(s, env);
      if (out) return out;
    }
    return null;
  }
  one(s, env) {
    try { return this.exec(s, env); } catch (e) {
      if (e instanceof RangeError || e instanceof TypeError) e = new Wrong("This line doesn't work.");
      if (e instanceof Wrong) { e.line ??= s.line; }
      throw e;
    }
  }
  exec(s, env) {
    switch (s.k) {
      case "expr": this.ev(s.e, env); return null;
      case "set": { const v = this.ev(s.v, env); for (const t of s.to) this.assign(t, v, env); return null; }
      case "aug": this.assign(s.to, arith(s.op, this.ev(s.to, env), this.ev(s.v, env)), env); return null;
      case "import": for (const { from, n, as } of s.all) env.has.set(as, this.module(from, n)); return null;
      case "if": for (const { test, body } of s.arms) if (!test || truth(this.ev(test, env))) return this.body(body, env); return null;
      case "for": for (const x of list(this.ev(s.over, env))) { this.step(); this.assign(s.to, x, env); const o = this.body(s.body, env); if (o?.stop === "break") break; if (o?.stop === "return") return o; } return null;
      case "while": while (truth(this.ev(s.test, env))) { this.step(); const o = this.body(s.body, env); if (o?.stop === "break") break; if (o?.stop === "return") return o; if (!s.body.length) break; } return null;
      case "def": env.has.set(s.n, this.func(s.args, env, (inner) => this.body(s.body, inner)?.v ?? null)); return null;
      case "with": this.assign(s.to, this.ev(s.e, env), env); return this.body(s.body, env);
      case "try": try { return this.body(s.body, env); } catch (e) { if (!(e instanceof Wrong) || !s.other) throw e; return this.body(s.other, env); }
      case "return": return { stop: "return", v: s.e ? this.ev(s.e, env) : null };
      case "break": case "continue": return { stop: s.k };
    }
    return null;
  }
  module(from, n) {
    const whole = from ? `${from}.${n}` : n, m = this.modules[whole];
    if (m) return m;
    if (from) { const o = this.modules[from]; if (o) return this.attr(o, n); }
    if (/^(matplotlib|mpl_toolkits|warnings|os|sys|typing|collections|itertools|locale)\b/.test(whole)) return nothing;
    return wrong(`${whole.split(".")[0]} isn't there. Only numpy and matplotlib are; plain lists do the rest.`);
  }
}

/** One statement's text -> its tree. Bodies come from the lines indented under it. */
function parse(text) {
  const all = tokens(text), r = new Reader(all), head = all[0]?.t === "name" ? all[0].v : null;
  const end = () => { if (r.take(";") && !r.now) return; if (r.now) wrong(`"${r.now.v ?? r.now.t}" doesn't belong here.`); };
  const block = (s) => { if (!r.take(":")) { if (r.now) wrong('A ":" is missing.'); s.colon = true; } if (r.now) s.inline = all.slice(r.i); return s; };
  r.i = 1;
  switch (head) {
    case "import": { const out = []; do { let n = r.name(); while (r.take(".")) n += `.${r.name()}`; let as = n.split(".")[0], top = n.split(".")[0]; if (r.now?.v === "as") { r.i++; as = r.name(); top = n; } out.push({ from: null, n: top === n ? n : top, as }); } while (r.take(",")); return { k: "import", all: out }; }
    case "from": { let from = r.name(); while (r.take(".")) from += `.${r.name()}`; r.i++; r.take("("); const out = []; do { if (r.take("*")) break; const n = r.name(); let as = n; if (r.now?.v === "as") { r.i++; as = r.name(); } out.push({ from, n, as }); } while (r.take(",")); return { k: "import", all: out }; }
    case "for": { const to = r.targets(); r.need("in"); return block({ k: "for", to, over: r.many([":"]), body: [] }); }
    case "while": return block({ k: "while", test: r.expr(), body: [] });
    case "if": case "elif": return block({ k: head, test: r.expr(), body: [] });
    case "else": case "try": case "finally": return block({ k: head, body: [] });
    case "except": while (r.now && !r.is(":")) r.i++; return block({ k: "except", body: [] });
    case "with": { const e = r.expr(); let to = { k: "name", n: "_" }; if (r.now?.v === "as") { r.i++; to = r.targets(); } return block({ k: "with", e, to, body: [] }); }
    case "def": {
      const n = r.name(), args = [];
      r.need("(");
      while (!r.is(")")) { const star = r.take("**") || r.take("*"), a = { n: r.name(), star, d: null }; if (r.take(":")) r.expr(); if (r.take("=")) a.d = r.expr(); args.push(a); if (!r.take(",")) break; }
      r.need(")");
      if (r.take("->")) r.expr();
      return block({ k: "def", n, args, body: [] });
    }
    case "return": { const e = r.now ? r.many() : null; end(); return { k: "return", e }; }
    case "break": case "continue": case "pass": return { k: head };
    case "global": case "nonlocal": case "assert": case "del": case "raise": return { k: "pass" };
  }
  r.i = 0;
  const first = r.many(["="]);
  if (r.take(":")) { r.expr(); if (!r.is("=")) return { k: "pass" }; } // a name with its type
  const op = /^(\+|-|\*\*|\*|\/\/|\/|%|&|\||\^)=$/.exec(r.now?.t ?? "")?.[1];
  if (op) { r.i++; const v = r.many(); end(); return { k: "aug", op, to: first, v }; }
  if (!r.is("=")) { end(); return { k: "expr", e: first }; }
  const to = [first];
  let v = first;
  while (r.take("=")) { v = r.many(["="]); to.push(v); }
  end();
  to.pop();
  return { k: "set", to, v };
}

/** Slips that can be put right in the text before it's read. */
const TIDY = [
  [/[\u2018\u2019\u201a\u2032]/g, "'"], [/[\u201c\u201d\u201e\u2033]/g, '"'], [/[\u00a0\u2009\u202f]/g, " "], [/[\u2212\u2013](?=[\s\d(\w])/g, "-"], [/\u00d7/g, "*"],
];

export function run(code, { done = true, modules, names = {}, given = {} }) {
  const lines = code.split("\n"), faults = [];
  const fix = (line, was, now, word) => {
    const l = lines[line] ?? "", to = word ? l.replace(new RegExp(`(?<![\\w])${was.replace(/[$]/g, "\\$&")}(?![\\w])`), now) : now;
    // A word further down in a statement that runs over several lines.
    if (word && to === l) { for (let i = line + 1; i < Math.min(lines.length, line + 30); i++) { const n = lines[i].replace(new RegExp(`(?<![\\w])${was}(?![\\w])`), now); if (n !== lines[i]) { lines[i] = n; return; } } return; }
    lines[line] = to;
  };
  // Typographic quotes only outside a string that plain quotes already hold.
  lines.forEach((l, i) => { if (/^\s*```/.test(l)) lines[i] = ""; else if (/[^\x00-\x7f]/.test(l)) for (const [a, b] of TIDY) { const c = lines[i]; const s = c.replace(a, b); if (s !== c && !(b === "'" || b === '"' ? /["'][^"']*[\u2018\u2019\u201c\u201d][^"']*["']/.test(c) : false) && (b !== "-" && b !== "*" || !/["']/.test(c))) lines[i] = s; } });

  const partial = !done && lines.at(-1) !== "" ? lines.length - 1 : -1; // still being written
  const all = statements((partial >= 0 ? lines.slice(0, -1) : lines).join("\n"), fix);
  let open = partial >= 0 ? lines[partial] : null;
  const m = new Machine(modules, names, fix), env = { has: new Map(Object.entries(given)), up: null };
  const lastOne = all.at(-1);
  if (lastOne?.unfinished && !done) { open = open === null ? lastOne.text : `${lastOne.text}\n${open}`; all.pop(); } else if (lastOne?.unfinished) {
    const more = lastOne.deep.map((c) => OPEN[c]).reverse().join("");
    const so = scan(lastOne.text);
    lines[lastOne.last] = `${strip(lines[lastOne.last]).trimEnd()}${so.quote ?? ""}${more}`;
    lastOne.text += `${so.quote ?? ""}${more}`;
  }

  // The tree: what's indented under a header is its body.
  const top = [], stack = [{ indent: -1, body: top }];
  const fault = (e, line) => { faults.push({ line: e.line ?? line, say: e.say, ...(e.hides && { hides: true }) }); };
  for (const [n, s] of all.entries()) {
    let node;
    try {
      let text = s.text.trimStart();
      try { node = parse(text); } catch (e) {
        if (!(e instanceof Wrong)) throw e;
        // The usual slips: a bracket or quote too few or too many at the end, a missing colon.
        const tries = [`${text})`, `${text}]`, text.replace(/[)\]]\s*$/, ""), text.replace(/\bprint\s+(.+)$/, "print($1)"), text.replace(/([^\s:])\s*$/, "$1:"), text.replace(/^(\w+)\s*:\s*(?=[[\d"'{])/, "$1 = "), text.replace(/\bTrue\)?$/i, "True)")];
        for (const t of tries) { if (t === text) continue; try { node = parse(t); } catch { continue; } if (s.line === s.last) fix(s.line, "", `${" ".repeat(s.indent)}${t}`); break; }
        if (!node) throw e;
      }
    } catch (e) {
      if (!(e instanceof Wrong)) e = new Wrong("This line can't be read.");
      fault(e, s.line);
      break;
    }
    if (node.colon) fix(s.last, "", `${strip(lines[s.last]).trimEnd()}:`);
    node.line = s.line;
    while (stack.length > 1 && s.indent <= stack.at(-1).indent) stack.pop();
    let { body } = stack.at(-1);
    const before = body.at(-1);
    if (node.k === "elif" || node.k === "else" || node.k === "except" || node.k === "finally") {
      const arm = { test: node.test, body: node.body };
      if (before?.k === "if" && node.k !== "except") before.arms.push(arm);
      else if (before?.k === "try") { if (node.k === "except") before.other = arm.body; } else { fault(new Wrong(`This ${node.k} belongs to nothing.`), s.line); break; }
      stack.push({ indent: s.indent, body: arm.body });
      if (node.inline) arm.body.push({ ...parse(sliceText(s.text)), line: s.line });
      continue;
    }
    if (node.k === "if") node.arms = [{ test: node.test, body: node.body }];
    body.push(node);
    if (node.body) {
      if (node.inline) node.body.push({ ...parse(sliceText(s.text)), line: s.line });
      else {
        const next = all[n + 1];
        // A body that was forgotten to be indented: only the first line of it can be told for certain.
        if (!next && done) { fault(new Wrong(`Nothing comes under this ${node.k}.`), s.line); break; }
        stack.push({ indent: s.indent, body: node.body });
        if (next && next.indent <= s.indent) { fix(next.line, "", `${" ".repeat(s.indent + 4)}${lines[next.line].trimStart()}`); next.indent = s.indent + 4; }
      }
    }
  }
  try { m.body(top, env); } catch (e) {
    if (!(e instanceof Wrong)) throw e;
    if (!faults.length || (e.line ?? 0) < faults[0].line) { faults.length = 0; fault(e, 0); }
  }
  return { code: lines.join("\n"), faults, env: env.has, open };
}
/** What stands behind the colon on a header's own line. */
function sliceText(text) {
  let deep = 0, quote = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) { if (c === quote) quote = null; } else if (c === "'" || c === '"') quote = c; else if ("([{".includes(c)) deep++; else if (")]}".includes(c)) deep--; else if (c === ":" && !deep && !/\blambda\b[^:]*$/.test(text.slice(0, i))) return text.slice(i + 1).trim();
  }
  return "pass";
}
