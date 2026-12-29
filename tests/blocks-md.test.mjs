// The promises in PROTOCOL.md, and that Node, Python and the page say the same.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { may } from "../src/data.mjs";
import { find, offered } from "../src/find.mjs";
import { blockOf, browser, css, elements, film, library, lint, open, page, pdf, pieces, prose, register, split, svg, themes } from "../src/node.mjs";
import { addresses, at } from "../src/read.mjs";
import { colours, mix } from "../src/theme.mjs";

const root = path.join(import.meta.dirname, ".."), all = library(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "blocks-md-test-"));
const has = (() => { try { return browser(); } catch { return null; } })();
const example = fs.readFileSync(path.join(root, "examples/report.md"), "utf8");
const fences = (t) => pieces(t, { library: all }).filter((p) => p.block);

describe("a fence", () => {
  it("is a picture when it says so, and code when it doesn't", () => {
    assert.equal(blockOf("python chart aside: Sales: 2026", "").caption, "Sales: 2026");
    assert.equal(blockOf("python chart aside: Sales", "").aside, true);
    assert.equal(blockOf("mermaid", "").element.name, "flow");
    for (const plain of ["python", "text", "js", "", "verilog", "table"]) assert.equal(blockOf(plain, ""), null, plain);
  });
  it("asks for a live block by name, or brings its own", () => {
    assert.deepEqual(blockOf("live projectile-range v=30: Up", "angle=60 °\nnope=2", { library: all }).set, { v: 30, angle: 60 });
    assert.equal(blockOf("live nothing-like-it", "", { library: all }).missing, "nothing-like-it");
    assert.equal(blockOf("live: Mine", "## inputs\na = switch(1)\n## note\n{{a}}").live.inputs.length, 1);
  });
});

describe("Markdown", () => {
  it("never lets in what a model or a person shouldn't be able to put there", () => {
    for (const bad of ["<script>alert(1)</script>", "<img src=x onerror=alert(1)>", "[a](javascript:alert(1))", "![a](https://x.y/\" onload=\"alert(1))", "**<b onclick=x>**", "| <i> | b |\n|---|---|\n| <u onmouseover=x> | c |", "`</code><script>`", "# <script>", "[x](data:text/html,hi)", "$<img src=x>$"]) {
      const html = pieces(bad).map((p) => p.html).join("");
      assert.doesNotMatch(html, /<(script|img src=x|b onclick|u onmouse)|href="(javascript|data)|src="[^"]*" onload/i, bad);
    }
  });
  it("reads what people write", () => {
    const html = pieces("# A *b*\n\n1. one\n   - two\n2. three\n\n- [x] done\n\n> q\n\na | b\n--|--:\n1 | 2\n\n~~x~~ ==y== `z` https://a.b/c.\n\n---").map((p) => p.html).join("\n");
    for (const want of [/<h1 id="a-b">A <em>b<\/em>/, /<ol><li>one<ul><li>two/, /class="task done"/, /<blockquote><p>q/, /<td class="right">2/, /<del>x<\/del> <mark>y<\/mark> <code>z<\/code> <a href="https:\/\/a.b\/c"/, /<hr>/]) assert.match(html, want);
  });
  it("can be cut off anywhere while it's being written", () => { for (let i = 0; i <= example.length; i += 23) for (const p of pieces(example.slice(0, i), { library: all, live: true })) if (p.block?.element) p.block.element.read(p.block.code, { done: !p.open }); });
});

describe("pictures", () => {
  it("come out of every element without a browser, in light and dark", () => {
    for (const b of fences(example)) for (const dark of [false, true]) { const text = svg(b.block, { dark, css: css("fern") }); assert.doesNotMatch(text, /var\(|NaN|undefined|color-mix/); assert.match(text, /<title>.+<\/title>/); }
    assert.match(svg({ element: elements.get("molecule"), code: "Aspirin" }), /Aspirin/);
    assert.throws(() => svg({ element: elements.get("molecule"), code: "Unobtainium" }), /no structure/);
    assert.equal(film(all["half-adder-nand"], [{ A: 0 }, { A: 1 }]).match(/class="f"/g).length, 2);
  });
  it("mix colours the way browsers do", () => { assert.equal(mix("#ffffff", "#ffffff", 0.3), "#ffffff"); assert.equal(mix("#000000", "#ffffff", 0.5), "#636363"); assert.equal(themes().length, 5); assert.equal(colours(css("harbour"), { dark: true }).paper, "#0b151c"); });
  it("can be of something new", () => {
    register({ name: "dots", about: "dots", lang: "text", read: (code) => ({ code, model: { n: +code }, faults: [], empty: !+code }), shapes: ({ n }) => ({ height: 20, shapes: Array.from({ length: n }, (_, i) => ({ type: "dot", id: `d${i}`, x: 10 + i * 20, y: 10, r: 5, fill: "hot" })) }) });
    assert.equal(svg({ ...blockOf("text dots", "4") }).match(/<circle/g).length, 4);
    assert.equal(at(open("## inputs\nn = slider(1, 5, value=3)\n## dots\n{{n}}"), {}).parts[0].model.n, 3);
    assert.throws(() => register({ name: "x" }), /needs about/);
    elements.delete("dots");
  });
});

describe("live data", () => {
  it("is only asked for where the page allows it", () => {
    const url = "https://api.open-meteo.com/v1?x=1";
    assert.equal(may(url, false), false); assert.equal(may(url, true), true); assert.equal(may(url, ["api.open-meteo.com"]), true); assert.equal(may(url, ["other.com"]), false);
    for (const bad of ["http://api.open-meteo.com", "https://localhost/x", "https://127.0.0.1/", "https://192.168.1.1/", "https://me:pw@a.com/", "file:///etc/passwd", "nonsense"]) assert.equal(may(bad, true), false, bad);
  });
  it("has its address made from the inputs, and nothing else can get in", () => {
    const tpl = open(all["city-weather-card"]);
    assert.match(addresses(tpl, { city: "Tokyo" }).now, /latitude=35\.69&longitude=139\.69/);
    assert.match(addresses(open("## inputs\nq = words(\"a&b=c\")\n## data\nd: https://x.y/?q={{ q }}\n## sample\nd: {}\n## note\nx"), {}).d, /q=a%26b%3Dc$/);
  });
  it("stands in for the sample", () => assert.equal(at(open(all["city-weather-card"]), {}, { data: { now: { current: { temperature_2m: 3, relative_humidity_2m: 1, wind_speed_10m: 1, weather_code: 71, is_day: 0 }, daily: { time: ["2027-01-01"], weather_code: [71], temperature_2m_max: [4], temperature_2m_min: [1] } } } }).env.get("temp"), 3));
});

describe("for models", () => {
  it("finds what fits a question, and says nothing otherwise", () => { assert.equal(find("how do I add two bits with universal gates", all)[0], "half-adder-nand"); assert.equal(offered("write me a poem", all), ""); assert.match(offered("half adder using NAND", all), /```live half-adder-nand\nA=1\nB=0\n```/); });
  it("sends back a block that isn't true", () => assert.match(lint(split(all["half-adder-nand"].replace("Sum=0, Carry=1", "Sum=1"))[0]).wrong.join(), /Sum is 0, not 1/));
  it("hears a machine, and lets a person be", () => {
    const bad = prose("In today's fast-paced world, our platform serves as a testament to innovation, highlighting the importance of teamwork. It's not just a tool, it's a revolution \u2014 seamless and robust. Experts say it matters.");
    assert.ok(bad.found.length >= 8);
    assert.equal(prose("We sold 40 loaves on Monday. Tuesday it rained and we sold nine, which is about what the baker had guessed when she saw the sky.").found.length, 0);
    assert.equal(prose("```js\nconst robust = seamless; // \u2014\n```\nIt works.").found.length, 0);
  });
  it("answers as an MCP server", () => {
    const ask = [{ id: 1, method: "initialize", params: {} }, { method: "notifications/initialized" }, { id: 2, method: "tools/list" }, { id: 3, method: "tools/call", params: { name: "find_blocks", arguments: { about: "projectile" } } }, { id: 4, method: "tools/call", params: { name: "nope" } }].map((m) => JSON.stringify({ jsonrpc: "2.0", ...m })).join("\n");
    const said = execFileSync("node", [path.join(root, "bin/blocks-md.mjs"), "mcp"], { input: ask, encoding: "utf8" }).trim().split("\n").map((l) => JSON.parse(l));
    assert.deepEqual(said.map((m) => m.id), [1, 2, 3, 4]);
    assert.match(said[2].result.content[0].text, /projectile-range/);
    assert.equal(said[3].result.isError, true);
  });
});

describe("files", () => {
  it("a page has all it needs in it", () => { const html = page(`${example}\n\n</script><script>bad()`, { look: "dark" }); const own = html.replace(/<script\b[^>]*>[^]*?<\/script>/g, ""); assert.ok(!/<link|\{\{\w+\}\}|bad\(\)/.test(own) && !/<script[^>]*src=/.test(html)); assert.ok(html.includes("compound-interest-growth")); });
  it("a PDF is made, light and dark, by Node", { skip: !has }, async () => { await Promise.all(["light", "dark"].map((look) => pdf(example, path.join(tmp, `${look}.pdf`), { look }))); for (const l of ["light", "dark"]) assert.equal(fs.readFileSync(path.join(tmp, `${l}.pdf`)).subarray(0, 5).toString(), "%PDF-"); });
  it("the one-file Python version makes the same, and checks blocks", { skip: !has || spawnSync("python3", ["--version"]).status !== 0 }, () => {
    const py = (...a) => execFileSync("python3", [path.join(root, "dist/blocks-md.pyz"), ...a], { cwd: tmp, encoding: "utf8" });
    py(path.join(root, "examples/report.md"), "-o", "p.pdf", "--theme", "harbour");
    assert.ok(fs.statSync(path.join(tmp, "p.pdf")).size > 20_000);
    assert.match(py(path.join(root, "library/electronics/half-adder-nand.md"), "--lint"), /fine\s+half-adder-nand/);
  });
  it("the README and the documents keep to their own writing rules", () => { for (const f of ["README.md", "PROTOCOL.md", "CONTRIBUTING.md", "IDEAS.md", "python/README.md", "skill/blocks-md/SKILL.md", "skill/blocks-md/references/design.md"]) assert.deepEqual(prose(fs.readFileSync(path.join(root, f), "utf8")).found.map((x) => `${f}:${x.line} ${x.what}: ${x.text}`), []); });
});
