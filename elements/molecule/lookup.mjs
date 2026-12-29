// Finding a molecule by its name in names.json, forgivingly: case, hyphens, spaces, "acid", a formula in
// brackets behind the name, British and American spelling, the s of a plural, and one typo when only one
// name is that close. A name that isn't in the table finds nothing; it is never guessed.
//
//   keyOf(name)       what a name is compared by
//   cleaned(name)     the name without a formula behind it, the first letter a capital
//   find(name)        -> { name, label, smiles, formula, at } | null    label: the name it was found by

import table from "./names.json" with { type: "json" };

const SPELLING = [[/sulph/g, "sulf"], [/oestr/g, "estr"], [/haem/g, "hem"], [/aluminium/g, "aluminum"], [/caesium/g, "cesium"], [/ae(?=th|mi|sth)/g, "e"], [/ou(?=r\b)/g, "o"], [/ise\b/g, "ize"], [/yl alcohol$/, "ylalcohol"]];
const FORMULA = /^(?:[A-Z][a-z]?\d*[+-]?)+$/;

/** A name as it is compared: nothing but letters and digits, lower case, no roman numerals in brackets. */
export function keyOf(name) {
  let s = String(name).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  s = s.replace(/\((?:i{1,3}|iv|v|vi{0,3})\)/g, "");
  for (const [from, to] of SPELLING) s = s.replace(from, to);
  return s.replace(/[^a-z0-9]/g, "");
}

/** "Aspirin (C9H8O4)" and "aspirin, C9H8O4" are aspirin. */
export function cleaned(name) {
  let s = String(name).trim().replace(/\s+/g, " ");
  const tail = /(?:\s*\(([^()]+)\)|,\s*(\S+))$/.exec(s);
  if (tail && FORMULA.test((tail[1] ?? tail[2]).replace(/[\s·]/g, ""))) s = s.slice(0, tail.index).trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const keys = new Map();
// A name that starts with | isn't one: it's where the atoms stand, for the few that can't be laid out well.
for (const [name, smiles, formula, ...others] of table) {
  const at = others.find((o) => o[0] === "|");
  for (const n of [name, ...others]) if (n[0] !== "|" && !keys.has(keyOf(n))) keys.set(keyOf(n), { name, smiles, formula, at, label: n.charAt(0).toUpperCase() + n.slice(1) });
}
const sorted = [...keys.keys()];

/** The most edits one letter more, one less or one changed. */
function close(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** What stands before the name in front of a molecule's: L-, D-, (S)-. Dropped as the last try. */
const PREFIX = /^(?:dl|[ld]|\([+-]\)|\([rs]\)|\([ez]\)|[rsez]|cis|trans)(?=[a-z0-9]{4})/;

export function find(name) {
  const key = keyOf(cleaned(name));
  if (!key) return null;
  const tries = [key, key.replace(/acid$/, ""), `${key}acid`, key.replace(/s$/, ""), key.replace(PREFIX, "")];
  for (const t of tries) if (t && keys.has(t)) return keys.get(t);
  const most = key.length >= 11 ? 2 : key.length >= 5 ? 1 : 0;
  if (!most) return null;
  let best = most + 1, found = null, tied = false;
  for (const k of sorted) {
    const d = close(key, k, most);
    if (d > most) continue;
    if (d < best) { best = d; found = keys.get(k); tied = false; } else if (d === best && keys.get(k) !== found) tied = true;
  }
  return tied ? null : found;
}

/** The molecules a sentence names, in its order, longest names first. */
export function named(text) {
  const words = text.split(/[^\p{L}\p{N}'-]+/u).filter(Boolean), out = [];
  for (let i = 0; i < words.length; i++) for (let n = Math.min(4, words.length - i); n; n--) {
    const name = words.slice(i, i + n).join(" "), had = name.length > 2 && find(name);
    if (had) { if (!out.includes(had.label)) out.push(had.label); i += n - 1; break; }
  }
  return out;
}
