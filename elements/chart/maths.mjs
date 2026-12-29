// Python's math module, as much of it as sums in a document need.

/** The error function, to about 1e-12 (Numerical Recipes, erfccheb). */
const C = [-1.3026537197817094, 6.4196979235649026e-1, 1.9476473204185836e-2, -9.561514786808631e-3, -9.46595344482036e-4, 3.66839497852761e-4, 4.2523324806907e-5, -2.0278578112534e-5, -1.624290004647e-6, 1.303655835580e-6, 1.5626441722e-8, -8.5238095915e-8, 6.529054439e-9, 5.059343495e-9, -9.91364156e-10, -2.27365122e-10, 9.6467911e-11, 2.394038e-12, -6.886027e-12, 8.94487e-13, 3.13092e-13, -1.12708e-13, 3.81e-16, 7.106e-15];
function erfc(x) {
  const z = Math.abs(x), t = 2 / (2 + z), ty = 4 * t - 2;
  let d = 0, dd = 0;
  for (let j = C.length - 1; j > 0; j--) [d, dd] = [ty * d - dd + C[j], d];
  const v = t * Math.exp(-z * z + 0.5 * (C[0] + ty * d) - dd);
  return x >= 0 ? v : 2 - v;
}
const factorial = ([n]) => { let f = 1; for (let i = 2; i <= n && i < 171; i++) f *= i; return f; };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const ONE = ["sqrt", "exp", "expm1", "sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh", "floor", "ceil", "trunc", "log10", "log2", "log1p", "cbrt"];
const all = {
  pi: Math.PI, e: Math.E, tau: 2 * Math.PI, inf: Infinity,
  ...Object.fromEntries(ONE.map((n) => [n, ([x]) => Math[n](x)])),
  erf: ([x]) => (x === 0 ? 0 : 1 - erfc(x)), erfc: ([x]) => erfc(x), fabs: ([x]) => Math.abs(x),
  atan2: ([a, b]) => Math.atan2(a, b), hypot: (a) => Math.hypot(...a), log: ([x, b]) => (b ? Math.log(x) / Math.log(b) : Math.log(x)), pow: ([a, b]) => a ** b, fmod: ([a, b]) => a % b, copysign: ([a, b]) => Math.abs(a) * (b < 0 ? -1 : 1),
  radians: ([d]) => (d * Math.PI) / 180, degrees: ([r]) => (r * 180) / Math.PI, isqrt: ([n]) => Math.floor(Math.sqrt(n)), dist: ([a, b]) => Math.hypot(...a.map((x, i) => x - b[i])), prod: ([l]) => [...l].reduce((a, b) => a * b, 1),
  gcd: (n) => n.reduce(gcd), lcm: (n) => n.reduce((a, b) => (a && b ? Math.abs(a * b) / gcd(a, b) : 0)), factorial, perm: ([n, k]) => factorial([n]) / factorial([n - k]), comb: ([n, k]) => { if (k > n) return 0; let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); },
  isclose: ([a, b], kw = {}) => Math.abs(a - b) <= Math.max((kw.rel_tol ?? 1e-9) * Math.max(Math.abs(a), Math.abs(b)), kw.abs_tol ?? 0), isfinite: ([x]) => Number.isFinite(x), isnan: ([x]) => Number.isNaN(x), isinf: ([x]) => Math.abs(x) === Infinity,
};
export const math = () => ({ name: "math", keys: () => Object.keys(all), get: (n) => all[n] });
