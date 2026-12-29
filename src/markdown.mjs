// Markdown as people and models write it, to HTML. What's in it is never trusted: HTML in the text is shown as text,
// and a link only goes to the web or to a place in the page. Fences that stand for a block come out as such.
//
//   pieces(text, { library, live }) -> [{ key, html } | { key, block, open }]      live: more is still coming
//   titleOf(text)

import { label } from "../elements/kit/label.mjs";
import { blockOf } from "./block.mjs";

const safe = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const FENCE = /^ {0,3}(`{3,}|~{3,})\s*(.*?)\s*$/, HEAD = /^ {0,3}(#{1,6})\s+(.*?)\s*#*$/, RULE = /^ {0,3}([-*_])(\s*\1){2,}\s*$/, ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/, QUOTE = /^ {0,3}>\s?/, TABLE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/;
const slug = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-");

/** A formula, in the letters the page has. Set by KaTeX instead where the page brought it along. */
function maths(source, big) {
  if (globalThis.katex) { try { return globalThis.katex.renderToString(source, { displayMode: big, throwOnError: false }); } catch { /* then as it is below */ } }
  const inside = label(`$${source.trim()}$`).map((r) => { const t = safe(r.t), s = r.slant ? `<i>${t}</i>` : t; return r.up > 0 ? `<sup>${s}</sup>` : r.up < 0 ? `<sub>${s}</sub>` : s; }).join("");
  return `<span class="math${big ? " big" : ""}">${inside}</span>`;
}
export function inline(text) {
  const kept = [], keep = (html) => `\u0000${kept.push(html) - 1}\u0000`;
  let s = text.replace(/\u0000/g, "").replace(/(`+)([^]*?[^`])\1(?!`)/g, (_, t, c) => keep(`<code>${safe(c.trim())}</code>`)).replace(/\\([\\`*_{}[\]()#+.!$|~-])/g, (_, c) => keep(safe(c)));
  s = s.replace(/\$\$([^$]+)\$\$/g, (_, m) => keep(maths(m, true))).replace(/\$(?!\s)((?:[^$\\]|\\.)*?[^\s\\])\$(?!\d)/g, (_, m) => keep(maths(m)));
  s = safe(s);
  s = s.replace(/!\[([^\]]*)\]\((https:\/\/[^\s)]+|data:image\/(?:png|jpeg|webp|gif);base64,[^\s)]+)\)/g, (_, alt, src) => keep(`<img alt="${alt}" src="${src}">`));
  s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:|#)[^\s)]+)\)/g, (_, t, to) => `${keep(`<a href="${to}"${to[0] === "#" ? "" : ' target="_blank" rel="noopener"'}>`)}${t}${keep("</a>")}`);
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (_, a, to) => `${a}${keep(`<a href="${to}" target="_blank" rel="noopener">${to.replace(/^https?:\/\//, "")}</a>`)}`);
  s = s.replace(/\*\*(?=\S)([^]*?\S)\*\*/g, "<strong>$1</strong>").replace(/(?<![\w*])\*(?=\S)([^*]*?\S)\*(?!\*)/g, "<em>$1</em>").replace(/(?<!\w)_(?=\S)([^_]*?\S)_(?!\w)/g, "<em>$1</em>").replace(/~~(?=\S)([^]*?\S)~~/g, "<del>$1</del>").replace(/==(?=\S)([^]*?\S)==/g, "<mark>$1</mark>");
  const back = (t) => t.replace(/\u0000(\d+)\u0000/g, (_, n) => back(kept[n]));
  return back(s);
}

const cells = (l) => l.trim().replace(/^\||(?<!\\)\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());
function table(lines) {
  const side = cells(lines[1]).map((c) => (/^:-+:$/.test(c) ? "center" : /-:$/.test(c) ? "right" : "")), body = lines.slice(2).map(cells);
  const own = side.map((s, i) => s || (body.length && body.every((r) => /^[-−+$€£₹]?[\d.,]+\s*[%a-zA-Z°]{0,3}$/.test(r[i] ?? "")) ? "right" : ""));
  const row = (r, tag) => `<tr>${own.map((s, i) => `<${tag}${s ? ` class="${s}"` : ""}>${inline(r[i] ?? "")}</${tag}>`).join("")}</tr>`;
  return `<div class="table"><table><thead>${row(cells(lines[0]), "th")}</thead><tbody>${body.map((r) => row(r, "td")).join("")}</tbody></table></div>`;
}
function list(lines) {
  const first = ITEM.exec(lines[0]), base = first[1].length, ordered = /\d/.test(first[2]), items = [];
  for (const l of lines) { const m = ITEM.exec(l); if (m && m[1].length <= base + 1) items.push([m[3]]); else items.at(-1)?.push(l.slice(Math.min(l.search(/\S|$/), base + 2))); }
  const start = parseInt(first[2], 10);
  return `<${ordered ? `ol${start > 1 ? ` start="${start}"` : ""}` : "ul"}>${items.map((it) => { const box = /^\[([ xX])\]\s+(.*)$/.exec(it[0]), own = box ? box[2] : it[0], at = it.findIndex((l, i) => i && ITEM.test(l)), words = [own, ...it.slice(1, at < 0 ? undefined : at)].join(" ").trim(); return `<li${box ? ` class="task${box[1] === " " ? "" : " done"}"` : ""}>${inline(words)}${at < 0 ? "" : list(it.slice(at).filter((l) => l.trim()))}</li>`; }).join("")}</${ordered ? "ol" : "ul"}>`;
}

export function pieces(text, { library, live = false } = {}) {
  const lines = text.replace(/\r/g, "").replace(/^---\n(?:[\w-]+:.*\n)+---\n/, "").split("\n"), out = [];
  const html = (h, key = h) => out.push({ key, html: h });
  for (let i = 0; i < lines.length;) {
    const l = lines[i], fence = FENCE.exec(l);
    if (!l.trim()) { i++; continue; }
    if (fence) {
      const end = new RegExp(`^ {0,3}${fence[1][0]}{${fence[1].length},}\\s*$`);
      let j = i + 1;
      while (j < lines.length && !end.test(lines[j])) j++;
      const open = live && j >= lines.length, code = lines.slice(i + 1, j).join("\n"), block = blockOf(fence[2], code, { library });
      i = j + 1;
      if (block) out.push({ key: `${fence[2]}\n${code}`, id: `${fence[2]}#${out.length}`, block, open }); else html(`<pre><code>${safe(code)}</code></pre>`);
      continue;
    }
    const head = HEAD.exec(l);
    if (head) { html(`<h${head[1].length} id="${slug(head[2])}">${inline(head[2])}</h${head[1].length}>`); i++; continue; }
    if (RULE.test(l)) { html("<hr>", `hr${i}`); i++; continue; }
    if (/^\s*\$\$/.test(l)) { let j = i, m = l.trim().slice(2); while (!/\$\$\s*$/.test(m) && ++j < lines.length) m += `\n${lines[j]}`; html(`<p>${maths(m.replace(/\$\$\s*$/, ""), true)}</p>`); i = j + 1; continue; }
    let j = i;
    if (QUOTE.test(l)) { while (j < lines.length && QUOTE.test(lines[j])) j++; html(`<blockquote>${pieces(lines.slice(i, j).map((x) => x.replace(QUOTE, "")).join("\n")).map((p) => p.html ?? "").join("")}</blockquote>`); i = j; continue; }
    if (l.includes("|") && TABLE.test(lines[i + 1] ?? "")) { j = i + 2; while (j < lines.length && lines[j].includes("|")) j++; html(table(lines.slice(i, j))); i = j; continue; }
    if (ITEM.test(l)) { while (j < lines.length && (lines[j].trim() ? ITEM.test(lines[j]) || /^\s{2,}/.test(lines[j]) || (j > i && lines[j - 1].trim() && !HEAD.test(lines[j]) && !FENCE.test(lines[j])) : ITEM.test(lines[j + 1] ?? "") || /^\s{2,}\S/.test(lines[j + 1] ?? ""))) j++; html(list(lines.slice(i, j).filter((x) => x.trim()))); i = j; continue; }
    while (j < lines.length && lines[j].trim() && !FENCE.test(lines[j]) && !(j > i && (HEAD.test(lines[j]) || QUOTE.test(lines[j]) || ITEM.test(lines[j]) || RULE.test(lines[j])))) j++;
    html(`<p>${inline(lines.slice(i, j).join("\n")).replace(/ {2,}\n|\\\n/g, "<br>")}</p>`);
    i = j;
  }
  return out;
}
export const titleOf = (text) => /^\s*#\s+(.+)$/m.exec(text.replace(/^(```|~~~)[^]*?^\1/gm, ""))?.[1].replace(/[*_`]/g, "") ?? "Report";
