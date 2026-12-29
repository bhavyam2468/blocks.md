// One line of the code, however it was typed, down to statements: what it says, the limits put on it and
// the name it was given. Two clean-ups with different ends: `mend` changes the code itself (there is one
// thing it can mean), `plain` only changes what is read (LaTeX is fine to keep, it just isn't parsed).

import { Wrong, parse, tokens } from "./maths.mjs";

const RAISED = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "ⁿ": "n", "ˣ": "x" };
/** Where a comment starts, if it has one. */
const COMMENT = /(?:^|\s+)(?:#|\/\/|%)\s?(.*)$/;

export function mend(raw) {
  let line = raw.trimEnd();
  if (/^\s*```/.test(line)) return "";
  if (/^\s*(#|\/\/|%|")/.test(line)) return line;
  const note = COMMENT.exec(line)?.[0] ?? "";
  let body = line.slice(0, line.length - note.length);
  body = body.replace(/(?<![<>!=])==(?!=)/g, "=").replace(/\*\*/g, "^").replace(/\b(?:np|numpy|math|Math)\./g, "")
    .replace(/[×⋅∙]/g, "*").replace(/[−–]/g, "-").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿˣ]+/g, (all) => { const n = [...all].map((c) => RAISED[c]).join(""); return n.length > 1 ? `^(${n})` : `^${n}`; })
    .replace(/^(\s*[a-zA-Z]\w*'*\([a-zA-Z]\))\s*:(?!=)\s*|^(\s*y)\s*:\s*|^(\s*[a-zA-Z]\w*(?:\([a-zA-Z]\))?)\s*:=\s*/, (all, f, y, g) => `${f ?? y ?? g} = `)
    .replace(/^(\s*)Y(\s*=)(?!\s*\()/, "$1y$2");
  return closed(body) + note;
}
/** The brackets that were opened and never closed, put at the end. */
function closed(body) {
  const open = [], pair = { "(": ")", "[": "]", "{": "}" };
  for (const c of body) {
    if (pair[c]) open.push(pair[c]);
    else if (open.at(-1) === c) open.pop();
  }
  return body + open.reverse().join("");
}

/** The brace group starting at `i` -> [inside, where it ends] */
function group(s, i) {
  while (s[i] === " ") i++;
  if (s[i] !== "{") return [s[i] ?? "", i + 1];
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === "{") depth++;
    else if (s[j] === "}" && !--depth) return [s.slice(i + 1, j), j + 1];
  }
  return [s.slice(i + 1), s.length];
}
function fractions(s) {
  for (let m; (m = /\\[dt]?frac/.exec(s));) {
    const [top, a] = group(s, m.index + m[0].length), [under, b] = group(s, a);
    s = `${s.slice(0, m.index)}((${top})/(${under}))${s.slice(b)}`;
  }
  return s;
}
export function plain(text) {
  if (/\\(int|sum|prod|lim|begin)\b|[∫∑]|\blim_|\bint_|\bd\/dx\b/.test(text)) throw new Wrong("Integrals, sums, limits and d/dx can't be drawn. Write the result as a function of x, and shade an area with an inequality for y.");
  let s = text.replace(/\$/g, "").replace(/\\left\s*\\?\{|\\\{/g, "{").replace(/\\right\s*\\?\}|\\\}/g, "}").replace(/\\(left|right)\s*\.?/g, "")
    .replace(/\\(text|mathrm|operatorname|textrm|mbox)\s*\{([^{}]*)\}/g, " $2 ").replace(/\\[,;:! ]|\\q?quad|\\displaystyle/g, " ");
  s = fractions(s).replace(/\\sqrt\s*\[([^\]]*)\]\s*\{/g, "root_($1){").replace(/root_\(([^)]*)\)\{([^{}]*)\}/g, "root($2, $1)")
    .replace(/\\(cdot|times)/g, "*").replace(/\\div/g, "/").replace(/\\(leq?|leqslant)(?![a-z])/g, "<=").replace(/\\(geq?|geqslant)(?![a-z])/g, ">=")
    .replace(/\\lt/g, "<").replace(/\\gt/g, ">").replace(/\\pm/g, "±").replace(/\\in(?![a-z])/g, "∈").replace(/\\infty|∞/g, " inf ").replace(/\\(to|rightarrow)/g, "→")
    .replace(/\\\\$/g, "").replace(/\\([a-zA-Z]+)/g, " $1 ");
  s = s.replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/÷/g, "/").replace(/π/g, " pi ").replace(/τ/g, " tau ").replace(/θ|ϑ/g, " theta ").replace(/∛/g, "cbrt ")
    .replace(/α/g, " alpha ").replace(/β/g, " beta ").replace(/λ/g, " lambda ").replace(/μ/g, " mu ").replace(/ω/g, " omega ").replace(/φ|ϕ/g, " phi ").replace(/σ/g, " sigma ")
    .replace(/(\d)\s*°/g, "($1*pi/180)").replace(/½/g, "(1/2)").replace(/¼/g, "(1/4)").replace(/\[\s*([A-Za-z])\s*\](?!\s*,)/g, "($1)");
  // Braces that only group, after ^ and _.
  for (let m; (m = /\^\s*\{/.exec(s));) { const [inside, end] = group(s, m.index + m[0].length - 1); s = `${s.slice(0, m.index)}^(${inside})${s.slice(end)}`; }
  return s.replace(/_\{([\p{L}\d]+)\}/gu, "_$1").replace(/_\s+/g, "_").trim();
}

/** Cut at commas and semicolons that are not inside anything. */
function commas(s) {
  const out = [];
  let depth = 0, from = 0;
  for (let i = 0; i < s.length; i++) {
    if ("([{".includes(s[i])) depth++;
    else if (")]}".includes(s[i])) depth--;
    else if ((s[i] === "," || s[i] === ";") && depth <= 0 && !(/\d/.test(s[i - 1] ?? "") && /^\d{3}(?!\d)/.test(s.slice(i + 1)))) { out.push(s.slice(from, i)); from = i + 1; }
  }
  out.push(s.slice(from));
  return out.map((p) => p.trim()).filter(Boolean);
}

const RELATION = /<=|>=|<|>|=/;
const END = String.raw`(-?\s*(?:\d+(?:\.\d+)?)?\s*(?:\*?\s*pi(?:\s*\/\s*\d+)?)?)`;
const SPAN = new RegExp(String.raw`^([xyt]|theta)\s*(?:=|:|∈|\bin\b|\bfrom\b|\brange\b)?\s*(?:from\b)?\s*[\[(]?\s*${END}\s*(?:\bto\b|\.\.+|,)\s*${END}\s*[\])]?$`);

/** Words around a span, put as the inequality it means. */
function spans(s) {
  const bound = /^([xyt])_?(min|max)\s*=\s*(.+)$/i.exec(s);
  if (bound) return `${bound[1]} ${bound[2].toLowerCase() === "min" ? ">=" : "<="} ${bound[3]}`;
  const m = SPAN.exec(s.replace(/^(domain|range|view)\s*:?\s*/i, ""));
  return m && /\d|pi/.test(m[2]) && /\d|pi/.test(m[3]) ? `${m[2]} <= ${m[1]} <= ${m[3]}` : s;
}

/** A condition may be several at once: `0 < x < 2 and y > 0`. */
const conditions = (s) => commas(s.replace(/\band\b|&&?|∧/g, ",")).map(spans).filter((c) => RELATION.test(c));

/** -> [{ text, conds: [text], name }] for one line, already mended. */
export function statements(line) {
  if (!line.trim() || /^\s*(#|\/\/|%|")/.test(line)) return [];
  let name = null;
  let body = line.replace(/^\s*(?:[*•]|-(?=\s+[a-zA-Z(]\w*\s*=)|\d+[.)](?=\s))\s+/, "");
  const note = COMMENT.exec(body);
  if (note) { body = body.slice(0, note.index); name = note[1]; }
  // x(t) = …, r(theta) = …: the letter in brackets only says what it runs along.
  body = plain(body).replace(/[;,.]+$/, "").replace(/^([xyr])\s*\(\s*(?:t|x|theta)\s*\)\s*=/, "$1 =").trim();
  // "Circle: x^2 + y^2 = 25", "A: (1, 2)"
  const headed = /^([\p{L}][\p{L}\d '’-]*(?:\([^)=<>]*\))?)\s*:\s*(?=\S)/u.exec(body);
  if (headed && !SPAN.test(body)) { name = headed[1].trim(); body = body.slice(headed[0].length); if (/^\(/.test(body) && /^\p{Lu}\w?$/u.test(name)) { body = `${name} = ${body}`; name = null; } }
  const aside = /(?<![=+*/^-])\s+(?:\(([^()<>+*/^]*\p{L}{3,}[^()<>+*/^]*)\)|"([^"]*)")$/u.exec(body);
  if (aside && !/^\s*(a?sin|a?cos|a?tan|sqrt|abs|ln|log|exp|pi|theta)\b/.test(aside[1] ?? "") && RELATION.test(body.slice(0, aside.index))) { body = body.slice(0, aside.index); name = aside[1] ?? aside[2]; }

  const conds = [], more = [];
  body = spans(body);
  for (;;) {
    let m;
    if ((m = /\s*\{([^{}:]*(?:<|>|=)[^{}:]*)\}$/.exec(body)) && !/[=(+*/^-]\s*$/.test(body.slice(0, m.index))) conds.unshift(...conditions(m[1]));
    else if ((m = /[\s,]+(?:for(?!\s+all)|if|when|where|with)\s+(.*)$/i.exec(body)) && m.index && RELATION.test(m[1])) {
      for (const c of conditions(m[1])) (/^[^<>]*=/.test(c) && !/[<>]/.test(c) ? more : conds).push(c);
    } else if ((m = /[\s,]+(?:for\s+all|for\s+real)\b.*$/i.exec(body)) && m.index) { /* said, and always so */ }
    else if ((m = /\s+\(([^()]*(?:<|>)[^()]*)\)$/.exec(body)) && RELATION.test(body.slice(0, m.index))) conds.unshift(...conditions(m[1]));
    else break;
    body = body.slice(0, m.index);
  }
  const parts = commas(body);
  if (parts.length > 1) {
    const rest = parts.slice(1);
    // "y = x, x > 0" limits it; "a = 1, b = 2" and "(1, 2), (3, 4)" are several.
    if (rest.every((p) => /[<>]/.test(p)) && /=/.test(parts[0])) { conds.push(...rest.map(spans)); body = parts[0]; } else if (parts.every((p) => RELATION.test(p) || /^\(.*\)$/.test(p))) { body = parts[0]; more.push(...rest); }
  }
  const all = [body, ...more].map((text, i) => ({ text, conds: i ? [] : conds, name: i ? null : name }));
  // ± is both of them.
  return all.flatMap((s) => (s.text.includes("±") ? ["+", "-"].map((sign) => ({ ...s, text: s.text.replace(/±/g, sign) })) : [s]));
}

/** A statement's trees. */
export function trees({ text, conds }, known) {
  try {
    return { ...parse(tokens(text, known)), conds: conds.map((c) => parse(tokens(c, known))) };
  } catch (e) {
    if (!(e instanceof Wrong)) throw e;
    const words = text.match(/\p{L}{2,}/gu) ?? [];
    if (words.length >= 3 && !/There is no function/.test(e.message)) throw new Wrong("That line is not maths. Write only expressions, one on each line.");
    throw e;
  }
}

/** The names the code gives values to, so that they're read as one word wherever they're used. */
export function defined(lines) {
  const funcs = new Set(), names = new Set();
  for (const line of lines) {
    const m = /^\s*(\p{L}[\p{L}\d_]*)\s*'*(\(\s*\p{L}+(?:\s*,\s*\p{L}+)*\s*\))?\s*=/u.exec(line);
    if (!m) continue;
    if (!m[2]) names.add(m[1]);
    else if (!/^(x|y|r|sin|cos|tan|sqrt|ln|log|exp|abs)$/.test(m[1])) funcs.add(m[1]);
  }
  return { funcs, names };
}
