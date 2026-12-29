// A few words or a formula inside a template (blocks/template): what a picture beside it comes to, with its numbers.
//
//   # $F = 24$ N      big: the answer
//   **mostly this**   stronger
//   anything else     a line, wrapped where it has to be. Maths stands between $ signs
//   (an empty line)   a little room

import { label, labelWidth, plain } from "../kit/label.mjs";
import { WORDS } from "../kit/look.mjs";

const LOOKS = { big: { size: 24, line: 34, weight: 500, ink: "ink" }, strong: { size: WORDS, line: 21, weight: 500, ink: "ink" }, plain: { size: WORDS, line: 21, weight: 400, ink: "soft" } };
const AIR = 9, MOST = 16;

function read(code, { done = false } = {}) {
  const items = code.trim().split("\n").map((raw) => {
    const l = raw.trim(), big = /^#+\s+(.*)$/.exec(l), strong = /^\*\*(.+)\*\*$/.exec(l);
    return { look: big ? "big" : strong ? "strong" : "plain", text: (big?.[1] ?? strong?.[1] ?? l.replace(/^[-*]\s+/, "")).replace(/\*\*/g, "") };
  });
  const faults = [], empty = !items.some((i) => i.text);
  if (done && empty) faults.push({ line: 0, say: "There is nothing in this note.", hides: true });
  if (items.length > MOST) faults.push({ line: MOST, say: `A note has at most ${MOST} lines.`, hides: true });
  return { code, model: { items }, faults, empty };
}

/** Lines that fit, broken between words and never inside maths. */
function broken(text, room, { size, weight }) {
  const words = text.match(/(?:\$[^$]*\$|[^\s$])+/g) ?? [], lines = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && labelWidth(label(next), size, weight) > room) { lines.push(line); line = w; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

function shapes({ items }, { width }) {
  const out = [];
  let y = 0, wide = 0;
  items.forEach(({ look, text }, i) => {
    if (!text) { y += AIR; return; }
    const { size, line, weight, ink } = LOOKS[look];
    // Something big that's too long for one line gets a little smaller first.
    const at = look === "big" ? Math.max(17, Math.min(size, (size * width) / (labelWidth(label(text), size, weight) || 1))) : size;
    for (const [k, l] of broken(text, width, { size: at, weight }).entries()) {
      out.push({ type: "text", id: `${i}:${k}`, x: 0, y: y + line / 2, text: l, size: at, weight, ink, anchor: "start" });
      wide = Math.max(wide, labelWidth(label(l), at, weight));
      y += line;
    }
  });
  return { height: Math.ceil(y + 2), wide: Math.ceil(wide), shapes: out, says: items.map((i) => plain(i.text)).join(" ") };
}

export default {
  name: "note", within: true, lang: "text",
  about: "a few words, a formula or a result",
  words: [], card: "", opening: "",
  note: (text) => text,
  read, shapes,
  moves: false,
};
