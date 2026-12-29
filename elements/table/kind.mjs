// A table or a row of cells inside a template (blocks/template), from a Markdown table. With a heading over its
// columns it's a table; without one, its cells are boxes: an array, a grid, a board, a memory.
//
//   **5**   the one it's about now      ~~5~~   done with      _mid_   words beside the boxes, no box of its own
//
// A table with the inputs' names over its columns knows where it stands: the row that has their values now is lit,
// and pressing another row sets them to that.

import { label, labelWidth, plain } from "../kit/label.mjs";
import { AREA, HAIR, NAME, SMALL, THIN, turn } from "../kit/look.mjs";
import { wrap } from "../kit/text.mjs";

const PAD = 12, LINE = 17, ROW = 30, CELL = { size: 40, gap: 6 }, WIDEST = 190, LEAST = 34, MOST = { rows: 40, cells: 400 };
const cut = (line) => line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
const RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

function cellOf(raw) {
  const strong = /^\*\*(.+)\*\*$/.exec(raw), gone = /^~~(.+)~~$/.exec(raw), beside = /^_([^_].*)_$/.exec(raw);
  return { text: (strong ?? gone ?? beside)?.[1] ?? raw, look: strong ? "strong" : gone ? "gone" : beside ? "beside" : "" };
}
function read(code, { done = false } = {}) {
  const lines = code.split("\n"), faults = [], rows = [];
  let head = null, rule = false;
  lines.forEach((l, line) => {
    if (!l.trim()) return;
    if (!l.includes("|")) { faults.push({ line, say: "Every line of a table has its cells between | signs.", hides: true }); return; }
    if (!rule && RULE.test(l)) { rule = true; head = rows.shift() ?? null; return; }
    rows.push(cut(l).map(cellOf));
  });
  if (head && !head.some((c) => c.text)) head = null;
  if (done && !rows.length && !faults.length) faults.push({ line: 0, say: "The table has no rows.", hides: true });
  if (rows.length > MOST.rows || rows.flat().length > MOST.cells) faults.push({ line: 0, say: `A table has at most ${MOST.rows} rows and ${MOST.cells} cells.`, hides: true });
  const n = Math.max(head?.length ?? 0, ...rows.map((r) => r.length));
  if (done && head) { const odd = rows.findIndex((r) => r.length !== head.length); if (odd >= 0) faults.push({ line: 0, say: `Row ${odd + 1} has ${rows[odd].length} cells and the heading ${head.length}.`, hides: true }); }
  for (const r of rows) while (r.length < n) r.push({ text: "", look: "" });
  return { code, model: { head, rows, n }, faults, empty: !rows.length };
}

const same = (text, value) => text === String(value) || (text.trim() !== "" && Number(text.replace("−", "-")) === Number(value));
/** Which columns are inputs of the template it's in. */
export const inputsOf = ({ head, inputs = [] }) => (head ?? []).map((c) => inputs.find((n) => n === plain(c.text)) ?? null);

const width = (c, size = NAME) => labelWidth(label(c.text), size, c.look === "strong" ? 500 : 400);

/** The smallest a box may get when a row is long. */
const TINY = 20;
function boxes({ rows, n }, room) {
  const wide = Math.max(CELL.size, ...rows.flat().filter((c) => c.look !== "beside").map((c) => width(c) + 16));
  const gap = n > 10 ? 3 : CELL.gap, fits = (room - (n - 1) * gap) / n, w = Math.min(wide, 120, Math.max(TINY, wide <= CELL.size + 8 ? fits : 0) || 120), all = n * w + (n - 1) * gap, out = [], x0 = 0;
  let y = 0;
  rows.forEach((r, i) => {
    const words = r.every((c) => !c.text || c.look === "beside"), h = words ? 20 : CELL.size;
    r.forEach((c, j) => {
      if (!c.text) return;
      const x = x0 + j * (w + gap), strong = c.look === "strong", group = `${i}:${j}`, after = turn(j + i);
      if (c.look !== "beside") out.push({ type: "rect", id: `b:${i}:${j}`, x, y, w, h, r: 8, fill: strong ? "hot" : c.look === "gone" ? "paper" : AREA, ink: strong ? "hot" : c.look === "gone" ? "hair" : 0.12, width: THIN, group, after });
      out.push({ type: "text", id: `t:${i}:${j}`, x: x + w / 2, y: y + h / 2 + 0.5, text: c.text, size: c.look === "beside" ? SMALL : NAME, weight: strong ? 500 : 400, ink: strong ? "paper" : c.look === "gone" ? "faint" : c.look === "beside" ? "soft" : "ink", group, after });
    });
    y += h + (words ? 2 : CELL.gap);
  });
  return { height: Math.max(0, y - CELL.gap) + 2, wide: all, shapes: out, says: rows.map((r) => r.map((c) => plain(c.text)).join(", ")).join("; ") };
}

function shapes(model, { width: room }) {
  if (!model.head) return boxes(model, room);
  const { head, rows, n, now = {} } = model, out = [];
  // As wide as its words; with too little room, the widest columns wrap.
  const cols = Array.from({ length: n }, (_, j) => Math.min(WIDEST, Math.max(LEAST, ...[head, ...rows].map((r) => width(r[j]) + PAD * 2 + 2))));
  for (let over = cols.reduce((a, b) => a + b, 0) - room; over > 0.5;) { const most = Math.max(...cols), j = cols.indexOf(most); if (most <= LEAST + 14) break; const by = Math.min(over, 8); cols[j] -= by; over -= by; }
  const sum = cols.reduce((a, b) => a + b, 0), more = Math.max(0, Math.min(room, sum * 1.5) - sum) / n, W = sum + more * n;
  const xs = cols.map((_, j) => cols.slice(0, j).reduce((a, b) => a + b, 0) + more * j), wide = cols.map((c) => c + more);
  const lines = (c, j) => (width(c) <= wide[j] - PAD * 2 + 1 || c.text.includes("$") ? [c.text] : wrap(c.text, wide[j] - PAD * 2, NAME));
  const numbers = Array.from({ length: n }, (_, j) => rows.every((r) => !r[j].text || /^[-−+$]?[\d.,]+\s*%?$/.test(r[j].text) || r[j].text.length < 3));
  const names = inputsOf(model), takes = names.some(Boolean);
  let y = 0;
  const draw = (r, i) => {
    const cells = r.map((c, j) => lines(c, j)), h = Math.max(ROW, Math.max(...cells.map((l) => l.length)) * LINE + 12), group = i < 0 ? undefined : `r:${i}`, after = turn(i + 1);
    const lit = i >= 0 && takes && names.every((name, j) => !name || same(r[j].text, now[name]));
    const press = i >= 0 && takes && { sets: Object.fromEntries(names.flatMap((name, j) => (name ? [[name, r[j].text]] : []))), cursor: "pointer" };
    if (i >= 0) out.push({ type: "rect", id: `row:${i}`, x: 0, y: y + 1, w: W, h: h - 2, r: 8, fill: "hot", opacity: lit ? 0.13 : 0, group, from: { opacity: 0 }, ...press });
    if (i > 0) out.push({ type: "line", id: `line:${i}`, x1: 4, x2: W - 4, y1: y, y2: y, ink: "hair", width: HAIR, opacity: 0.55, after });
    cells.forEach((all, j) => all.forEach((text, k) => out.push({
      type: "text", id: `${i < 0 ? "h" : `c:${i}`}:${j}:${k}`, x: numbers[j] ? xs[j] + wide[j] / 2 : xs[j] + PAD, anchor: numbers[j] ? "middle" : "start", y: y + h / 2 + (k - (all.length - 1) / 2) * LINE + 0.5,
      text, size: NAME, weight: r[j].look === "strong" || lit ? 500 : 400, ink: i < 0 ? "soft" : r[j].look === "strong" ? "hot" : r[j].look === "gone" ? "faint" : "ink", group, after, ...press,
    })));
    y += h;
    if (i < 0) { out.push({ type: "line", id: "rule", x1: 4, x2: W - 4, y1: y, y2: y, ink: "faint", width: HAIR }); y += 3; }
  };
  draw(head, -1);
  rows.forEach(draw);
  return { height: Math.ceil(y + 1), wide: W, shapes: out, says: `A table of ${head.map((c) => plain(c.text)).join(", ")}, ${rows.length} rows.` };
}

export default {
  name: "table", within: true, lang: "markdown",
  about: "values in rows and columns, or without a heading a row of boxes such as an array",
  words: [], card: "", opening: "",
  note: (text) => `<!-- ${text} -->`,
  read, shapes,
  moves: false,
};
