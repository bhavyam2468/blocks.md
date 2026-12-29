// What a fence in a Markdown document stands for. This is the whole of the protocol a reader has to know; PROTOCOL.md
// says it in words.
//
//   blockOf(info, code, { library }) -> null, or { element, code, aside, caption } or { live: tpl, set, aside, caption }
//     library    { id: "the text of a block" }

import { named } from "../elements/index.mjs";
import { open, values } from "./read.mjs";

/** Languages everyone uses for ordinary code: alone, they stay code. */
const PLAIN = new Set(["python", "text", "latex", "markdown", "html", "table", "note", "verilog"]);

export function blockOf(info, code, { library = {} } = {}) {
  const [, head, caption = ""] = /^([^:]*)(?::\s*(.*))?$/.exec(info.trim()) ?? [], words = head.trim().split(/\s+/).filter(Boolean), aside = words.includes("aside");
  const rest = words.filter((w) => w !== "aside" && w !== "wide");
  if (rest[0] === "live") {
    const own = /^##\s+\w/m.test(code), text = own ? code : library[rest[1]];
    if (!text) return { missing: rest[1] ?? "", aside, caption };
    const tpl = open(text);
    return { live: tpl, text, set: own ? {} : values(tpl, `${rest.slice(2).join(" ")} ${code.replace(/\n/g, ", ")}`), aside, caption: caption || "" };
  }
  const element = named(rest[1]) ?? (PLAIN.has(rest[0]?.toLowerCase()) ? null : named(rest[0]));
  return element ? { element, code, aside, caption } : null;
}
/** The library's blocks a document asks for by name. */
export const wanted = (markdown) => [...markdown.matchAll(/^ {0,3}(?:`{3,}|~{3,})\s*live\s+([a-z0-9-]+)/gm)].map(([, id]) => id);
