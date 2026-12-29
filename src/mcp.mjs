// blocksui for AI apps that speak MCP (Claude, Cursor and others), over standard input and output.
//
//   { "mcpServers": { "blocksui": { "command": "npx", "args": ["-y", "--allow-git=all", "github:bhavyam2468/blocksui", "mcp"] } } }

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { library, lint, open, page, pdf, prose, split } from "./node.mjs";
import { find, settable } from "./find.mjs";

const TOOLS = [
  { name: "make_report", description: "Turns Markdown with blocksui blocks into a PDF or a web page on this computer. Read the guide first.", inputSchema: { type: "object", properties: { markdown: { type: "string" }, file: { type: "string", description: "Where to put it, ending in .pdf or .html" }, look: { type: "string", enum: ["light", "dark"] }, theme: { type: "string" } }, required: ["markdown", "file"] },
    async run({ markdown, file, look, theme }) { const to = path.resolve(file); if (/\.pdf$/i.test(to)) await pdf(markdown, to, { look, theme }); else if (/\.html?$/i.test(to)) fs.writeFileSync(to, page(markdown, { look, theme })); else throw new Error("The file has to end in .pdf or .html."); const { found } = prose(markdown); return `Made ${to}.${found.length ? ` Its words could be better:\n${found.slice(0, 12).map((f) => `line ${f.line}, ${f.what}: "${f.text}". ${f.say}`).join("\n")}` : ""}`; } },
  { name: "guide", description: "How to write blocksui blocks: every element and its language.", inputSchema: { type: "object", properties: {} }, run: () => fs.readFileSync(path.join(import.meta.dirname, "..", "prompts", "full.md"), "utf8") },
  { name: "find_blocks", description: "Finished blocks with inputs, by what they're about. Use one by its id instead of drawing it yourself.", inputSchema: { type: "object", properties: { about: { type: "string" } } },
    run({ about = "" }) { const all = library(), some = about ? find(about, all, { most: 12, loose: true }) : Object.keys(all); return some.map((id) => { const t = open(all[id]); return `${id}: ${t.head.about} It can be set: ${settable(t).join("; ") || "nothing"}.`; }).join("\n") || "Nothing in the library is about that."; } },
  { name: "check_blocks", description: "Checks templates you wrote and says what to put right.", inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] }, run: ({ text }) => split(text).map((t) => { const r = lint(t); return `${r.id || "(no id)"}: ${r.wrong.join(" ") || "fine"}`; }).join("\n") || "There is no template in that." },
];

export async function serve() {
  const say = (m) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...m })}\n`);
  for await (const line of readline.createInterface({ input: process.stdin })) {
    let m;
    try { m = JSON.parse(line); } catch { continue; }
    if (m.id === undefined) continue; // only told, nothing asked
    if (m.method === "initialize") say({ id: m.id, result: { protocolVersion: m.params?.protocolVersion ?? "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "blocksui", version: "0.1.0" } } });
    else if (m.method === "ping") say({ id: m.id, result: {} });
    else if (m.method === "tools/list") say({ id: m.id, result: { tools: TOOLS.map(({ run, ...t }) => t) } });
    else if (m.method === "tools/call") {
      const tool = TOOLS.find((t) => t.name === m.params?.name);
      try { if (!tool) throw new Error("There is no such tool."); say({ id: m.id, result: { content: [{ type: "text", text: await tool.run(m.params.arguments ?? {}) }] } }); } catch (e) { say({ id: m.id, result: { isError: true, content: [{ type: "text", text: e.message }] } }); }
    } else say({ id: m.id, error: { code: -32601, message: "Not known here." } });
  }
}
