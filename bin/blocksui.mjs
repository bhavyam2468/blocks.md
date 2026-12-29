#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fresh } from "../src/data.mjs";
import { addresses } from "../src/read.mjs";
import { blockOf, css, library, lint, open, page, pdf, png, prose, split, svg, themes, values } from "../src/node.mjs";

const HELP = `blocksui turns Markdown with live blocks into pages, PDFs and pictures.

  blocksui report.md                     report.html, one file that works anywhere
  blocksui report.md -o report.pdf       a PDF (add --dark for a dark one)
  blocksui report.md -o both.pdf --both  both-light.pdf and both-dark.pdf
  blocksui list                          the blocks you can ask for by name
  blocksui show projectile-range v=40    one of them, as a page
  blocksui svg half-adder-nand A=1 B=1   one of them, as an SVG
  blocksui themes                        the themes there are
  blocksui lint answer.md                checks the blocks somebody wrote
  blocksui prose report.md               finds what sounds like a machine wrote it
  blocksui prompt [--small|--blocks]     what to tell a model so that it can do all this
  blocksui init                          an example to change
  blocksui mcp                           the same, as tools for an AI app

  -o, --out FILE     where to put it; its ending says what it is (html, pdf, png, svg)
  --theme NAME|FILE  vermilion, harbour, fern, broadsheet, phosphor, or your own CSS
  --dark, --light    otherwise a page follows the reader's computer, and a PDF is light
  --live             blocks may fetch live data over https
  --paper SIZE       A4 (the usual), Letter, A5
`;
const args = process.argv.slice(2), flags = {}, rest = [];
const TAKES = { "-o": "out", "--out": "out", "--theme": "theme", "--paper": "paper", "--width": "width", "--height": "height" };
for (let i = 0; i < args.length; i++) { if (TAKES[args[i]]) flags[TAKES[args[i]]] = args[++i]; else if (/^--?[a-z]/.test(args[i])) flags[args[i].replace(/^-+/, "")] = true; else rest.push(args[i]); }
const [what, ...more] = rest, look = flags.dark ? "dark" : flags.light ? "light" : undefined;
const input = (f) => { if (f === "-") return fs.readFileSync(0, "utf8"); if (!fs.existsSync(f)) throw new Error(`There is no file ${f}.`); return fs.readFileSync(f, "utf8"); };

async function make(markdown, out) {
  const options = { theme: flags.theme, look, data: Boolean(flags.live), paper: flags.paper }, ends = path.extname(out).toLowerCase();
  if (ends === ".pdf" && flags.both) { for (const l of ["light", "dark"]) { const to = out.replace(/\.pdf$/i, `-${l}.pdf`); await pdf(markdown, to, { ...options, look: l }); console.log(to); } return; }
  if (ends === ".pdf") await pdf(markdown, out, options);
  else if (ends === ".png") await png(markdown, out, { ...options, ...(flags.width && { width: +flags.width }), ...(flags.height && { height: +flags.height }) });
  else if (ends === ".html" || ends === ".htm") fs.writeFileSync(out, page(markdown, options));
  else throw new Error(`It can become .html, .pdf or .png, not "${ends || out}".`);
  console.log(out);
}
const known = (id) => library()[id] ?? (() => { throw new Error(`There is no block "${id}". See them all with: blocksui list`); })();

const DO = {
  list() { for (const text of Object.values(library())) { const { head, inputs } = open(text); console.log(`${head.id.padEnd(28)} ${head.title}${inputs.length ? `  (${inputs.map((i) => i.name).join(", ")})` : ""}`); } },
  themes() { console.log(themes().join("\n")); },
  async show() { const [id, ...set] = more; known(id); const out = flags.out ?? `${id}.html`; await make(`\`\`\`live ${id} ${set.join(" ")}\n\`\`\`\n`, out); },
  async svg() {
    const [id, ...set] = more, text = fs.existsSync(id ?? "") ? input(id) : known(id), tpl = open(text), to = values(tpl, set.join(" "));
    const data = flags.live && tpl.data.length ? await fresh(addresses(tpl, to), true) : undefined;
    if (data === null) throw new Error("Its live data couldn't be had just now.");
    const made = svg({ live: tpl, text, set: to }, { data: data ?? {}, css: css(flags.theme), dark: look === "dark", width: +(flags.width ?? 640), moves: Boolean(flags.moves), bare: Boolean(flags.bare) });
    if (flags.out) { fs.writeFileSync(flags.out, made); console.log(flags.out); } else process.stdout.write(made);
  },
  lint() {
    const all = more.flatMap((f) => { const text = input(f), own = split(text); return own.length ? own.map((t) => ({ f, ...lint(t, {}) })) : [...text.matchAll(/^(`{3,}|~{3,})([^\n]*)\n([^]*?)^\1/gm)].flatMap(([, , info, code]) => { const b = blockOf(info, code, { library: library() }); return !b ? [] : b.missing !== undefined ? [{ f, id: info.trim(), wrong: [`There is no block named "${b.missing}".`] }] : b.element ? [{ f, id: info.trim(), wrong: b.element.read(b.code, { done: true }).faults.map((x) => `Line ${x.line + 1}: ${x.say}`) }] : [{ f, id: info.trim(), wrong: b.live.faults.map((x) => x.say) }]; }); });
    for (const a of all) console.log(a.wrong.length ? `not right  ${a.id || "(no id)"}\n${a.wrong.map((w) => `    ${w}`).join("\n")}` : `fine       ${a.id}`);
    if (!all.length) console.log("There are no blocks in that.");
    process.exitCode = all.some((a) => a.wrong.length) ? 1 : 0;
  },
  prose() { for (const f of more) { const { score, found } = prose(input(f)); for (const x of found) console.log(`${f}:${x.line}  ${x.what}: "${x.text}"  ${x.say}`); console.log(`${f}: ${found.length} found, ${score} for every hundred words.${score < 0.4 ? " Reads like a person." : ""}`); } },
  prompt() { const f = flags.blocks ? "blocks.md" : flags.small ? "small.md" : "full.md"; process.stdout.write(fs.readFileSync(path.join(import.meta.dirname, "..", "prompts", f), "utf8")); },
  init() { const to = "blocksui-example.md"; if (fs.existsSync(to)) throw new Error(`${to} is here already.`); fs.copyFileSync(path.join(import.meta.dirname, "..", "examples", "report.md"), to); console.log(`${to}\nChange it, then: npx --allow-git=all github:bhavyam2468/blocksui ${to}`); },
  async mcp() { await (await import("../src/mcp.mjs")).serve(); },
};
try {
  if (!what || flags.help || flags.h) console.log(HELP);
  else if (Object.hasOwn(DO, what)) await DO[what]();
  else { const markdown = input(what); await make(markdown, flags.out ?? `${what === "-" ? "page" : what.replace(/\.\w+$/, "")}.html`); }
} catch (e) { console.error(e.message); process.exitCode = 1; }
