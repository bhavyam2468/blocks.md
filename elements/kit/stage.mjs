// Where a picture stands on the page. A kind hands over a list of shapes; the stage draws them, and when
// the next list comes it moves from the one to the other: what's new arrives, what changed glides, what's
// gone goes soft and leaves. Writing, editing, resizing, sliding and moving around in a graph are all
// that one thing, so a kind never has to think about motion.
//
// Everything rides on springs that keep the speed they had, so a change halfway through another one
// carries on from there.
//
//   const s = stage(el, kind, { still, state, view, wheel, onstate, onheight })
//     still      what it shows first is simply there (a saved chat opened again)
//     state      its sliders and what else you've set, kept by whoever owns the block: onstate(state, view)
//     tall       () => the height there is for it, or null: as tall as it likes
//     middle     () => whether it stands in the middle of a place it doesn't fill
//     onspan     (x, w): from where and how wide it's drawn, when that's not all of its place
//     roomy      () => whether `tall` is only what to fill: with more to show, it gets taller
//     onset      ({ name: value }): a shape that says `sets` was pressed. Without it, that goes into its own state
//     wheel      () => whether the wheel zooms by itself (a window of its own); otherwise only with Ctrl, so a
//                picture never catches the page you're scrolling
//   s.show(model, done, soon)   this is what it is now; `done`: and it stays that way; `soon`: it keeps up with a hand
//   s.lay()           the room for it changed
//   s.says()          what it shows, in words
//   s.fits            false: even at its smallest it's too big for the place it was given
//   s.close()
//
// What a kind's shapes(model, at) is told: { width, tall, done, state, before, view, focus, held }, and gives back
//   { height, shapes, pen, controls: [{ name, label, min, max, step, value }], groups, says }
//   tall      in a window of its own: the height it has to fill
//   point     { x, y }: where the pointer is, for a kind that says `follows: true`
//   before    while a slider is held: the state as it was when it was taken
//   room      { x, y, w, h }: how much there is of it, when that's more than fits (moves: "picture")
//   pen       { x, y }: the app's dot, where the model is writing; it leaves once that's done
//   focus     the group that's pointed at (or stepped to with the arrow keys); the others go soft
//   groups    the order the arrow keys take, if it isn't the order they were drawn in

import { bones, colour, flesh, numbersOf, spans, svgOf } from "./draw.mjs";
import { DOT } from "./look.mjs";
import { fill, slides } from "./slide.mjs";

const NS = "http://www.w3.org/2000/svg";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
/** Seconds each kind of move takes, roughly: arriving, moving over, following what you're doing, leaving. */
const TAKES = { arrive: 0.46, glide: 0.4, follow: 0.16, leave: 0.2 };
/** Zoomed no closer and no further than this, and how much one notch of the wheel is. */
const ZOOM = { min: 0.4, max: 8, notch: 1.0016 };
/** The smallest place a picture is drawn full size in. In a smaller one all of it shrinks, words too, down to
 *  `min`; in a much bigger one it grows, up to `max`. A kind can have its own `least`. */
const LEAST = { w: 236, h: 150 }, SCALE = { min: 0.7, max: 1.5 };
/** So much wider than tall, with this much room, the sliders stand beside the picture. */
const ASIDE = { ratio: 1.7, room: 500, w: 200, gap: 20 }, SLIDER = 28;
/** How far in an edge fades when there is more behind it, px. */
const FEATHER = 44;
/** What's pointed at grows this much: a line, in px; a dot, times its size. Pressed, more. */
const SWELL = { line: 0.9, dot: 0.3, pressed: 1.7 };
/** Pressed and let go within this many px, it was a click. */
const STILL_PX = 4;

const make = (tag) => document.createElementNS(NS, tag);
const omega = (seconds) => (2 * Math.PI) / seconds;

/** One shape on the page. */
class Mark {
  constructor(shape) {
    this.el = make("g");
    this.el.classList.add("mk");
    this.el.mark = this;
    this.body = this.el.appendChild(make({ line: "line", path: "path", rect: "rect", dot: "circle", text: "text" }[shape.type]));
    this.head = null;
    this.type = shape.type;
    this.now = {}; this.to = {}; this.speed = {};
    this.swell = 0; // 1 while it's pointed at, more while it's pressed
    this.opacity = 0;
    this.wait = 0;
  }

  /** What it is from here on. `takes`: seconds to get there, 0 for at once. */
  become(shape, takes, fresh) {
    const to = numbersOf(shape), was = this.shape;
    this.leaving = false;
    let d = null;
    if (shape.type === "path") {
      d = bones(shape.d);
      // The same bones: it bends into the new one. Others can only be swapped.
      if (d.like !== this.like) { for (const k in this.now) if (k[0] === "#") { delete this.now[k]; delete this.speed[k]; } }
      d.n.forEach((n, i) => { to[`#${i}`] = n; });
      this.like = d.like;
    }
    if (shape.grow) to.grown = 1;
    to.o = shape.opacity ?? 1;
    to.swell = this.swell;
    this.to = to;
    this.shape = shape;
    this.omega = takes ? omega(takes) : 0;
    if (fresh) {
      // It starts from what it says it starts from; saying nothing, it comes in where it stands.
      const from = shape.from ?? {};
      for (const k in to) { this.now[k] = from[k] ?? (k === "o" ? from.opacity ?? (shape.from ? to.o : 0) : k === "grown" || k === "swell" ? 0 : to[k]); this.speed[k] = 0; }
      this.wait = takes ? performance.now() + (shape.after ?? 0) : 0;
    }
    for (const k in to) if (this.now[k] === undefined) { this.now[k] = to[k]; this.speed[k] = 0; }
    if (!takes) { for (const k in to) { this.now[k] = to[k]; this.speed[k] = 0; } }
    if (shape.type === "text" && (!was || was.text !== shape.text || was.weight !== shape.weight)) this.words(was && takes);
    this.dress();
  }

  words(changed) {
    this.said = null;
    if (!changed) return;
    this.now.o = Math.min(this.now.o, 0.15); // other words come into focus where the old ones stood
  }

  /** What isn't a number: its colours, its place in a group. */
  dress() {
    const { group } = this.shape;
    if (group === undefined) delete this.el.dataset.group; else this.el.dataset.group = group;
    this.el.style.cursor = this.shape.cursor ?? "";
  }

  /** It's pointed at, or pressed, or neither any more. */
  answer(swell) {
    if (this.swell === swell) return false;
    this.swell = this.to.swell = swell;
    if (!this.omega) this.omega = omega(TAKES.follow);
    return true;
  }

  leave() {
    if (this.leaving) return;
    this.leaving = true;
    this.to = { ...this.to, ...this.shape.leave, o: 0 };
    this.omega = omega(TAKES.leave);
  }

  /** One frame on. -> whether it's still moving */
  step(now, dt) {
    if (this.wait > now) return true;
    let moving = false;
    for (const k in this.to) {
      const d = this.now[k] - this.to[k], v = this.speed[k] ?? 0;
      if (!d && !v) continue;
      const near = k === "o" || k === "grown" || k === "swell" ? 0.004 : 0.05;
      if (!this.omega || (Math.abs(d) < near && Math.abs(v) < near * 12)) { this.now[k] = this.to[k]; this.speed[k] = 0; continue; }
      const e = Math.exp(-this.omega * dt), c = v + this.omega * d;
      this.now[k] = this.to[k] + (d + c * dt) * e;
      this.speed[k] = (v - this.omega * c * dt) * e;
      moving = true;
    }
    return moving;
  }

  draw() {
    const { shape, now } = this;
    const d = shape.type === "path" ? flesh(this.like, Array.from({ length: Object.keys(this.to).filter((k) => k[0] === "#").length }, (_, i) => now[`#${i}`])) : undefined;
    const big = now.swell, s = svgOf(shape, big && shape.type !== "text" ? { ...now, width: now.width + (shape.ink === undefined ? 0 : SWELL.line * big), r: now.r && (shape.type === "dot" ? now.r * (1 + SWELL.dot * big) : now.r) } : now, d);
    for (const [k, v] of Object.entries(s.attrs)) this.set(this.body, k, v);
    if (!shape.dash) this.set(this.body, "stroke-dasharray", shape.grow && now.grown < 1 ? "1 1" : null);
    if (shape.grow && !shape.dash) {
      this.set(this.body, "pathLength", now.grown < 1 ? 1 : null);
      this.set(this.body, "stroke-dashoffset", now.grown < 1 ? (1 - now.grown).toFixed(4) : null);
    }
    this.set(this.el, "opacity", now.o < 0.999 ? Math.max(0, now.o).toFixed(3) : null);
    if (shape.type === "text") {
      const key = `${shape.text}\u0000${shape.weight}\u0000${now.size.toFixed(1)}`;
      if (this.said !== key) {
        this.said = key;
        this.body.replaceChildren(...spans(shape, now.size).map((r) => { const t = make("tspan"); t.textContent = r.t; for (const [k, v] of Object.entries(r.attrs)) t.setAttribute(k, v); return t; }));
      }
    }
    const arrow = s.heads && !(shape.grow && now.grown < 0.98);
    if (arrow) {
      this.head ??= this.el.appendChild(make("path"));
      for (const [k, v] of Object.entries({ d: s.heads, fill: "none", stroke: colour(shape.ink ?? "ink"), "stroke-width": s.attrs["stroke-width"], "stroke-linecap": "round", "stroke-linejoin": "round" })) this.set(this.head, k, v);
    } else if (this.head) { this.head.remove(); this.head = null; }
  }

  set(el, k, v) {
    const had = (el.had ??= {});
    if (had[k] === v) return;
    had[k] = v;
    if (v === null || v === undefined) el.removeAttribute(k);
    else if (k === "fill" || k === "stroke") el.style[k] = v; // colours can glide, by CSS
    else el.setAttribute(k, v);
  }
}

export function stage(el, kind, { still = false, state = {}, view = null, wheel = null, tall = null, middle = null, roomy = null, onset = null, onstate, onheight, onspan } = {}) {
  const svg = el.appendChild(make("svg"));
  svg.classList.add("stage");
  svg.setAttribute("role", "img");
  svg.tabIndex = 0;
  const sized = svg.appendChild(make("g")), world = sized.appendChild(make("g"));
  const marks = new Map();
  const moves = kind.moves;
  const home = { x: 0, y: 0, k: 1 };
  let seen = { ...home, ...view }, drift = null; // where you've moved to, and where a throw is taking it
  let model = null, done = false, out = null, focus = null, held = false, pressed = false, before = null, point = null;
  let width = 0, room = 0, height = 0, frame = 0, last = 0;
  let controls = null;
  let spanned = [0, 0], fit = { k: 1 }, off = 0; // how big it's drawn, and how far in from the left

  /** The picture at `k` times its size, for a place `w` by `h` on the page. */
  const drawn = (k, w, h) => kind.shapes(model, { width: w / k, tall: h ? h / k : null, done, state, before, view: moves === "space" ? { x: seen.x / k, y: seen.y / k, k: seen.k } : home, focus, held, round: Math.max(0, (parseFloat(getComputedStyle(el).getPropertyValue("--blocks-radius")) || 14) - 4), point: point && { x: (point.x - off) / k, y: point.y / k } });
  /** What fits: a kind rearranges itself for the width and height it gets; what that can't do, size does. */
  function fitted(w, h) {
    if (fit.model === model && fit.done === done && fit.w === w && fit.h === h) return drawn(fit.k, w, fit.free ? null : h);
    const key = h;
    if (h && roomy?.()) { const o = drawn(1, w, h); if (o.height > h + 1 || o.wide > w + 1) h = null; } // there's more of it than that: it's as tall as it is
    const least = { ...LEAST, ...kind.least }, top = Math.min(h ? SCALE.max : 1, ...[w / least.w, h ? h / least.h : 1].map((k) => (k < 1 ? k : Infinity))), clamp = (k) => Math.max(SCALE.min, Math.min(top, k));
    let k = clamp(1), best = null;
    for (let i = 0; i < 4; i++) {
      const o = drawn(k, w, h), most = h ?? o.most ?? Infinity, inside = o.height * k <= most + 1 && (o.wide ?? 0) * k <= w + 1;
      if (!best || (inside && (!best.inside || k > best.k)) || (!inside && !best.inside && k < best.k)) best = { o, k, inside };
      const next = clamp(Math.min(o.wide ? w / o.wide : k, o.height ? most / o.height : k));
      if (Math.abs(next - k) < 0.02) break;
      k = next;
    }
    fit = { model, done, w, h: key, free: key !== h, k: best.k, inside: best.inside };
    return best.o;
  }

  /** Draws what it is now. `takes`: seconds for what changed. */
  function lay(takes = TAKES.glide) {
    if (!model || !width) return;
    const first = still;
    still = false;
    const now = first || reduced.matches ? 0 : takes;
    const box = tall?.() ?? null, n = model.sliders?.length ?? 0;
    const aside = Boolean(n && box && width >= ASIDE.room && width / box > ASIDE.ratio);
    el.classList.toggle("stage-aside", aside);
    room = aside ? width - ASIDE.w - ASIDE.gap : width;
    const h = box && (aside ? box : Math.max(Math.min(box, LEAST.h), box - (n ? n * SLIDER + 8 : 0)));
    out = fitted(room, h);
    off = middle?.() && out.wide ? Math.max(0, (room - out.wide * fit.k) / 2) : 0;
    const whole = Math.ceil(out.height * fit.k), high = moves === "picture" ? Math.min(whole, (fit.free ? null : h) ?? out.most ?? Infinity) : whole;
    sized.setAttribute("transform", off || fit.k !== 1 ? `translate(${off.toFixed(1)} 0) scale(${fit.k.toFixed(4)})` : "");
    const span = aside || !out.wide ? [0, width] : [off, Math.min(room, out.wide * fit.k)];
    if (span.some((v, i) => Math.abs(v - spanned[i]) > 0.5)) onspan?.(...(spanned = span));
    if (high !== height) {
      height = high;
      svg.style.height = `${height}px`;
      onheight?.(height);
    }
    const here = new Set();
    let last = null;
    const all = out.pen ? [...out.shapes, { type: "dot", id: "pen", r: DOT, fill: "hot", ...out.pen }] : out.shapes;
    for (const shape of all) {
      here.add(shape.id);
      let m = marks.get(shape.id);
      const fresh = !m || m.type !== shape.type;
      if (fresh) {
        if (m) { marks.delete(shape.id); m.leave(); going.add(m); }
        marks.set(shape.id, (m = new Mark(shape)));
        if (shape.type === "text" && now) m.el.classList.add("words"); // it comes into focus
      }
      m.become(shape, fresh && now ? Math.max(now, TAKES.arrive) : now, fresh);
      if ((last ? last.nextSibling : world.firstChild) !== m.el) last ? last.after(m.el) : world.prepend(m.el);
      last = m.el;
    }
    for (const [id, m] of marks) if (!here.has(id)) { marks.delete(id); if (now) { m.leave(); going.add(m); } else m.el.remove(); }
    if (out.says) svg.setAttribute("aria-label", out.says);
    soften();
    sliders(out.controls ?? []);
    if (now) kick(); else tick(performance.now(), true);
  }
  const going = new Set(); // on their way out

  function kick() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function tick(now, once = false) {
    if (!once) frame = 0;
    const dt = Math.min(1 / 25, Math.max(0, (now - last) / 1000));
    last = now;
    let moving = false;
    for (const m of [...marks.values(), ...going]) {
      if (m.step(now, dt)) moving = true;
      else if (m.leaving) { m.el.remove(); going.delete(m); continue; }
      if (m.wait > now) { if (m.el.style.visibility !== "hidden") { m.draw(); m.el.style.visibility = "hidden"; } continue; }
      if (m.el.style.visibility) m.el.style.visibility = "";
      m.draw();
    }
    if (drift) moving = glideView(dt) || moving;
    if (moves === "picture") feather();
    if (moves === "picture") world.setAttribute("transform", seen.k === 1 && !seen.x && !seen.y ? "" : `translate(${(seen.x / fit.k).toFixed(2)} ${(seen.y / fit.k).toFixed(2)}) scale(${seen.k.toFixed(4)})`);
    if (moving) kick();
  }

  /** Where there's more than is in sight, the edge fades instead of cutting it. */
  function feather() {
    const k = fit.k * seen.k, { x, y, w, h } = out?.room ?? { x: 0, y: 0, w: room / fit.k, h: height / fit.k }, l = off + seen.x + x * k, t = seen.y + y * k;
    for (const [side, over] of [["l", -l], ["t", -t], ["r", l + w * k - room], ["b", t + h * k - height]]) svg.style.setProperty(`--cut-${side}`, `${Math.max(0, Math.min(FEATHER, over)).toFixed(1)}px`);
  }

  // ---- Pointing -----------------------------------------------------------------------------------

  /** What isn't in the group that's pointed at goes soft (blocks.css); what's in no group stays. */
  function soften() {
    svg.classList.toggle("aimed", focus !== null);
    let any = false;
    for (const m of marks.values()) {
      const mine = focus !== null && m.shape.group !== undefined && [m.shape.group].flat().includes(focus);
      m.el.classList.toggle("on", mine || (focus !== null && m.shape.group === undefined));
      if (m.answer(mine && !m.shape.dash && !reduced.matches ? (pressed ? SWELL.pressed : 1) : 0)) any = true;
    }
    if (any) kick();
  }
  function aim(group) {
    if (group === focus) return;
    focus = group;
    lay(TAKES.follow);
  }
  const groupAt = (e) => e.target.closest?.("[data-group]")?.dataset.group.split(",")[0] ?? null;
  svg.addEventListener("pointermove", (e) => {
    if (held) return;
    if (kind.follows) { const r = svg.getBoundingClientRect(); point = { x: e.clientX - r.left, y: e.clientY - r.top }; focus = groupAt(e); return lay(0); }
    aim(groupAt(e));
  });
  const press = (on) => { if (pressed !== on) { pressed = on; soften(); } };
  svg.addEventListener("pointerdown", (e) => { if (e.button === 0) { press(true); addEventListener("pointerup", () => press(false), { once: true }); addEventListener("pointercancel", () => press(false), { once: true }); } });
  svg.addEventListener("pointerleave", () => {
    if (point) { point = null; focus = null; lay(TAKES.follow); } if (!held && svg.getRootNode().activeElement !== svg) aim(null); });
  svg.addEventListener("blur", () => aim(null));
  /** Something in the picture is a switch of its own. */
  function put(sets) {
    if (onset) return onset(sets);
    state = { ...state, ...sets };
    lay(TAKES.follow);
    keep();
  }
  svg.addEventListener("click", (e) => { const sets = e.target.closest?.(".mk")?.mark.shape.sets; if (sets) put(sets); });
  svg.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const order = out?.groups ?? [...new Set((out?.shapes ?? []).map((s) => s.group).filter((g) => g !== undefined))];
    if (e.key === "Escape" && (focus !== null || moved())) { e.stopPropagation(); aim(null); return back(); }
    const sets = /^(Enter| )$/.test(e.key) && focus !== null && out.shapes.find((s) => s.sets && String(s.group) === focus)?.sets;
    if (sets) { e.preventDefault(); e.stopPropagation(); return put(sets); }
    if (moves && /^[-+=0]$/.test(e.key)) { e.preventDefault(); return e.key === "0" ? back() : zoom(room / 2, height / 2, e.key === "-" ? 0.8 : 1.25, true); }
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by || !order.length) return;
    e.preventDefault();
    const at = order.map(String).indexOf(String(focus));
    aim(String(order[(at < 0 ? (by > 0 ? 0 : order.length - 1) : (at + by + order.length) % order.length)]));
  });

  // ---- Moving around in it ------------------------------------------------------------------------

  const moved = () => moves && (seen.k !== 1 || seen.x || seen.y);
  /** Shows it from `to`: under the hand at once, or gliding there. */
  function look(to, smooth) {
    svg.classList.toggle("moved", to.k !== 1 || Math.abs(to.x) > 1 || Math.abs(to.y) > 1);
    if (smooth && !reduced.matches) { drift = { to, speed: drift?.speed ?? { x: 0, y: 0, k: 0 } }; return kick(); }
    drift = null;
    seen = to;
    if (moves === "space") lay(0); else tick(performance.now(), true);
  }
  function glideView(dt) {
    let going = false;
    const w = omega(TAKES.glide), next = { ...seen };
    for (const k of ["x", "y", "k"]) {
      const d = seen[k] - drift.to[k], v = drift.speed[k], near = k === "k" ? 0.001 : 0.2;
      if (Math.abs(d) < near && Math.abs(v) < near * 10) { next[k] = drift.to[k]; drift.speed[k] = 0; continue; }
      const e = Math.exp(-w * dt), c = v + w * d;
      next[k] = drift.to[k] + (d + c * dt) * e;
      drift.speed[k] = (v - w * c * dt) * e;
      going = true;
    }
    seen = next;
    if (!going) { drift = null; keep(); }
    if (moves === "space") lay(0);
    return going;
  }
  const back = () => { if (moved()) look({ ...home }, true); };
  function zoom(x, y, by, smooth) {
    x -= off;
    const from = drift?.to ?? seen, k = Math.min(ZOOM.max, Math.max(ZOOM.min, from.k * by)), r = k / from.k;
    look({ k, x: x - (x - from.x) * r, y: y - (y - from.y) * r }, smooth);
    if (!smooth) keep();
  }
  let keeping = 0;
  function keep() { clearTimeout(keeping); keeping = setTimeout(() => onstate?.({ ...state }, moved() ? { ...seen } : null), 200); }
  if (moves) {
    svg.classList.add("moves");
    svg.addEventListener("wheel", (e) => {
      if (!wheel?.() && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      const r = svg.getBoundingClientRect();
      zoom(e.clientX - r.left, e.clientY - r.top, ZOOM.notch ** -(e.deltaY * (e.deltaMode ? 32 : 1)));
    }, { passive: false });
    svg.addEventListener("dblclick", back);
    svg.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const from = { ...(drift?.to ?? seen) }, x0 = e.clientX, y0 = e.clientY, trail = [];
      let on = false;
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!on) {
          if (Math.hypot(dx, dy) < STILL_PX) return;
          on = held = true;
          svg.setPointerCapture(e.pointerId);
          svg.classList.add("held");
          aim(null);
        }
        trail.push([performance.now(), ev.clientX, ev.clientY]);
        while (trail.length > 2 && trail[0][0] < performance.now() - 80) trail.shift();
        look({ ...from, x: from.x + dx, y: from.y + dy });
      };
      const off = () => {
        for (const [t, f] of [["pointermove", move], ["pointerup", off], ["pointercancel", off]]) removeEventListener(t, f);
        if (!on) return;
        held = false;
        svg.classList.remove("held");
        // Thrown, it glides on.
        const [a, b] = [trail[0], trail.at(-1)], t = (b[0] - a[0]) / 1000;
        const v = t > 0.01 && performance.now() - b[0] < 60 ? { x: (b[1] - a[1]) / t, y: (b[2] - a[2]) / t } : null;
        if (v && Math.hypot(v.x, v.y) > 200) { drift = { to: { ...seen, x: seen.x + v.x * 0.12, y: seen.y + v.y * 0.12 }, speed: { ...v, k: 0 } }; kick(); }
        keep();
      };
      for (const [t, f] of [["pointermove", move], ["pointerup", off], ["pointercancel", off]]) addEventListener(t, f);
    });
  }

  // ---- Sliders ------------------------------------------------------------------------------------

  function sliders(list) {
    if (!list.length) { controls?.remove(); controls = null; return; }
    if (!controls) { controls = Object.assign(document.createElement("div"), { className: "stage-sliders" }); el.append(controls); slides(controls); }
    const had = new Map([...controls.children].map((c) => [c.dataset.name, c]));
    list.forEach((c, i) => {
      let row = had.get(c.name);
      had.delete(c.name);
      if (!row) {
        row = Object.assign(document.createElement("label"), { className: "stage-slider" });
        row.dataset.name = c.name;
        const name = row.appendChild(document.createElement("span")), input = row.appendChild(document.createElement("input")), value = row.appendChild(document.createElement("output"));
        name.className = "stage-name";
        input.type = "range";
        input.addEventListener("input", () => { state = { ...state, [c.name]: +input.value }; value.textContent = row.say(+input.value); lay(0); });
        input.addEventListener("pointerdown", () => { before = { ...state }; });
        input.addEventListener("change", () => { before = null; lay(TAKES.follow); keep(); });
        input.addEventListener("dblclick", () => { const { [c.name]: gone, ...rest } = state; state = rest; lay(TAKES.follow); keep(); });
        if (!still) row.classList.add("new");
      }
      const [name, input, value] = row.children;
      row.say = c.says ?? ((v) => String(+v.toFixed(4)));
      name.textContent = c.label ?? c.name;
      Object.assign(input, { min: c.min, max: c.max, step: c.step });
      if (+input.value !== c.value || !row.isConnected) { input.value = c.value; fill(input); }
      input.setAttribute("aria-label", c.label ?? c.name);
      value.textContent = row.say(c.value);
      if (controls.children[i] !== row) controls.insertBefore(row, controls.children[i] ?? null);
    });
    for (const gone of had.values()) gone.remove();
  }
  const watched = new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width);
    if (!w || w === width) return;
    const first = !width;
    width = w;
    lay(first ? TAKES.arrive : 0);
  });
  watched.observe(el);

  return {
    el: svg,
    show(next, whole = false, soon = false) { model = next; done = whole; lay(soon ? TAKES.follow : TAKES.glide); },
    lay: () => lay(0),
    says: () => out?.says ?? "",
    /** Whether all of it is in sight, at a size that can be read. */
    get fits() { return fit.inside !== false; },
    get state() { return state; },
    get view() { return moved() ? { ...seen } : null; },
    close() { watched.disconnect(); el.classList.remove("stage-aside"); cancelAnimationFrame(frame); clearTimeout(keeping); svg.remove(); controls?.remove(); },
  };
}
