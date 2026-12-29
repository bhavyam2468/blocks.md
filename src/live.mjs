// A block with inputs, on the page. Every part stands on a stage of its own (kit/stage.mjs), and what's set runs through all of
// them at once: the same shapes, moved to where they belong now.
//
// An input that can be set in the picture itself, such as the ones and noughts of a circuit or the rows of a truth
// table, needs nothing else. The others stand under it: a slider, a dot that goes from one end of its line to the other
// for on and off, words to choose from, a line to write on, and steps, which also go on by themselves.

import { greek, plain } from "../elements/kit/label.mjs";
import { fill, slides } from "../elements/kit/slide.mjs";
import { stage } from "../elements/kit/stage.mjs";
import { elements } from "../elements/index.mjs";
import { fresh } from "./data.mjs";
import { inputsOf } from "../elements/table/kind.mjs";
import { addresses, at, fitting, open, starting } from "./read.mjs";

/** How long one step stands before the next. In a window the picture takes what height is left: at least this much, and
 *  at most this much of its width, so that a tall window doesn't pull it out of shape. */
const STEP_MS = 900, LEAST = 180, SQUARE = 0.85;
const make = (cls, tag = "div") => Object.assign(document.createElement(tag), { className: cls });
const PLAY = "M8 5L19 12L8 19Z", PAUSE = "M9 5V19M15 5V19";
const icon = (d) => { const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path")).setAttribute("d", d); return svg; };

/** `data`: whether live data may be asked for, and from where (data.mjs). */
export function mount(el, { code = "", state = {}, still = false, data = false, onstate, tall, window: own }) {
  const box = el.appendChild(make("tpl"));
  let tpl = null, now = null, set = {}, places = [], rows = new Map(), playing = 0, kept = state ?? {}, shown = "", main = null, alive = true, got = {}, asking = "";
  let up;
  const ready = new Promise((go) => { up = go; });

  function build() {
    tpl = open(code);
    set = { ...starting(tpl) };
    for (const i of tpl.inputs) { const v = fitting(i, kept.set?.[i.name]); if (v !== undefined) set[i.name] = v; }
    now = at(tpl, set, { data: got });
    set = now.values;
    places.forEach((p) => p.stage.close());
    box.replaceChildren();
    rows = new Map();
    let row = null;
    places = now.parts.map((p, i) => {
      if (!row || !p.aside) { row = box.appendChild(make("tpl-row")); row.appendChild(make("tpl-col")); }
      if (p.aside && row.children.length < 2) { row.appendChild(make("tpl-col")); row.classList.add("two"); if (["glyph", "dial"].includes(now.parts[i - 1].kind)) row.classList.add("little"); }
      const place = row.lastElementChild.appendChild(make(`tpl-part tpl-${p.kind}`));
      const it = { place, said: null };
      it.stage = stage(place, elements.get(p.kind), {
        still: still || Boolean(kept.views), onset: change, wheel: () => Boolean(own?.()), middle: () => !["note", "table", "glyph"].includes(p.kind) && !p.aside,
        tall: () => (it === main && own?.() ? Math.max(LEAST, Math.min(place.offsetWidth * SQUARE, (tall?.() ?? 0) - (box.offsetHeight - place.offsetHeight))) : null),
        ...(kept.views?.[i] && { view: kept.views[i] }), onstate: (_, view) => { kept = { ...kept, views: { ...kept.views, [i]: view } }; onstate?.(kept); },
      });
      return it;
    });
    main = places[now.parts.findIndex((p) => !["note", "table"].includes(p.kind))] ?? null;
    controls();
    draw();
    ask();
  }

  /** What's on show is the sample until the live answer is there; without one it stays that, and says so. */
  async function ask() {
    if (!tpl.data.length) return;
    const to = addresses(tpl, set), key = JSON.stringify(to);
    if (key === asking || to.fault) return;
    asking = key;
    box.dataset.data = "sample";
    const next = data ? await fresh(to, data) : null;
    if (!alive || key !== asking || !next) return;
    const then = at(tpl, set, { data: next });
    if (then.faults.length || then.parts.some((p) => p.faults.some((f) => f.hides))) return; // not the answer it was made for
    got = next;
    now = then;
    box.dataset.data = "live";
    draw();
  }

  /** What's worked out, on the page. `soon`: a slider is in the hand. */
  function draw(soon = false) {
    now.parts.forEach((p, i) => {
      if (!p.model || p.empty) return; // with these inputs there's nothing: what was there stays
      const it = places[i], key = JSON.stringify([p.code, p.kind === "logic" || p.kind === "table" ? p.model.now : 0]);
      if (key === it.said) return;
      it.said = key;
      it.stage.show(p.model, true, soon);
    });
    for (const [name, row] of rows) row.show(now.values[name], now.inputs.find((i) => i.name === name));
  }
  function change(more, { soon = false } = {}) {
    const next = { ...set };
    for (const [name, v] of Object.entries(more)) { const input = tpl.inputs.find((i) => i.name === name), to = input && fitting(input, v); if (to !== undefined) next[name] = to; }
    const then = at(tpl, next, { data: got });
    if (then.faults.length || then.parts.some((p) => p.faults.some((f) => f.hides))) return false; // nothing it can be: it stays as it is
    now = then;
    set = then.values;
    draw(soon);
    ask();
    kept = { ...kept, set };
    onstate?.(kept);
    return true;
  }

  // ---- What it's set with -------------------------------------------------------------------------

  function controls() {
    const inside = new Set(now.parts.flatMap((p) => (p.kind === "logic" ? p.model?.inputs ?? [] : p.kind === "table" && p.model ? inputsOf(p.model).filter(Boolean) : [])));
    const all = tpl.inputs.filter((i) => !inside.has(i.name) || !["switch", "choice"].includes(i.type));
    if (!all.length) return;
    const list = box.appendChild(make("tpl-inputs stage-sliders"));
    slides(list);
    for (const input of all) {
      const row = list.appendChild(make(`stage-slider tpl-input tpl-${input.type}`, input.type === "slider" || input.type === "steps" ? "label" : "div"));
      const name = row.appendChild(make("tpl-name", "span"));
      name.textContent = plain(greek(input.label));
      if (/^\$.*\$$/.test(input.label) || input.label.length === 1) name.classList.add("maths");
      rows.set(input.name, MAKE[input.type](row, input, name.textContent));
    }
    // What's written in here isn't for the message box.
    list.addEventListener("keydown", (e) => { if (e.target.matches("input:not([type=range])")) e.stopPropagation(); });
  }
  const MAKE = {
    slider(row, input, name) {
      const el = row.appendChild(Object.assign(make("", "input"), { type: "range", min: input.min, max: input.max, step: input.step })), out = row.appendChild(make("", "output"));
      el.setAttribute("aria-label", name);
      el.addEventListener("input", () => change({ [input.name]: +el.value }, { soon: true }));
      el.addEventListener("change", () => change({ [input.name]: +el.value }));
      el.addEventListener("dblclick", () => change({ [input.name]: input.value }));
      return { show(v) { if (+el.value !== v && !el.hasAttribute("data-held")) el.value = v; if (!el.hasAttribute("data-held")) fill(el); out.textContent = `${+v.toFixed(4)}${input.unit ? ` ${input.unit}` : ""}`; } };
    },
    steps(row, input, name) {
      const el = row.appendChild(Object.assign(make("", "input"), { type: "range", min: 0, step: 1 })), end = row.appendChild(make("tpl-play", "button"));
      end.type = "button";
      el.setAttribute("aria-label", name);
      end.setAttribute("aria-label", "Play");
      end.append(icon(PLAY));
      const play = (on) => {
        clearInterval(playing);
        playing = 0;
        end.replaceChildren(icon(on ? PAUSE : PLAY));
        end.setAttribute("aria-label", on ? "Pause" : "Play");
        if (!on) return;
        const step = () => { const last = now.inputs.find((i) => i.name === input.name).max; if (!alive || !el.isConnected || set[input.name] >= last) return play(false); change({ [input.name]: set[input.name] + 1 }); if (set[input.name] >= last) play(false); };
        playing = setInterval(step, STEP_MS);
        step();
      };
      end.addEventListener("click", (e) => { e.preventDefault(); if (playing) return play(false); if (set[input.name] >= now.inputs.find((i) => i.name === input.name).max) change({ [input.name]: 0 }); play(true); });
      el.addEventListener("pointerdown", () => play(false));
      el.addEventListener("input", () => change({ [input.name]: +el.value }));
      return { show(v, it) { el.max = it?.max ?? 0; if (!el.hasAttribute("data-held")) { el.value = v; fill(el); } } };
    },
    switch(row, input, name) {
      const el = row.appendChild(make("tpl-flip", "button"));
      el.type = "button";
      el.setAttribute("role", "switch");
      el.setAttribute("aria-label", name);
      el.append(make("", "i"));
      el.addEventListener("click", () => change({ [input.name]: 1 - set[input.name] }));
      return { show(v) { el.setAttribute("aria-checked", String(Boolean(v))); } };
    },
    choice(row, input, name) {
      const el = row.appendChild(make("tpl-words"));
      el.setAttribute("role", "radiogroup");
      el.setAttribute("aria-label", name);
      const all = input.options.map((o) => {
        const b = el.appendChild(Object.assign(make("", "button"), { type: "button", textContent: plain(o) }));
        b.setAttribute("role", "radio");
        b.addEventListener("click", () => change({ [input.name]: o }));
        return [o, b];
      });
      return { show(v) { for (const [o, b] of all) b.setAttribute("aria-checked", String(o === v)); } };
    },
    words(row, input, name) {
      const el = row.appendChild(Object.assign(make("tpl-line", "input"), { type: "text", spellcheck: false, autocomplete: "off" }));
      el.setAttribute("aria-label", name);
      el.addEventListener("input", () => el.classList.toggle("odd", !change({ [input.name]: el.value })));
      el.addEventListener("blur", () => { el.value = said(set[input.name]); el.classList.remove("odd"); });
      return { show(v) { if (el.getRootNode().activeElement !== el) el.value = said(v); } };
    },
    numbers: (...a) => MAKE.words(...a),
  };
  const said = (v) => (Array.isArray(v) ? v.join(", ") : String(v));

  const show = (next) => { if (next === shown) return; shown = code = next; build(); up(); };
  if (code) show(code);
  return {
    update: ({ code: next, done }) => { if (done) show(next); },
    lay: () => places.forEach((p) => p.stage.lay()),
    ready: () => ready,
    set: change,
    get values() { return { ...set }; },
    close() { alive = false; clearInterval(playing); places.forEach((p) => p.stage.close()); box.remove(); },
  };
}
