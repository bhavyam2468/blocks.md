// Words with a little maths in them, the way models write labels: "speed $v_x$ (m/s)", "$30^\circ$",
// "$\frac{1}{2}mv^2$". Turned into runs of plain text the stage can draw: smaller and raised, smaller
// and lowered, slanted. No maths engine: a label is one line.
//
//   label(text) -> [{ t, up, scale, slant, bold, back }]   `up` in em, above the line; `back` in em, how far
//                                                          it steps back first (an arrow over a letter)
//   labelWidth(runs, size, weight)                         in px
//   plain(text)                                            the same as ordinary text, for reading aloud
//   greek(text)                                            \theta and the like, in text without $

import { widthOf } from "./text.mjs";

const SIGNS = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "θ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
  circ: "°", degree: "°", cdot: "·", times: "×", div: "÷", pm: "±", mp: "∓", leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", ne: "≠", approx: "≈", sim: "~", equiv: "≡", propto: "∝", infty: "∞", partial: "∂", nabla: "∇", sum: "Σ", int: "∫", to: "→", rightarrow: "→", Rightarrow: "⇒", leftarrow: "←", uparrow: "↑", downarrow: "↓", perp: "⊥", parallel: "∥", angle: "∠", ldots: "…", dots: "…", cdots: "…", prime: "′", ell: "ℓ", hbar: "ħ", degrees: "°", oplus: "⊕", otimes: "⊗", land: "∧", lor: "∨", neg: "¬", lnot: "¬", in: "∈", cup: "∪", cap: "∩", mid: "|", star: "*", bullet: "•", Longrightarrow: "⇒", leftrightarrow: "↔", rightleftharpoons: "⇌",
};
const NAMES = new Set(["sin", "cos", "tan", "cot", "sec", "csc", "arcsin", "arccos", "arctan", "sinh", "cosh", "tanh", "ln", "log", "exp", "lim", "max", "min"]);
const UP = 0.36, DOWN = -0.2, SMALL = 0.72;

/** The group starting at `i`: what's in the braces, or the one thing there. -> [inside, where it ends] */
function group(s, i) {
  if (s[i] !== "{") { const m = /^(\\[a-zA-Z]+|.)/u.exec(s.slice(i)); return [m?.[0] ?? "", i + (m?.[0].length ?? 0)]; }
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === "{") depth++;
    else if (s[j] === "}" && !--depth) return [s.slice(i + 1, j), j + 1];
  }
  return [s.slice(i + 1), s.length];
}

function maths(s, out, how) {
  const say = (t, more) => { if (t) out.push({ t, ...how, ...more }); };
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === "^" || c === "_") {
      const [inside, end] = group(s, i + 1);
      const scale = (how.scale ?? 1) * SMALL, up = (how.up ?? 0) + (c === "^" ? UP : DOWN) * (how.scale ?? 1);
      maths(inside, out, inside === "\\circ" ? how : { ...how, scale, up });
      i = end;
    } else if (c === "\\") {
      const name = /^\\([a-zA-Z]+|.)/.exec(s.slice(i))?.[1] ?? "";
      i += 1 + name.length;
      if (/^[,;:! ]$/.test(name)) { say(name === "!" ? "" : " "); continue; }
      if (/^(text|mathrm|textrm|operatorname|mbox|textnormal|mathsf|rm)$/.test(name)) { const [inside, end] = group(s, i); say(inside.replace(/\\([a-zA-Z]+)/g, (all, n) => SIGNS[n] ?? all), { slant: false }); i = end; continue; }
      if (/^(mathbf|textbf|boldsymbol|bm)$/.test(name)) { const [inside, end] = group(s, i); maths(inside, out, { ...how, bold: true }); i = end; continue; }
      if (/^(mathit|textit|displaystyle|left|right|limits|nolimits|quad|qquad)$/.test(name)) { if (name === "quad" || name === "qquad") say(" "); continue; }
      if (/^(vec|overrightarrow|hat|bar|overline|dot|tilde)$/.test(name)) {
        const [inside, end] = group(s, i), from = out.length;
        maths(inside, out, how);
        const wide = labelWidth(out.slice(from), 1), sign = { vec: "→", overrightarrow: "→", hat: "^", bar: "–", overline: "–", dot: "·", tilde: "~" }[name];
        const scale = (how.scale ?? 1) * 0.66, own = widthOf(sign, scale);
        out.push({ t: sign, ...how, slant: false, scale, up: (how.up ?? 0) + 0.62, back: (wide + own) / 2, on: Math.max(0, (wide - own) / 2) });
        i = end;
        continue;
      }
      if (name === "frac" || name === "dfrac" || name === "tfrac") {
        const [top, a] = group(s, i), [under, b] = group(s, a), wrap = (x) => (/[+\-−\s]/.test(x.trim()) ? `(${x})` : x);
        maths(wrap(top), out, how); say("/", { slant: false }); maths(wrap(under), out, how);
        i = b;
        continue;
      }
      if (name === "binom") { const [n, a] = group(s, i), [k, b] = group(s, a); say("C(", { slant: false }); maths(n, out, how); say(", ", { slant: false }); maths(k, out, how); say(")", { slant: false }); i = b; continue; }
      if (name === "sqrt") { const [inside, end] = group(s, i); say("√", { slant: false }); maths(inside.length > 1 && !/^\\?[a-zA-Z0-9]+$/.test(inside) ? `(${inside})` : inside, out, how); i = end; continue; }
      if (NAMES.has(name)) { say(`${/[a-zA-Z0-9)]$/.test(out.at(-1)?.t ?? "") ? " " : ""}${name}${/^\s*[({]/.test(s.slice(i)) ? "" : " "}`, { slant: false }); while (s[i] === " ") i++; continue; }
      const sign = SIGNS[name];
      say(sign ?? name, { slant: sign ? /[α-ωϑ]/.test(sign) : false });
    } else if (c === "{" || c === "}") i++;
    else {
      const m = /^([a-zA-Z]+|[^a-zA-Z\\^_{}]+)/.exec(s.slice(i))[0];
      say(m.replace(/-/g, "−").replace(/~/g, " "), { slant: /[a-zA-Z]/.test(m) });
      i += m.length;
    }
  }
}

/** \theta and the like in text that isn't marked as maths. */
export const greek = (text) => String(text).replace(/\\([a-zA-Z]+)/g, (all, n) => SIGNS[n] ?? (NAMES.has(n) ? n : all));

const kept = new Map();
export function label(text) {
  const key = String(text ?? "");
  if (kept.has(key)) return kept.get(key);
  const out = [];
  // A $ opens maths only right before something, and closes it only right after: "$5 and $6" are prices.
  let at = 0;
  const words = (t) => { t = greek(t.replace(/\\([$%&#_{}])/g, "$1")); if (t) out.push({ t }); };
  for (const m of key.matchAll(/(?<!\\)\$(?!\s)((?:\\.|[^$\\])*?(?:\\[%$&#_{}]|[^\s\\]))\$(?!\d)/g)) {
    words(key.slice(at, m.index));
    maths(m[1], out, {});
    at = m.index + m[0].length;
  }
  words(key.slice(at));
  // Neighbours that look the same are one.
  const runs = out.reduce((to, r) => {
    const last = to.at(-1);
    if (last && !r.back && !last.back && ["up", "scale", "slant", "bold"].every((k) => (last[k] || 0) === (r[k] || 0))) last.t += r.t; else to.push({ ...r });
    return to;
  }, []);
  if (kept.size > 500) kept.clear();
  kept.set(key, runs);
  return runs;
}

export function labelWidth(runs, size, weight = 400) {
  return runs.reduce((w, r) => w + widthOf(r.t, size * (r.scale ?? 1), r.bold ? 500 : weight) - (r.back ?? 0) * size + (r.on ?? 0) * size, 0);
}
export const plain = (text) => label(text).filter((r) => !r.back).map((r) => (r.up > 0 ? `^${r.t}` : r.t)).join("").replace(/\s+/g, " ").trim();
