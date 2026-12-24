// Filtering and sorting of all orbits by their columns. A choice F becomes a list of orbit numbers.
import { C, N, name, volumes } from "./store.js"; import { nearCode, P0 } from "./columns.js";
export const NONE = { name: "", L: "", path: "", stab: "", ref: "", max: "", near: "", p: [], q: [], sym: [], symx: [], refs: [], method: 0 }, fresh = () => ({ ...NONE, p: [], q: [], sym: [], symx: [], refs: [] });      // p: -5 .. 5, the ends stand for all beyond; q: 1 .. 11 in the same way
/** Every orbit has two symmetries: F.sym chooses by the one where every body keeps its own path (column h), F.symx by the one with exchange of bodies (column g).
 *  Each is C or D (k = 0, 1) with a number n (11 stands for 11 and more), as one number n - 1 + 11 k. Within a list any will do; both lists must hold.
 *  The letter C alone means "turns, no axes", so it starts at C2; C1, no symmetry, is chosen by its number.
 *  C1 with exchange (v = 0, x = 1) only says that there is no symmetry at all; it is not offered */
export const symName = v => `${v > 10 ? "D" : "C"}${v % 11 === 10 ? "11+" : v % 11 + 1}`;
/** all symmetries of one letter (-1: both) and one number (0: every); and back from a list, null if it is no such set */
export function symSet(k, n, x) { if (k < 0 && !n) return []; const r = []; for (let v = x || +(k === 0 && !n); v < 22; v++) if ((k < 0 || +(v > 10) === k) && (!n || v % 11 + 1 === n)) r.push(v); return r; }
export function symRead(list, x) { if (!list.length) return { k: -1, n: 0 }; const t = [...list].sort((a, b) => a - b).join(); for (const k of [0, 1, -1]) for (let n = 0; n < 12; n++) if (symSet(k, n, x).join() === t) return { k, n }; return null; }
/** how many kinds of filter are on */
export const active = F => ["name", "L", "path", "stab", "ref", "max", "near"].filter(k => F[k] !== "").length + (F.sym.length ? 1 : 0) + (F.symx.length ? 1 : 0) + (F.refs.length ? 1 : 0) + (F.p.length || F.q.length ? 1 : 0) + (F.method ? 1 : 0);
export function tests(F) {
  const t = [], { L, flag, ref, n, near, p, q, g, h, method } = C;
  if (F.L !== "") t.push(F.L === "0" ? i => L[i] === 0 : i => L[i] > 0);
  if (F.path !== "") { const v = +F.path; t.push(i => (flag[i] & 3) === v); }
  if (F.stab !== "") { const v = +F.stab; t.push(i => (flag[i] >> 2 & 3) === v); }
  if (F.ref !== "") t.push(F.ref === "known" ? i => ref[i] > 0 : i => ref[i] === 0);
  if (+F.max > 0) { const v = +F.max; t.push(i => n[i] <= v); }
  if (+F.near > 0) { const v = nearCode(+F.near); t.push(i => near[i] <= v); }
  for (const [list, col] of [[F.sym, h], [F.symx, g]]) if (list.length) { const ok = new Uint8Array(22); for (const v of list) ok[v] = 1; t.push(i => ok[Math.min(col[i] >> 1, 11) - 1 + 11 * (col[i] & 1)] === 1); }
  if (F.p.length) { const ok = new Uint8Array(11); for (const v of F.p) ok[v + 5] = 1; t.push(i => ok[Math.max(0, Math.min(10, p[i] - P0 + 5))] === 1); }
  if (F.q.length) { const ok = new Uint8Array(12); for (const v of F.q) ok[v] = 1; t.push(i => ok[Math.min(q[i], 11)] === 1); }
  if (F.refs.length) { const ok = new Uint8Array(256); for (const v of F.refs) ok[v] = 1; t.push(i => ok[ref[i]] === 1); }
  if (F.method) t.push(i => (method[i] & F.method) !== 0);
  const s = F.name.trim().toLowerCase().replace(/−/g, "-"); if (s) t.push(i => name(i).toLowerCase().includes(s));
  return t;
}
let mix = null; export const shuffle = () => mix = Uint16Array.from({ length: N }, () => Math.random() * 65536);
/** numbers of the orbits that pass, of the volumes that are there */
export function select(F, order, down) {
  const t = tests(F), m = t.length, out = new Uint32Array(N); let k = 0;
  for (const v of volumes) if (v.ready) next: for (let i = v.at; i < v.at + v.n; i++) { for (let j = 0; j < m; j++) if (!t[j](i)) continue next; out[k++] = i; }
  let r = out.subarray(0, k);
  if (order !== "T") {                           // counting sort: one pass, however many orbits; equal ones stay in order of period
    const key = order === "mix" ? mix || shuffle() : C[order], flip = order === "near" ? 65535 : 0, at = new Uint32Array(65537); for (const i of r) at[(key[i] ^ flip) + 1]++; for (let j = 0; j < 65536; j++) at[j + 1] += at[j];
    const s = new Uint32Array(k); for (const i of r) s[at[key[i] ^ flip]++] = i; r = s;
  }
  return down ? r.slice().reverse() : r.slice();
}
