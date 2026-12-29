// blocks.md in a page. Give it Markdown, whole or while it's still being written, and it draws it.
//
//   const doc = blocksmd.render(element, markdown, options)
//     theme      "light", "dark" or "auto" (what the computer is set to)
//     library    { id: text } or the address of dist/library.json; blocks can then be asked for by name
//     data       live data: false, true, ["api.open-meteo.com"] or (url) => boolean. False if you don't say
//     still      nothing moves in: it's simply there
//     onset      ({ id, values }): somebody changed something in a block
//   doc.update(markdown, { live })    all of the text so far. live: more is coming
//   doc.ready()                       everything stands there
//   doc.close()
//
// Or without any script of your own: <blocks-ui theme="dark">your Markdown</blocks-ui>

import { elements, register } from "../elements/index.mjs";
import { stage } from "../elements/kit/stage.mjs";
import globals from "../theme/globals.css";
import { mount } from "./live.mjs";
import { lint, split } from "./lint.mjs";
import { pieces } from "./markdown.mjs";
import { prose } from "./prose.mjs";
import style from "./style.css";

const make = (tag, cls = "") => Object.assign(document.createElement(tag), { className: cls });
let sheet = null;
const dressed = () => (sheet ??= (() => { const s = new CSSStyleSheet(); s.replaceSync(style); return s; })());
/** The theme's own values, unless the page has brought a globals.css of its own. */
function themed() {
  if (document.getElementById("blocks-md-theme") || getComputedStyle(document.documentElement).getPropertyValue("--blocks-ink")) return;
  document.head.prepend(Object.assign(document.createElement("style"), { id: "blocks-md-theme", textContent: globals }));
}
const shelves = new Map();
async function shelf(library) {
  if (typeof library !== "string") return library ?? {};
  if (!shelves.has(library)) shelves.set(library, fetch(library).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  return shelves.get(library);
}

/** One block on its stage -> { el, update(block, open), ready(), close() } */
function shown({ still, data, onset }) {
  const paged = "paper" in document.documentElement.dataset; // beside text, it could end up on the next sheet and leave a hole
  const el = make("figure", "blocks-figure"), place = el.appendChild(make("div")), under = make("figcaption");
  let view = null, kind = null;
  const wrong = (what, code) => { view?.close(); view = null; kind = null; place.replaceChildren(what, ...(code ? [Object.assign(make("pre"), { textContent: code })] : [])); el.classList.add("wrong"); };
  return {
    el,
    update(b, open) {
      el.classList.toggle("aside", Boolean(b.aside) && !paged);
      if (b.caption) { under.textContent = b.caption; el.append(under); } else under.remove();
      if (b.missing !== undefined) return wrong(open ? "" : `There is no block named "${b.missing}" in the library.`);
      const to = b.live ? "live" : b.element.name;
      if (kind !== to) { view?.close(); view = null; place.replaceChildren(); }
      if (b.live) {
        if (open) return; // it's drawn once it's whole: half a sum is a wrong one
        if (b.live.faults.length || !b.live.parts.length) return wrong(b.live.faults[0]?.say ?? "There is nothing in this block.", b.text);
        kind = to;
        view?.close();
        view = mount(place, { code: b.text, state: { set: b.set }, still, data, onstate: (s) => onset?.({ id: b.live.head.id, values: s.set }) });
        el.classList.remove("wrong");
        return;
      }
      const read = b.element.read(b.code, { done: !open });
      if (read.empty) { if (!open) wrong(read.faults[0]?.say ?? "Nothing is drawn.", b.code); return; }
      if (kind !== to) { kind = to; view = stage(place, b.element, { still, middle: () => true, onstate: (set) => onset?.({ id: b.caption || to, values: set }) }); el.classList.remove("wrong"); }
      view.show(read.model, !open);
    },
    ready: () => view?.ready?.() ?? Promise.resolve(),
    close() { view?.close(); el.remove(); },
  };
}

export function render(host, markdown = "", options = {}) {
  themed();
  const { theme = "auto", still = false, data = false, onset } = options;
  host.classList.add("blocks-md");
  if (theme === "auto") delete host.dataset.theme; else host.dataset.theme = theme;
  const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
  root.adoptedStyleSheets = [dressed()];
  const room = make("div"), doc = room.appendChild(make("div", "doc"));
  room.style.cssText = "container: doc / inline-size";
  root.replaceChildren(room);
  let parts = [], last = ["", {}], library = typeof options.library === "string" ? {} : options.library ?? {}, first = true;
  function update(text, { live = false } = {}) {
    last = [text, { live }];
    const next = pieces(text, { library, live }), was = parts;
    parts = next.map((p, i) => {
      const had = was[i];
      // The same thing in the same place stays; one that has grown goes on from where it is.
      if (had && had.key === p.key && had.open === p.open) return had;
      if (p.block) {
        const it = had?.it && had.id === p.id ? had.it : shown({ still, data, onset });
        it.update(p.block, p.open);
        return { ...p, el: it.el, it, fresh: it !== had?.it };
      }
      const holder = make("template");
      holder.innerHTML = p.html;
      const el = holder.content.firstElementChild, grows = had && !had.it && had.el.tagName === el.tagName;
      return { ...p, el, fresh: !grows };
    });
    const keep = new Set(parts.map((p) => p.el));
    for (const p of was) if (!keep.has(p.el)) { if (p.it) p.it.close(); else p.el.remove(); }
    let at = null;
    for (const p of parts) { if ((at ? at.nextSibling : doc.firstChild) !== p.el) at ? at.after(p.el) : doc.prepend(p.el); if (p.fresh && !still && !first) p.el.classList.add("blocks-new"); p.fresh = false; at = p.el; }
    first = false;
  }
  update(markdown);
  const stocked = shelf(options.library).then((all) => { if (typeof options.library === "string") { library = all; for (const p of parts) p.key = null; update(...last); } });
  return {
    update,
    async ready() { await stocked; await Promise.all(parts.map((p) => p.it?.ready())); await document.fonts?.ready; await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))); },
    close() { for (const p of parts) p.it?.close(); root.replaceChildren(); },
  };
}

class Blocks extends HTMLElement {
  #doc = null; #text = null;
  connectedCallback() {
    // Its words may not all be there yet when the page is still being read.
    const begin = () => { this.#text ??= outdented(this.textContent); const data = this.getAttribute("data"); this.#doc = render(this, this.#text, { theme: this.getAttribute("theme") ?? "auto", library: this.getAttribute("library") ?? undefined, data: data === null ? false : data === "" || data === "true" ? true : data.split(/[\s,]+/) }); };
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", begin, { once: true }); else begin();
  }
  disconnectedCallback() { this.#doc?.close(); this.#doc = null; }
  get markdown() { return this.#text; }
  set markdown(text) { this.#text = text; this.#doc?.update(text); }
  /** More of an answer that's still coming; `done` with the last of it. */
  write(text, { done = false } = {}) { this.#text = text; this.#doc?.update(text, { live: !done }); }
}
const outdented = (t) => { const by = Math.min(...t.split("\n").filter((l) => l.trim()).map((l) => l.search(/\S/))); return t.split("\n").map((l) => l.slice(by)).join("\n").trim(); };
if (globalThis.customElements && !customElements.get("blocks-ui")) customElements.define("blocks-ui", Blocks);

export { elements, lint, prose, register, split };
