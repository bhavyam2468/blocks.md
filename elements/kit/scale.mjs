// Numbers along an axis: round steps for its marks, and how a number is written.
//
//   nice(value, up)              the round number at or above it (or below)
//   ticks(min, max, about)       round values between the two, around `about` of them -> { step, at: [...] }
//   say(value, step)             as people write it: 1,200  3.5  −2  4.2M; `step` says how fine it has to be

const STEPS = [1, 2, 2.5, 5, 10];

export function stepFor(span, about) {
  const rough = span / Math.max(1, about), ten = 10 ** Math.floor(Math.log10(rough || 1));
  return STEPS.find((s) => s * ten >= rough * 0.999) * ten;
}

export function nice(value, up = true) {
  if (!value) return 0;
  const size = Math.abs(value), ten = 10 ** Math.floor(Math.log10(size)), more = up === value > 0;
  const all = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((n) => n * ten);
  return Math.sign(value) * (more ? all.find((n) => n >= size * 0.9999) ?? size : all.findLast((n) => n <= size * 1.0001) ?? size);
}

export function ticks(min, max, about = 5) {
  if (!(max > min)) return { step: 1, at: [min] };
  const step = stepFor(max - min, about), at = [];
  for (let i = Math.ceil(min / step - 1e-6); i * step <= max + step * 1e-6; i++) at.push(+(i * step).toPrecision(12));
  return { step, at };
}

const SHORT = [[1e12, "T"], [1e9, "B"], [1e6, "M"]];
export function say(value, step = 0) {
  if (!Number.isFinite(value)) return "";
  const size = Math.abs(value), short = SHORT.find(([n]) => Math.max(size, step) >= n && size >= n);
  const by = short?.[0] ?? 1, fine = step ? Math.max(0, -Math.floor(Math.log10(step / by) + 1e-9)) : null;
  // A step of 2.5 needs one decimal more than its size says.
  const places = fine === null ? undefined : Math.min(6, fine + (step && +(step / by * 10 ** fine).toFixed(6) % 1 ? 1 : 0));
  if (size && (size < 1e-4 || size >= 1e15)) return value.toExponential(1).replace("e", "×10^").replace("+", "");
  const text = (size / by).toLocaleString("en-US", places === undefined ? { maximumFractionDigits: size / by < 1 ? 4 : 2 } : { minimumFractionDigits: 0, maximumFractionDigits: places });
  return `${value < 0 && +text.replace(/,/g, "") ? "−" : ""}${text}${short?.[1] ?? ""}`;
}
