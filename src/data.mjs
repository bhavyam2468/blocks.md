// Live data for blocks that ask for it. The page decides, not the block: nothing is asked for unless you let it, only
// over https, without cookies, and the answer has to be JSON of a sensible size.
//
//   fresh({ name: url }, allow) -> { name: value } or null
//     allow    true: anywhere; ["api.open-meteo.com"]: only there; (url) => true or false

const MOST = 400_000, KEEP_MS = 5 * 60_000, PATIENCE_MS = 8000;
const kept = new Map();
export const may = (url, allow) => {
  let to;
  try { to = new URL(url); } catch { return false; }
  if (to.protocol !== "https:" || to.username || /^(localhost|127\.|10\.|192\.168\.|\[)/.test(to.hostname)) return false;
  return allow === true || (Array.isArray(allow) && allow.includes(to.hostname)) || (typeof allow === "function" && allow(url) === true);
};
async function one(url) {
  const had = kept.get(url);
  if (had && Date.now() - had.at < KEEP_MS) return had.value;
  const res = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(PATIENCE_MS) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} said ${res.status}`);
  const text = await res.text();
  if (text.length > MOST) throw new Error("That's too much data for a block.");
  const value = JSON.parse(text);
  kept.set(url, { at: Date.now(), value });
  return value;
}
export async function fresh(to, allow) {
  if (!Object.values(to).every((url) => may(url, allow))) return null;
  try { return Object.fromEntries(await Promise.all(Object.entries(to).map(async ([name, url]) => [name, await one(url)]))); } catch { return null; }
}
