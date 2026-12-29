// blocks.md from Node: the same as the command, for your own scripts.
//
//   page(markdown, { theme, look, library, data, still, paper }) -> one HTML file with everything in it
//     look     "light", "dark" or "auto"
//     theme    a name in theme/themes, or a CSS file with the five values
//   await pdf(markdown, to, options)      needs Chrome, Edge, Brave or Chromium on the computer
//   svg, film, lint, prose, split         as in their own files
//   library() -> { id: text }

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { wanted } from "./block.mjs";
import { titleOf } from "./markdown.mjs";

export { elements, register } from "../elements/index.mjs";
export { blockOf } from "./block.mjs";
export { lint, split } from "./lint.mjs";
export { pieces } from "./markdown.mjs";
export { prose } from "./prose.mjs";
export { open, values } from "./read.mjs";
export { film, svg } from "./svg.mjs";

const at = (...p) => path.join(import.meta.dirname, "..", ...p), read = (...p) => fs.readFileSync(at(...p), "utf8");
export const themes = () => fs.readdirSync(at("theme/themes")).map((f) => path.basename(f, ".css"));
/** globals.css with the theme's five values behind it. */
export function css(theme) {
  if (!theme) return read("theme/globals.css");
  const file = /[./\\]/.test(theme) ? theme : at("theme/themes", `${theme}.css`);
  if (!fs.existsSync(file)) throw new Error(`There is no theme "${theme}". There are: ${themes().join(", ")}. A CSS file of your own works too.`);
  return `${read("theme/globals.css")}\n${fs.readFileSync(file, "utf8")}`;
}
export const library = () => JSON.parse(read("dist/library.json"));

const PAPERS = ["A4", "Letter", "A5"];
const sheetOf = (p) => PAPERS.find((x) => x.toLowerCase() === String(p).toLowerCase()) ?? (() => { throw new Error(`Paper is ${PAPERS.join(", ")}.`); })();
const inScript = (t) => t.replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");
export function page(markdown, { theme, look = "auto", library: own = library(), data = false, still = false, paper = "A4", print = false } = {}) {
  const used = Object.fromEntries(wanted(markdown).filter((id) => own[id]).map((id) => [id, own[id]]));
  const fill = { theme: look, title: titleOf(markdown).replace(/[&<>]/g, ""), fonts: read("dist/fonts.css"), sheet: print ? ` data-paper="${sheetOf(paper)}"` : "", globals: css(theme), paper: sheetOf(paper), script: inScript(read("dist/blocks-md.js")), source: JSON.stringify({ markdown, library: used, data, still, theme: look }).replace(/</g, "\\u003c") };
  return read("src/page.html").replace(/\{\{(\w+)\}\}/g, (all, k) => fill[k] ?? all);
}

const PLACES = {
  linux: ["google-chrome-stable", "google-chrome", "chromium", "chromium-browser", "microsoft-edge", "brave-browser", "brave"],
  darwin: ["Google Chrome", "Chromium", "Microsoft Edge", "Brave Browser"].map((n) => `/Applications/${n}.app/Contents/MacOS/${n}`),
  win32: ["ProgramFiles", "ProgramFiles(x86)", "LocalAppData"].flatMap((v) => ["Google\\Chrome\\Application\\chrome.exe", "Microsoft\\Edge\\Application\\msedge.exe", "BraveSoftware\\Brave-Browser\\Application\\brave.exe"].map((p) => path.join(process.env[v] ?? "", p))),
};
export function browser() {
  if (process.env.BLOCKSMD_BROWSER) return process.env.BLOCKSMD_BROWSER;
  for (const p of PLACES[process.platform] ?? PLACES.linux) {
    if (path.isAbsolute(p)) { if (fs.existsSync(p)) return p; continue; }
    for (const dir of (process.env.PATH ?? "").split(path.delimiter)) if (fs.existsSync(path.join(dir, p))) return path.join(dir, p);
  }
  throw new Error("A PDF is printed by a browser, and none was found. Install Chrome, Edge or Chromium, or say where it is in BLOCKSMD_BROWSER. An HTML file needs none: blocks-md report.md -o report.html");
}
/** Has the browser open `html` out of sight. `args(url)`: what it's to do there. */
async function headless(html, args) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blocks-md-")), file = path.join(dir, "page.html");
  fs.writeFileSync(file, html);
  try {
    await new Promise((done, fail) => {
      const it = spawn(browser(), ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", `--user-data-dir=${path.join(dir, "profile")}`, "--virtual-time-budget=12000", ...args, pathToFileURL(file).href], { stdio: ["ignore", "ignore", "pipe"] });
      let said = "";
      const late = setTimeout(() => { it.kill(); fail(new Error("The browser took longer than a minute.")); }, 60_000);
      it.stderr.on("data", (d) => { said += d; });
      it.on("error", fail);
      it.on("close", (code) => { clearTimeout(late); if (code) fail(new Error(`The browser stopped: ${said.trim().split("\n").at(-1)}`)); else done(); });
    });
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
}
export async function pdf(markdown, to, options = {}) {
  await headless(page(markdown, { ...options, look: options.look === "dark" ? "dark" : "light", still: true, print: true }), ["--no-pdf-header-footer", `--print-to-pdf=${path.resolve(to)}`]);
}
export async function png(markdown, to, { width = 800, height = 1000, scale = 2, ...options } = {}) {
  await headless(page(markdown, { ...options, still: true }), [`--window-size=${width},${height}`, `--force-device-scale-factor=${scale}`, `--screenshot=${path.resolve(to)}`]);
}
