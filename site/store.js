// The catalogue's files. A volume holds up to 100,000 orbits in order of period. Its columns come when they are needed: the first volume at once, the
// others when somebody scrolls there, filters or sorts. Drawings and full digits come only for the orbits that are looked at, as parts of larger files
// (HTTP range requests; a server without them sends the file once).
import { columns, decode, nameOf, hash, H1, H2, BLOCK } from "./columns.js";
const V = new URL(import.meta.url).search, get = (url, o) => fetch(url + V, o);                    // V: ?v=… of this release (tools/stamp.mjs), nothing on your own computer
const whole = new Map(), base = new URLSearchParams(location.search).get("data") || "data";      // ?data=: another folder, for tests
async function part(url, a, b) {
  if (whole.has(url)) return (await whole.get(url)).slice(a, b);
  const r = await get(url, { headers: { Range: `bytes=${a}-${b - 1}` } }); if (!r.ok) throw Error(`${url}: ${r.status}`);
  if (r.status === 206) return r.arrayBuffer();
  const all = r.arrayBuffer(); whole.set(url, all); return (await all).slice(a, b);
}
const unzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip")));
export const index = await (await get(`${base}/index.json`)).json(), N = index.orbits, C = columns(N);
const vols = []; { let at = 0; for (const [name, n, t0, t1] of index.volumes) { vols.push({ name, n, at, t0, t1, ready: false }); at += n; } }
export const volumes = vols, volOf = i => { let k = 0; while (k < vols.length - 1 && i >= vols[k + 1].at) k++; return vols[k]; }, have = i => volOf(i).ready;
export function load(v) {
  return v.loading ||= (async () => {
    const r = await get(`${base}/${v.name}.cols.bin`); if (!r.ok) throw Error(`${v.name}: ${r.status}`);
    const u = new Uint8Array(await unzip(await r.arrayBuffer()).arrayBuffer()), sizes = decode(u, v.n, C, v.at); v.pages = new Map(); v.blocks = new Map();
    v.z = [0]; for (const s of sizes) v.z.push(v.z.at(-1) + s);
    v.d = [0]; for (let i = 0, p = 0; i < v.n; i++) { p += 1 + 7 * C.s[v.at + i]; if ((i + 1) % BLOCK === 0 || i === v.n - 1) v.d.push(p); }      // where 64 neighbours start among the drawings
    v.ready = true;
  })().catch(e => { v.loading = null; throw e; });
}
/** all volumes, two at a time; each() after every one that came */
export async function loadAll(each) { const todo = vols.filter(v => !v.ready); await Promise.all([0, 1].map(async () => { for (let v; v = todo.shift();) { await load(v); each?.(); } })); }
const kept = (map, k, max, make) => { if (!map.has(k)) { const p = make(); map.set(k, p); p.catch(() => map.delete(k)); if (map.size > max) map.delete(map.keys().next().value); } return map.get(k); };
export async function orbit(i) {
  const v = volOf(i); await load(v); const k = i - v.at, g = Math.floor(k / BLOCK), f = await kept(v.pages, g, 40, () => part(`${base}/${v.name}.draw.bin`, v.d[g] * 8, v.d[g + 1] * 8).then(b => new Float64Array(b)));
  let p = 0; for (let j = g * BLOCK; j < k; j++) p += 1 + 7 * C.s[v.at + j]; const psi = f[p++], skip = [], x = []; for (let s = 0; s < C.s[i]; s++, p += 7) { skip.push(f[p]); x.push(...f.subarray(p + 1, p + 7)); }
  return { q: C.q[i], psi, near: C.flag[i] & 64 ? 0 : 1, share: [1, 1.5, 3][C.flag[i] & 3], skip, x };
}
export async function full(i) {
  const v = volOf(i); await load(v); const k = i - v.at, g = Math.floor(k / BLOCK);
  return JSON.parse((await kept(v.blocks, g, 20, () => part(`${base}/${v.name}.full.bin`, v.z[g], v.z[g + 1]).then(b => unzip(b).text()).then(t => t.split("\n"))))[k % BLOCK]);
}
export const name = i => nameOf(C, i);
/** number of the orbit with this name, or -1 */
export async function find(id) {
  const b = hash(id, H1) >>> 32 - index.bits, [p, q] = new Uint32Array(await part(`${base}/names.bin`, 4 * b, 4 * b + 8)); if (p === q) return -1;
  const at = 4 * (2 ** index.bits + 1), l = new Uint32Array(await part(`${base}/names.bin`, at + 8 * p, at + 8 * q)), h = hash(id, H2);
  for (let k = 0; k < l.length; k += 2) if (l[k + 1] === h) { await load(volOf(l[k])); if (name(l[k]) === id) return l[k]; } return -1;
}
