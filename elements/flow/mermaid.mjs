// One line of a Mermaid flowchart, taken apart and, where a small model got it wrong in a way that can
// only mean one thing, put together again. A chain is boxes and arrows in turn: `A[x] & B -->|yes| C`.
//
//   statements(line, partial) -> { statements: [{ groups: [[node]], links: [link] }], fixed, lost }
//     node   { id, label, shape, done }       `done` false: it may still be half written
//     link   { dash, thick, head, both, label }
//     fixed  something had to be put right, so the line has to be written again: `written(statements)`
//     lost   from here on the line makes no sense

/** A box's brackets, longest first, and what each is called. */
const SHAPES = [["(((", ")))", "round"], ["([", "])", "round"], ["((", "))", "round"], ["[(", ")]", "box"], ["[[", "]]", "box"], ["{{", "}}", "box"], ["[/", "/]", "box"], ["[/", "\\]", "box"], ["[\\", "\\]", "box"], ["[\\", "/]", "box"], ["[", "]", "box"], ["(", ")", "round"], ["{", "}", "ask"], [">", "]", "box"]];
const CLOSERS = ")]}";
const ARROW = /^(<|x(?=-)|o(?=-))?(-{2,}[>xo]|-{3,}|={2,}[>xo]|={3,}|-\.+->|-\.+-|~{3,})/;
/** `-- words -->`, `== words ==>`, `-. words .->` */
const WORDED = /^(<)?(--|==|-\.)(?![->=.])\s*("[^"]*"|[^|]*?)\s*(-{2,}[>xo]|-{3,}|={2,}[>xo]|={3,}|\.+->|\.+-)/;
/** Arrows that aren't Mermaid's but can't mean anything else. */
const WRONG = /^(- -+>|-- >|[—–]+>|-?[—–]-*>|→|⟶|⇒|->>?|=>|-->>|<-->>)/;
const ID = /^[^\s[\](){}<>|&;:,"'`=~.\-→⟶⇒—–@]+(?:[-.](?![-.>=])[^\s[\](){}<>|&;:,"'`=~.\-→⟶⇒—–@]+)*/u;

export const straight = (text) => text.replace(/[“”„«»]/g, '"').replace(/[‘’]/g, "'");
const unmarked = (text) => text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1").replace(/`([^`]*)`/g, "$1").replace(/(^|\s)\*(?!\s)([^*]+?)\*(?=\s|$)/g, "$1$2");
export const idFrom = (words) => words.trim().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "") || "box";

/** What's inside a box's brackets, from `at`. -> { text, end, close, ok, quoted } */
function inside(s, at, open, closers) {
  let i = at;
  while (s[i] === " ") i++;
  if (s[i] === '"') {
    const shut = s.indexOf('"', i + 1);
    if (shut > 0) {
      const close = closers.find((c) => s.startsWith(c, shut + 1));
      if (close) return { text: s.slice(i + 1, shut), end: shut + 1 + close.length, close, ok: true, quoted: true };
    }
  }
  // Without quotes: up to the bracket that closes it, counting the ones of its own kind in between.
  const own = open.at(-1), depth = { n: 0 };
  let quoted = false;
  for (let j = at; j < s.length; j++) {
    if (s[j] === '"') quoted = !quoted;
    const close = !depth.n && closers.find((c) => s.startsWith(c, j));
    // A closer with more of the label behind it, as in `f(x)` inside round brackets, isn't the end.
    if (close && !(quoted && s.indexOf('"', j + 1) >= 0)) return { text: s.slice(at, j), end: j + close.length, close, ok: true };
    if (s[j] === own) depth.n++;
    else if (depth.n && s[j] === closers[0].at(-1)) depth.n--;
  }
  // Never closed, or closed with the wrong one: it ends where the next arrow starts, or with the line.
  const rest = s.slice(at), cut = rest.search(/\s(-{2,}|={2,}|-\.|->|=>|→)|;\s*$/);
  let text = cut < 0 ? rest : rest.slice(0, cut);
  const end = at + text.length;
  const last = text.trimEnd();
  if (CLOSERS.includes(last.at(-1)) && !last.includes({ ")": "(", "]": "[", "}": "{" }[last.at(-1)])) text = last.slice(0, -1);
  return { text, end, close: closers[0], ok: false };
}

/** One box, at the start of `s`. -> { node, n, fixed } or null */
function box(s, partial) {
  if (s.startsWith("[*]")) return { node: { id: "[*]", done: true }, n: 3 };
  let id = ID.exec(s)?.[0] ?? "", n = id.length, fixed = false;
  // `My box --> other`: a name with spaces becomes an id and its words the label.
  let words = id;
  while (id) {
    const more = /^ +/.exec(s.slice(n));
    const next = more && ID.exec(s.slice(n + more[0].length))?.[0];
    if (!next || /^[xo]$/.test(next) && /^[-=]/.test(s.slice(n + more[0].length + 1))) break;
    words += ` ${next}`; n += more[0].length + next.length;
  }
  const spaced = words !== id;
  const gap = /^ */.exec(s.slice(n))[0].length;
  const at = n + gap;
  // The newer way of saying it: id@{ shape: diam, label: "words" }
  const meta = id && /^@\{([^}]*)(\}|$)/.exec(s.slice(at));
  if (meta) {
    const said = /label:\s*"([^"]*)"/.exec(meta[1])?.[1], shape = /shape:\s*([\w-]+)/.exec(meta[1])?.[1];
    return { node: { id, label: said, shape: /^(diam|decision|question)/.test(shape ?? "") ? "ask" : "box", done: meta[2] === "}" }, n: at + meta[0].length };
  }
  const opening = SHAPES.filter(([o]) => s.startsWith(o, at) && (o !== ">" || (id && !gap)));
  let node;
  if (opening.length) {
    const open = opening[0][0], closers = opening.filter(([o]) => o === open).map(([, c]) => c);
    const got = inside(s, at + open.length, open, closers);
    const [, close, shape] = SHAPES.find(([o, c]) => o === open && c === got.close);
    let text = unmarked(got.text.trim());
    if (text.startsWith('"') || text.endsWith('"')) { if (!(got.quoted && text === got.text.trim())) { text = text.replace(/^"|"$/g, ""); fixed = true; } }
    // Brackets or quotes inside a label need the whole of it in quotes.
    const bare = !got.quoted && /[()[\]{}"|]/.test(text);
    fixed ||= !got.ok || bare || text !== got.text.trim() || gap > 0;
    if (!id) { if (!text) return null; id = idFrom(text); fixed = true; }
    node = { id, label: text, shape, open, close, done: got.ok || !partial };
    n = got.end;
  } else {
    // A quoted name alone: `"Order placed" --> B`
    const q = !id && /^"([^"]+)"/.exec(s);
    if (q) return { node: { id: idFrom(q[1]), label: unmarked(q[1]), shape: "box", open: "[", close: "]", done: true }, n: q[0].length, fixed: true };
    if (!id) return null;
    node = { id, done: !partial || n < s.length };
  }
  if (spaced) {
    fixed = true;
    node.id = idFrom(words);
    if (node.label === undefined) Object.assign(node, { label: words, shape: "box", open: "[", close: "]", spaced: true });
  }
  // `end` closes a subgraph in Mermaid, so no box may be called that.
  if (node.id === "end") { fixed = true; node.id = "end_"; if (node.label === undefined) Object.assign(node, { label: "end", shape: "box", open: "[", close: "]" }); }
  const style = /^:::[\w-]+/.exec(s.slice(n));
  return { node, n: n + (style?.[0].length ?? 0), fixed };
}

const linkOf = (arrow, label, back) => ({ dash: arrow.includes("."), thick: arrow.includes("="), head: /[>xo]$/.test(arrow), both: !!back, unseen: arrow.startsWith("~"), label: label ? unmarked(label.replace(/^"|"$/g, "")).trim() : "" });

/** An arrow and the words on it, at the start of `s`. -> { link, n, fixed } or null */
function arrow(s) {
  let fixed = false, m = ARROW.exec(s), n, link;
  const worded = !m && WORDED.exec(s);
  if (worded) return { link: linkOf(worded[4], worded[3], worded[1]), n: worded[0].length };
  if (m) { n = m[0].length; link = linkOf(m[2], "", m[1]); }
  else {
    m = WRONG.exec(s);
    if (!m) return null;
    n = m[0].length; fixed = true; link = linkOf(m[0].includes("=") ? "==>" : "-->", "", m[0].startsWith("<"));
  }
  const said = /^\s*\|/.exec(s.slice(n));
  if (said) {
    const from = n + said[0].length;
    let shut = s.indexOf("|", from);
    if (shut < 0) { // `-->|yes B`: the bar was never closed
      const word = /^\s*("[^"]*"|\S+)(?=\s+\S)/.exec(s.slice(from));
      if (!word) return { link, n: s.length, half: true };
      link.label = linkOf("-->", word[1]).label;
      return { link, n: from + word[0].length, fixed: true };
    }
    link.label = linkOf("-->", s.slice(from, shut).trim()).label;
    n = shut + 1;
    if (s[n] === ">") { n++; fixed = true; } // `-->|yes|> B`
  }
  return { link, n, fixed };
}

export function statements(line, partial = false) {
  const out = [];
  let s = line, fixed = false, lost = false;
  const eat = (n) => { s = s.slice(n).trimStart(); };
  eat(0);
  while (s && !lost) {
    if (s[0] === ";") { eat(1); continue; }
    if (s.startsWith("%%")) break;
    const chain = { groups: [], links: [] };
    for (;;) {
      const group = [];
      for (;;) {
        const got = box(s, partial);
        if (!got) break;
        fixed ||= !!got.fixed;
        eat(got.n);
        if (got.node.done) group.push(got.node);
        if (s[0] !== "&") break;
        eat(1);
      }
      if (!group.length) { if (s || !chain.links.length) lost = true; else fixed = true; chain.links.length = Math.max(0, chain.groups.length - 1); break; }
      chain.groups.push(group);
      const got = arrow(s);
      if (!got) break;
      fixed ||= !!got.fixed;
      eat(got.n);
      chain.links.push(got.link);
    }
    // `A --> B: yes`
    const colon = s[0] === ":" && chain.links.length && /^:\s*([^;]*)/.exec(s);
    if (colon) { chain.links.at(-1).label ||= unmarked(colon[1].trim()); eat(colon[0].length); fixed = true; lost = false; }
    if (chain.groups.length) out.push(chain);
    if (s && s[0] !== ";" && !s.startsWith("%%")) lost = true;
  }
  // A sentence isn't a box with a very long name.
  const lone = out.length === 1 && !out[0].links.length && out[0].groups[0][0];
  if (lone && lone.spaced) return { statements: [], fixed: false, lost: true };
  return { statements: out, fixed, lost };
}

const words = (text) => (/[()[\]{}"|;]/.test(text) ? `"${text.replace(/"/g, "'")}"` : text);
const node = ({ id, label, open, close }) => (label === undefined ? id : `${id}${open}${words(label)}${close}`);
const link = (l) => `${l.both ? "<" : ""}${l.unseen ? "~~~" : l.dash ? (l.head ? "-.->" : "-.-") : l.thick ? (l.head ? "==>" : "===") : l.head ? "-->" : "---"}${l.label ? `|${words(l.label)}|` : ""}`;
/** The line as Mermaid would have it. */
export const written = (all) => all.map((c) => c.groups.map((g, i) => `${i ? `${link(c.links[i - 1])} ` : ""}${g.map(node).join(" & ")}`).join(" ")).join("; ");
