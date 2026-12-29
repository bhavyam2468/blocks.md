// Every moving picture in the README, drawn by blocks.md itself. No screen recording, no GIF: plain SVG, light and dark.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { drawing } from "../elements/kit/draw.mjs";
import { css, elements, library, open, svg, film } from "../src/node.mjs";
import { at } from "../src/read.mjs";
import { colours, solid } from "../src/theme.mjs";

const root = path.join(import.meta.dirname, ".."), out = (f, t) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), t); }, all = library();
// A picture in a README can't load a font, so it brings along the few letters it needs.
const small = path.join(root, "node_modules/.cache/letters.woff2");
if (!fs.existsSync(small)) { fs.mkdirSync(path.dirname(small), { recursive: true }); spawnSync("pyftsubset", [path.join(root, "fonts/google-sans-latin-wght-normal.woff2"), "--unicodes=U+20-7E,U+B0,U+B2,U+D7,U+2212,U+2026", "--flavor=woff2", `--output-file=${small}`], { stdio: "inherit" }); }
const letters = fs.existsSync(small) ? `<style>@font-face{font-family:"Google Sans";font-weight:400 700;src:url(data:font/woff2;base64,${fs.readFileSync(small).toString("base64")})}</style>` : "";
const dressed = (text) => text.replace("</title>", `</title>${letters}`);
const both = (name, make) => { for (const dark of [false, true]) out(`media/${name}-${dark ? "dark" : "light"}.svg`, dressed(make(dark)).replaceAll("#0f0f11", "#0d1117")); }; // the dark of GitHub's own pages
/** Tiles all of one size, whatever is in them. */
const TILE = { w: 420, h: 270 };
const tiled = (made, dark) => { const [, w, h] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(made).map(Number), c = colours("", { dark }), k = Math.min(1, (TILE.w - 40) / w, (TILE.h - 40) / h); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TILE.w} ${TILE.h}" width="${TILE.w}" height="${TILE.h}" role="img"><title>${/<title>([^<]*)/.exec(made)[1]}</title><rect width="${TILE.w}" height="${TILE.h}" rx="14" fill="${c.paper}"/>${made.replace(/<title>.*?<\/title>/, "").replace("<svg ", `<svg x="${((TILE.w - w * k) / 2).toFixed(1)}" y="${((TILE.h - h * k) / 2).toFixed(1)}" `).replace(/ width="[\d.]+" height="[\d.]+" role="img"/, ` width="${(w * k).toFixed(1)}" height="${(h * k).toFixed(1)}"`)}</svg>\n`; };
const block = (name, code) => ({ element: elements.get(name), code });
const esc = (t) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

// ---- The first picture: what's written, and what it is, changing together ---------------------------
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
both("hero", (dark) => {
  const c = colours("", { dark }), W = 960, H = 400, n = 30, seconds = 10, angles = Array.from({ length: n }, (_, i) => Math.round(47.5 - 27.5 * Math.cos((2 * Math.PI * i) / n)));
  const tpl = open(all["projectile-range"]), shown = (angle) => {
    const now = at(tpl, { v: 25, angle }), { env } = now, g = 9.8, a = (angle * Math.PI) / 180, X = (x) => 470 + x * 6.3, Y = (y) => 320 - y * 9.2;
    const xs = env.get("xs"), ys = env.get("ys"), reach = env.get("reach"), high = env.get("high");
    void g; void a;
    return `<path d="M${xs.map((x, i) => `${X(x).toFixed(1)} ${Y(ys[i]).toFixed(1)}`).join("L")}" fill="none" stroke="${c.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="${X(reach).toFixed(1)}" cy="${Y(0)}" r="5" fill="${c.accent}"/><text x="${X(reach).toFixed(1)}" y="348" text-anchor="middle" font-size="14" fill="${c.ink}">${reach.toFixed(1)} m</text>
<path d="M${X(reach / 2).toFixed(1)} ${Y(high).toFixed(1)}V${Y(0)}" stroke="${c.line}" stroke-dasharray="3 6" stroke-width="1.5"/><text x="${X(reach / 2).toFixed(1)}" y="${(Y(high) - 13).toFixed(1)}" text-anchor="middle" font-size="14" fill="${c.ink}">${high.toFixed(1)} m</text>
<rect x="116" y="${196 - 3}" width="${((angle - 10) * 2.6).toFixed(1)}" height="4" rx="2" fill="${c.accent}" transform="translate(0 132)"/>
<text x="137" y="217" font-family="${MONO}" font-size="17" fill="${c.accent}" font-weight="600">${angle}</text>`;
  };
  const line = (y, t, fill = c.ink) => `<text x="64" y="${y}" font-family="${MONO}" font-size="17" fill="${fill}" xml:space="preserve">${esc(t)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${c.font}"><title>On the left three lines of text ask for a projectile; on the right its path moves as the angle in the text changes.</title>
<style>.f{visibility:hidden;animation:f ${seconds}s step-end infinite}@keyframes f{0%{visibility:visible}${(100 / n).toFixed(4)}%{visibility:hidden}}@media(prefers-reduced-motion:reduce){.f{animation:none}.f:nth-of-type(9){visibility:visible}}</style>
<rect width="${W}" height="${H}" rx="18" fill="${c.paper}"/><rect x="36" y="92" width="370" height="184" rx="12" fill="${c.wash}"/>
${line(130, "```live projectile-range", c.soft)}${line(174, "v=25")}${line(217, "angle=")}${line(254, "```", c.soft)}
<rect x="116" y="325" width="208" height="4" rx="2" fill="${c.line}"/><text x="64" y="333" font-size="15" fill="${c.soft}">Angle</text>
<path d="M455 320H925" stroke="${c.faint}" stroke-width="1.5" stroke-linecap="round"/>
${angles.map((g, i) => `<g class="f" style="animation-delay:${((i * seconds) / n).toFixed(3)}s">${shown(g)}</g>`).join("\n")}
</svg>\n`;
});

// ---- One of each element -----------------------------------------------------------------------------
const SHOW = {
  chart: `import matplotlib.pyplot as plt\nplt.bar(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], [12, 19, 9, 24, 31, 17])\nplt.ylabel("Orders")`,
  graph: "y = e^(-x/4) * sin(2x)\ny = e^(-x/4) {x > 0}",
  flow: "flowchart TD\nA[Tests pass?] -->|yes| B[Ship it]\nA -->|no| C[Read the first error]\nC --> A",
  figure: "\\draw[thick] (0,0) circle (1.6);\n\\coordinate (P) at (40:1.6);\n\\draw[->, very thick] (0,0) -- (P) node[above right] {$r$};\n\\draw[dashed] (P) -- ({1.6*cos(40)},0) node[midway, right] {$r\\sin\\theta$};\n\\draw (0,0) -- (1.6,0);\n\\draw (0.5,0) arc (0:40:0.5);\n\\node at (0.78,0.27) {$\\theta$};",
  logic: "input A, B, C;\noutput Out;\nxor g1(p, A, B);\nand g2(q, B, C);\nor g3(Out, p, q);",
  molecule: "Caffeine",
};
for (const [name, code] of Object.entries(SHOW)) both(`element-${name}`, (dark) => tiled(svg({ ...block(name, code) }, { width: 370, padding: 0, bare: true, dark, moves: "loop" }), dark));
both("element-table", (dark) => tiled(svg(block("table", "| **7** | 2 | 9 | ~~4~~ | ~~1~~ |\n| _here_ | | | _done_ | |"), { width: 370, padding: 0, bare: true, dark, moves: "loop" }), dark));
both("element-dial", (dark) => tiled(svg(block("dial", "value: 73\nof: 100\nlabel: of a goal\nunit: %"), { width: 370, padding: 0, bare: true, dark, moves: "loop" }), dark));
both("element-glyph", (dark) => tiled(svg(block("glyph", "sun\npart\nrain\nstorm"), { width: 370, padding: 0, bare: true, dark, moves: "loop" }), dark));

// ---- Blocks at work ----------------------------------------------------------------------------------
both("search", (dark) => film(all["binary-search-steps"], [0, 1, 2, 3].map((i) => ({ xs: [3, 8, 12, 17, 21, 26, 30, 38, 44, 51], target: 51, i })), { width: 480, padding: 28, dark, seconds: 7 }));
both("weather", (dark) => svg(all["city-weather-card"], { width: 480, padding: 28, dark, moves: "loop" }));
both("birthdays", (dark) => film(all["birthday-problem"], Array.from({ length: 20 }, (_, i) => ({ n: 3 + i * 3 })), { width: 640, padding: 28, dark, seconds: 9 }));

// ---- The same chart in every theme -------------------------------------------------------------------
{
  const names = fs.readdirSync(path.join(root, "theme/themes")).map((f) => path.basename(f, ".css")), chart = elements.get("chart"), { model } = chart.read(`import matplotlib.pyplot as plt\nplt.plot([1,2,3,4,5,6], [2,3,2.6,4.4,5.2,7], label="This year")\nplt.plot([1,2,3,4,5,6], [1.6,2,2.4,2.7,3.1,3.6], label="Last year")`, { done: true });
  const W = 300, H = 236, tile = (name, dark, x, y) => { const c = colours(css(name), { dark }), o = chart.shapes(model, { width: W - 40, done: true, tall: 150 }); return solid(`<g transform="translate(${x} ${y})" font-family="${esc(c.font)}"><rect width="${W}" height="${H}" rx="${c.radius}" fill="${c.paper}" stroke="${c.line}"/><text x="20" y="32" font-size="14" font-weight="600" fill="${c.ink}">${name}</text><g transform="translate(20 50)">${drawing(o.shapes)}</g></g>`, c); };
  const order = ["vermilion", "harbour", "fern", "broadsheet", "phosphor"].filter((n) => names.includes(n));
  out("media/themes.svg", dressed(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${order.length * (W + 14) - 12} ${H * 2 + 16}" role="img" xml:space="preserve"><title>One chart in five themes, light above and dark below.</title>${order.map((n, i) => tile(n, false, 1 + i * (W + 14), 1) + tile(n, true, 1 + i * (W + 14), H + 15)).join("")}</svg>\n`));
}

// ---- A circuit that works in a README: every state is a page, and every input a link to the next -----
const picture = (name, alt, to = "", width = "") => `<picture><source media="(prefers-color-scheme: dark)" srcset="${to}${name}-dark.svg"><img alt="${alt}"${width && ` width="${width}"`} src="${to}${name}-light.svg"></picture>`;
const adder = open(all["half-adder-nand"]);
for (const A of [0, 1]) for (const B of [0, 1]) {
  const { wires } = at(adder, { A, B });
  both(`play/half-adder-${A}${B}`, (dark) => { const now = at(adder, { A, B }), p = now.parts[0], c = elements.get("logic"), o = c.shapes(p.model, { width: 700, done: true, state: {} }), k = colours("", { dark }), H = o.height + 48; return solid(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 ${H}" width="760" height="${H}" font-family="${k.font}" role="img" xml:space="preserve"><title>A is ${A} and B is ${B}: the sum is ${wires.Sum}, the carry ${wires.Carry}.</title><rect width="760" height="${H}" rx="14" fill="${k.paper}"/><g transform="translate(${((760 - o.wide) / 2).toFixed(1)} 24)">${drawing(o.shapes)}</g></svg>\n`, k); });
  const row = (a, b) => { const on = a === A && b === B, w = at(adder, { A: a, B: b }).wires, t = (v) => (on ? `**${v}**` : v); return `| ${on ? "you're here" : `[go](${a}${b}.md)`} | ${t(a)} | ${t(b)} | ${t(w.Sum)} | ${t(w.Carry)} |`; };
  out(`play/half-adder/${A}${B}.md`, `# ${A} + ${B} = ${wires.Carry}${wires.Sum}\n\n${picture(`half-adder-${A}${B}`, `A half adder with A=${A} and B=${B}`, "../../media/play/")}\n\n**[Turn A ${A ? "off" : "on"}](${1 - A}${B}.md)** or **[turn B ${B ? "off" : "on"}](${A}${1 - B}.md)**\n\n| | A | B | Sum | Carry |\n|---|:-:|:-:|:-:|:-:|\n${[row(0, 0), row(0, 1), row(1, 0), row(1, 1)].join("\n")}\n\nThere is no JavaScript on this page, only four pictures and the links between them. In your own page the circuit answers at once. [Back to the README](../../README.md#press-something)\n`);
}
console.log(`media/ has ${fs.readdirSync(path.join(root, "media"), { recursive: true }).length} files.`);
