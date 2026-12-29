// Puts everything into dist/: one script for any page, and the library as one file. The Python package and the skill
// carry the same files, so nobody who uses those needs Node.
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, ".."), at = (...p) => path.join(root, ...p);
fs.mkdirSync(at("dist"), { recursive: true });
const how = { entryPoints: [at("src/browser.mjs")], bundle: true, minify: true, loader: { ".css": "text" }, target: "chrome123", legalComments: "none", banner: { js: "/* blocks.md, MIT. https://github.com/bhavyam2468/blocks.md */" } };
await build({ ...how, format: "iife", globalName: "blocksmd", outfile: at("dist/blocks-md.js") });
await build({ ...how, format: "esm", outfile: at("dist/blocks-md.esm.js") });
const library = {};
for (const f of fs.readdirSync(at("library"), { recursive: true }).filter((n) => n.endsWith(".md") && !n.endsWith("README.md")).sort()) library[path.basename(f, ".md")] = fs.readFileSync(at("library", f), "utf8");
fs.writeFileSync(at("dist/library.json"), JSON.stringify(library));
// What models are told, with the elements and the blocks there are now.
const { elements } = await import("../elements/index.mjs"), { open } = await import("../src/read.mjs"), { settable } = await import("../src/find.mjs");
const cards = [...elements.values()].filter((k) => k.card).map((k) => `**${k.name}**, in ${k.lang}: ${k.about}\n${k.card.replace(/^You (?:write|name)[^]*?(?=\n- )/, "").trim()}`).join("\n\n");
const all = Object.values(library).map((t) => open(t)), subjects = [...new Set(all.map((t) => t.head.subject))].sort();
const fill = (f, more) => fs.writeFileSync(at("prompts", f), Object.entries({ cards, ...more }).reduce((t, [k, v]) => t.replace(`<!-- ${k} -->`, () => v), fs.readFileSync(at("prompts", f.replace(".md", ".src.md")), "utf8")));
fill("full.md", { library: all.map((t) => `- \`${t.head.id}\`: ${t.head.title}. ${settable(t).join("; ")}`).join("\n") });
fill("blocks.md", { library: subjects.map((s) => `- ${s}: ${all.filter((t) => t.head.subject === s).map((t) => `${t.head.title} (${t.head.id})`).join("; ")}`).join("\n"), one: library["half-adder-nand"].trim() });
fs.writeFileSync(at("README.md"), fs.readFileSync(at("README.src.md"), "utf8").replace("{{ blocks }}", String(all.length)));
fs.copyFileSync(at("prompts/full.md"), at("skill/blocks-md/references/format.md"));
fs.copyFileSync(at("prompts/blocks.md"), at("skill/blocks-md/references/new-blocks.md"));
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(at("fonts", f)).toString("base64")}) format("woff2")`;
fs.writeFileSync(at("dist/fonts.css"), `@font-face{font-family:"Google Sans";font-weight:400 700;src:${font("google-sans-latin-wght-normal.woff2")}}\n@font-face{font-family:"Google Sans";font-weight:400 700;font-style:italic;src:${font("google-sans-latin-wght-italic.woff2")}}\n@font-face{font-family:"IBM Plex Mono";src:${font("ibm-plex-mono-latin-400-normal.woff2")}}\n`);
const to = at("python/blocksmd/assets");
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(path.join(to, "themes"), { recursive: true });
for (const f of ["blocks-md.js", "library.json", "fonts.css"]) fs.copyFileSync(at("dist", f), path.join(to, f));
fs.copyFileSync(at("theme/globals.css"), path.join(to, "globals.css"));
for (const f of fs.readdirSync(at("theme/themes"))) fs.copyFileSync(at("theme/themes", f), path.join(to, "themes", f));
fs.mkdirSync(path.join(to, "prompts"));
for (const f of ["full.md", "small.md", "blocks.md"]) fs.copyFileSync(at("prompts", f), path.join(to, "prompts", f));
fs.copyFileSync(at("src/page.html"), path.join(to, "page.html"));
console.log(`dist/blocks-md.js is ${(fs.statSync(at("dist/blocks-md.js")).size / 1024).toFixed(0)} KB, ${Object.keys(library).length} blocks in the library.`);
const { spawnSync } = await import("node:child_process");
const zip = spawnSync("sh", [at("scripts/pyz.sh")], { stdio: "inherit" });
if (zip.status) console.log("Without Python here, dist/blocks-md.pyz stays as it was.");
