// How much of something there is, as a ring that fills. This is the smallest complete element here, so it's also the
// one to copy when you make your own.
//
//   value: 62
//   of: 100
//   label: Battery
//   unit: %

import { arc } from "../kit/draw.mjs";
import { SMALL } from "../kit/look.mjs";
import { widthOf } from "../kit/text.mjs";

const KEYS = ["value", "of", "label", "unit"], THICK = 9, MOST = 150;

/** The reader is the linter: it gives back what it understood, and what's wrong in words a model can act on. */
function read(code, { done = false } = {}) {
  const model = { of: 100, label: "", unit: "" }, faults = [];
  code.split("\n").forEach((l, line) => {
    if (!l.trim()) return;
    const [, key, value] = /^\s*(\w+)\s*:\s*(.*)$/.exec(l) ?? [];
    if (!KEYS.includes(key)) { if (done) faults.push({ line, say: `A dial has these lines: ${KEYS.join(", ")}.`, hides: true }); return; }
    model[key] = key === "value" || key === "of" ? parseFloat(value) : value.trim();
  });
  if (done && !Number.isFinite(model.value)) faults.push({ line: 0, say: "value has to be a number.", hides: true });
  if (done && !(model.of > 0)) faults.push({ line: 0, say: "of has to be a number above 0.", hides: true });
  return { code, model, faults, empty: !Number.isFinite(model.value) };
}

/** Plain shapes, each with an id. When the value changes, the shape with the same id glides to its new place. */
function shapes({ value, of, label, unit }, { width }) {
  const size = Math.min(width, MOST), r = size / 2 - THICK, c = size / 2, part = Math.min(1, Math.max(0, value / of)), says = `${+value.toFixed(2)}${unit === "%" ? "%" : unit ? ` ${unit}` : ""}`;
  const big = Math.min(26, (r * 1.5 * 26) / widthOf(says, 26, 500));
  return {
    width: size, wide: size, height: size, says: `${label || "Dial"}: ${says} of ${of}`,
    shapes: [
      { type: "path", id: "all", d: arc(c, c, r, -90, 270), ink: 0.12, width: THICK },
      { type: "path", id: "part", d: arc(c, c, r, -90, -90 + 360 * Math.max(0.001, part)), ink: "hot", width: THICK, grow: true },
      { type: "text", id: "value", x: c, y: label ? c - 7 : c, text: says, size: big, weight: 500 },
      ...(label ? [{ type: "text", id: "label", x: c, y: c + 15, text: label, size: SMALL, ink: "soft" }] : []),
    ],
  };
}

export default {
  name: "dial",
  about: "how much of a whole, as a ring: a battery, a goal, a score",
  words: ["gauge", "ring", "progress", "meter"],
  lang: "text",
  card: `You write a dial.
- Four lines at most: value, of, label and unit, each followed by a colon.
- of is what a full ring stands for.
- The label is one or two words.`,
  read, shapes,
};
