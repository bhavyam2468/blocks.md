// The app's slider: a thin line, filled as far as it's set, that swells under your hand (touch.css). It has
// no knob, so there's nothing to aim for: take it anywhere and it moves as far as your hand does, without
// jumping. A click takes it there. Pulled past its end it gives a little, then lets go.
//
//   slides(root)      every input[type=range] in there, now and later, is one of these. The input stays what
//                     it is: its keys, its label, its input and change events
//   fill(input)       it was set by something else
//
// Used by the stage and, sent into it as text, by the sealed frame apps run in: it imports nothing.

const CLICK_PX = 3, GIVE = 0.05, GIVE_OVER = 160, GLIDE_MS = 240;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const ends = (el) => [Number(el.min || 0), Number(el.max || 100)];
const put = (el, name, value) => el.attributeStyleMap.set(name, value);
const share = (el) => { const [a, b] = ends(el); return (el.value - a) / (b - a || 1); };
const say = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true, composed: true }));

export function fill(el, at = share(el)) { put(el, "--at", `${(Math.min(1, Math.max(0, at)) * 100).toFixed(2)}%`); }

function set(el, at) {
  const [a, b] = ends(el), was = el.value;
  el.value = a + at * (b - a); // the browser puts it on the nearest step
  if (el.value !== was) say(el, "input");
}
/** From where the line ends now to where it's set. */
const gliding = new WeakMap();
function glide(el, from, to, each, then) {
  const start = performance.now(), mine = {};
  gliding.set(el, mine);
  const step = (now) => {
    if (gliding.get(el) !== mine) return;
    const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / GLIDE_MS)), e = 1 - (1 - t) ** 3;
    each(from + (to - from) * e);
    if (t < 1) requestAnimationFrame(step); else { gliding.delete(el); then?.(); }
  };
  requestAnimationFrame(step);
}

export function slides(root) {
  root.addEventListener("pointerdown", (e) => {
    const el = e.composedPath()[0];
    if (e.button !== 0 || !el.matches?.('input[type="range"]') || el.disabled) return;
    e.preventDefault(); // the browser's own would jump to the pointer
    el.focus({ preventScroll: true });
    gliding.delete(el);
    el.setPointerCapture(e.pointerId);
    el.toggleAttribute("data-held", true);
    const { left, width } = el.getBoundingClientRect(), from = share(el), was = el.value;
    let at = from, moved = false;
    const move = (ev) => {
      if (!moved && Math.abs(ev.clientX - e.clientX) < CLICK_PX) return;
      moved = true;
      at = from + (ev.clientX - e.clientX) / width;
      const over = at < 0 ? at * width : at > 1 ? (at - 1) * width : 0;
      put(el, "--pull", (GIVE * (1 - 1 / (1 + Math.abs(over) / GIVE_OVER))).toFixed(4));
      put(el, "--from", over < 0 ? "100%" : "0%");
      set(el, Math.min(1, Math.max(0, at)));
      fill(el, at); // the line goes with the hand, the number with the steps
    };
    const off = (ev) => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", off);
      el.removeEventListener("pointercancel", off);
      el.toggleAttribute("data-held", false);
      put(el, "--pull", "0");
      const done = () => { fill(el); if (el.value !== was) say(el, "change"); };
      if (moved || ev.type === "pointercancel") return glide(el, Math.min(1, Math.max(0, at)), share(el), (v) => fill(el, v), done);
      const to = Math.min(1, Math.max(0, (ev.clientX - left) / width));
      glide(el, from, to, (v) => { set(el, v); fill(el, v); }, done);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", off);
    el.addEventListener("pointercancel", off);
  });
  // By the keys, or by anything else that says so.
  root.addEventListener("input", (e) => { const el = e.composedPath()[0]; if (el.matches?.('input[type="range"]') && !el.hasAttribute("data-held") && !gliding.has(el)) fill(el); });
}
