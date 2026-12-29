// Charts, from matplotlib. The model writes the code it has seen a million times; here it's read and run by
// a small Python of our own (python.mjs, np.mjs, plt.mjs), what it says about the data is kept, and the
// picture is the app's (shapes.mjs).
//
// Such code starts with the numbers and only then says what to make of them. So the numbers show first, as
// dots landing on the ground one by one, and turn into bars or a line once that's known.

import { run } from "./python.mjs";
import { math } from "./maths.mjs";
import { Arr, numpy } from "./np.mjs";
import { pyplot } from "./plt.mjs";
import { shapes } from "./shapes.mjs";

/** Put at the end of code whose numbers nobody gave: they're the model's own, and the picture says so. */
const MEMORY = "# numbers from memory";
const NAMES = { np: "numpy", plt: "matplotlib.pyplot", math: "math", random: "random" };

const random = (np) => { const D = np.get("random"), R = { seed: D.get("seed"), random: () => D.get("random")([], {}), uniform: (a) => D.get("uniform")(a.slice(0, 2), {}), randint: ([a, b]) => D.get("randint")([a, b + 1], {}), gauss: (a) => D.get("normal")(a.slice(0, 2), {}), choice: ([l]) => D.get("choice")([l], {}) }; return { name: "random", keys: () => Object.keys(R), get: (n) => R[n] }; };

/** Lists of plain numbers, and of names, that the code has put down so far: { values, names, open }. */
function waiting(env, open) {
  let values = null, names = null, still = false;
  const see = (v) => {
    const all = v instanceof Arr ? v.v : v;
    if (!Array.isArray(all) || !all.length || all.length > 24) return;
    if (all.every((x) => typeof x === "number" && Number.isFinite(x))) { if (values && !names && values.length === all.length && steady(values)) names = values.map(String); values = all; } else if (all.every((x) => typeof x === "string") && !all.every((x) => /^#|^(tab:|light|dark)|^(red|blue|green|orange|gray|grey|skyblue|gold)$/.test(x))) names = all;
  };
  for (const v of env.values()) if (v instanceof Map) { see([...v.keys()]); see([...v.values()]); } else see(v);
  // The list that's being written right now: what's in it is there already.
  const part = open && /^\s*[A-Za-z_]\w*\s*=\s*(?:np\.array\(\s*)?\[([^[\]]*)$/.exec(open.replace(/#[^\n]*/g, ""));
  if (part) {
    const all = part[1].split(",").slice(0, -1).map((t) => t.trim()).filter(Boolean);
    if (all.length && all.every((t) => /^-?[\d_]*\.?\d+$/.test(t))) { values = all.map((t) => Number(t.replace(/_/g, ""))); still = true; } else if (all.length && all.every((t) => /^(['"]).*\1$/.test(t)) && !all.every((t) => /^.#/.test(t))) names = all.map((t) => t.slice(1, -1));
  }
  if (values && steady(values) && !still && values.length > 2) { names ??= values.map(String); values = null; }
  return values || names ? { values, names, open: still } : null;
}
const steady = (v) => v.length > 2 && v.every((x, i) => !i || Math.abs(x - v[i - 1] - (v[1] - v[0])) < 1e-9) && v[1] !== v[0];

/** Whether most of the numbers drawn are in neither the chat nor worked out: written down from memory. */
function fromMemory(code, axes, given) {
  const written = new Set((code.match(/(?<![\w.])\d[\d_]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/_/g, ""))));
  const known = (v) => { for (const g of given) for (const k of [1, 100, 1e3, 1e5, 1e6, 1e7, 1e9]) if (Math.abs(g * k - v) < 1e-9 * Math.max(1, v) || Math.abs(g / k - v) < 1e-9) return true; return false; };
  const all = axes.flatMap((a) => [...a.series.filter((s) => s.type !== "hist").flatMap((s) => s.y), ...(a.pie?.values ?? [])]).filter((v) => typeof v === "number").map(Math.abs).filter((v) => v && written.has(v));
  return all.length > 1 && all.filter((v) => !known(v)).length > all.length / 2;
}

function read(code, { done = true, given = null } = {}) {
  const np = numpy(), { module, figure } = pyplot();
  const r = run(code, { done, names: NAMES, modules: { numpy: np, "matplotlib.pyplot": module, math: math(), random: random(np) } });
  const axes = figure.all.map((a) => a.ax).filter((a) => a.series.length || a.pie || a.heat || a.boxes);
  const { faults } = r;
  if (done) {
    if (!axes.length && !faults.length) faults.push({ line: 0, say: "Nothing is drawn. End with a call such as plt.bar or plt.plot.", hides: true });
    for (const a of axes) if ([...a.series.flatMap((s) => s.y), ...(a.pie?.values ?? [])].some((v) => typeof v !== "number")) faults.push({ line: 0, say: "Some of the values are text. They have to be numbers.", hides: true });
    if (axes.some((a) => a.pie && (a.pie.values.some((v) => v < 0) || !a.pie.values.some((v) => v > 0)))) faults.push({ line: 0, say: "The parts of a pie have to be above zero.", hides: true });
    if (given && axes.length && !r.code.includes(MEMORY) && fromMemory(r.code, axes, given)) r.code = `${r.code.trimEnd()}\n${MEMORY}`;
  }
  const model = { axes, title: figure.title, memory: r.code.includes(MEMORY), pending: axes.length ? null : waiting(r.env, r.open) };
  return { code: r.code, model, faults, empty: !axes.length && !model.pending };
}

export default {
  name: "chart",
  about: "data: amounts to compare, parts of a whole, something changing over time",
  words: ["bar", "bars", "pie", "line", "plot", "histogram", "scatter", "trend", "data", "statistics", "comparison", "distribution", "heatmap", "boxplot"],
  lang: "python",
  card: `You write matplotlib code for one chart that is shown inside a chat answer. The app draws it and picks every colour, font and size itself. Write only the code.
- Put the numbers and names first, in plain lists.
- Use the numbers you are given, all of them. Only when there are none, use ones you are sure of.
- Let the code do every sum: write the formula, never a result you worked out yourself.
- Pick the chart by what it has to show: bars to compare amounts, a line for something over time, a pie for the parts of one whole.
- Things measured in different units don't belong on one scale. Give each its own chart with subplots, or leave them out.
- Name the y axis with its unit in brackets, and keep names short.
- Only matplotlib and numpy (as np) are there.`,
  opening: "import matplotlib.pyplot as plt\n",
  temperature: 0.2,
  note: (text) => `# ${text}`,
  read,
  shapes,
  moves: false,
};
