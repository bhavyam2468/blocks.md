// How wide words come out in the app's font, worked out without a page. A kind lays its picture out the
// same way in the window and in core, and a label that would be cut off or run into another one has to
// be caught in both.
//
//   widthOf(text, size, weight)      in px
//   fit(text, room, size, weight)    as much of it as fits, with … where it was cut
//   wrap(text, room, size, weight)   its lines, broken between words
//
// The widths are Google Sans's own, at 1000 to the em (measured from the font file).

/** From the space to ~, in order. */
const ASCII = [232,236,320,640,540,828,623,177,321,321,425,556,236,439,236,300,643,430,524,533,591,559,555,527,
  550,555,236,236,495,566,495,487,882,670,600,736,701,544,529,806,696,243,530,627,505,864,706,822,
  574,822,591,555,530,667,633,944,619,585,570,316,300,316,463,476,397,531,600,540,600,561,362,595,
  562,209,209,504,209,873,559,594,600,600,370,471,364,559,508,775,473,508,486,311,235,311,534];
const MORE = new Map([..."–—…’‘“”×÷·°±²³µπθ≤≥≠≈√∞→←↑↓−αβγδλσωφΔΩ₂₃€£₹¥½é"].map((c, i) => [c, [600,900,696,222,222,391,391,544,542,236,322,542,298,318,629,690,556,549,549,549,549,549,713,1000,1000,451,451,556,578,575,500,557,500,617,781,648,668,748,388,407,634,523,572,570,718,561][i]]));
/** A letter that isn't in the table: Latin and most scripts, and the square ones (Chinese, Japanese, Korean, emoji). */
const OTHER = 580, SQUARE = 1000;
/** Medium weight runs this much wider than regular. */
const MEDIUM = 1.03;

export function widthOf(text, size = 12, weight = 400) {
  let sum = 0;
  for (const c of String(text)) {
    const n = c.codePointAt(0);
    sum += n >= 32 && n < 127 ? ASCII[n - 32] : MORE.get(c) ?? (n >= 0x2e80 ? SQUARE : n >= 0x300 && n < 0x370 ? 0 : OTHER);
  }
  return (sum / 1000) * size * (weight >= 500 ? MEDIUM : 1);
}

export function fit(text, room, size, weight) {
  if (widthOf(text, size, weight) <= room) return text;
  const all = [...text];
  while (all.length && widthOf(`${all.join("").trimEnd()}…`, size, weight) > room) all.pop();
  return all.length ? `${all.join("").trimEnd()}…` : "";
}

export function wrap(text, room, size, weight) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && widthOf(next, size, weight) > room) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
