// The columns of a volume (vNN.cols.bin, gzipped): what sorting, filtering and captions need, about 13 bytes per orbit. Used by the page and by
// tools/build_site.mjs. One typed array after the other; T is stored as steps from orbit to orbit, and 4-byte numbers byte by byte, which
// gzip likes. Names and symmetry axes are not stored: they follow from the numbers here.
export const FIELDS = [["T", 4], ["num", 4], ["L", 2], ["near", 2], ["len", 2], ["power", 2], ["rank", 2], ["n", 2], ["q", 2], ["p", 2], ["g", 2], ["h", 2], ["s", 2], ["flag", 1], ["method", 1], ["ref", 1], ["ax", 1]];
export const T_STEP = 1e-5, L_STEP = 1 / 16000, BLOCK = 64, METHODS = ["joining", "cutting", "symmetry", "continuation", "special start", "direct search", "strong potential"], SWAPS = ["", "12", "13", "23"], P0 = 32768;
// T: period / T_STEP; L: rounded up, so 0 means exactly 0; near: closest approach as nearCode; len, num: number of the root word; q: how often the shape repeats; p: turns in one period, plus P0; g, h: symmetry of the picture
// with and without exchange of bodies, 2 n + (1 with axes); s: stored states; flag: shared path 0-2 | stability 0-2 << 2 | free fall 16 | Euler 32 | very close passes 64
// method: one bit each; ax: exchange (SWAPS) on the upright axis | on the next one << 2
export const nearCode = d => Math.max(0, Math.min(65535, Math.round((4 - Math.log2(d)) * 1400))), nearValue = c => 2 ** (4 - c / 1400);

export function encode(c, sizes) {               // c: plain arrays of these fields; sizes: bytes of every block of the full-digit file
  const n = c.T.length, out = [];
  const put = (a, b) => { const u = new Uint8Array(n * b); for (let i = 0; i < n; i++) for (let k = 0; k < b; k++) u[b === 4 ? k * n + i : i * b + k] = a[i] / 2 ** (8 * k) & 255; out.push(u); };
  for (const [f, b] of FIELDS) { const a = f === "T" ? c.T.map((t, i) => i ? t - c.T[i - 1] : t) : c[f]; for (const v of a) if (!(Number.isInteger(v) && v >= 0 && v < 2 ** (8 * b))) throw Error(`column ${f}: ${v} does not fit`); put(a, b); }
  const z = new Uint8Array(4 * sizes.length); new Uint32Array(z.buffer).set(sizes); out.push(z);
  const all = new Uint8Array(out.reduce((a, u) => a + u.length, 0)); let p = 0; for (const u of out) { all.set(u, p); p += u.length; } return all;
}
/** into the page-long arrays C at place `at`; returns the block sizes */
export function decode(u, n, C, at) {
  let p = 0; for (const [f, b] of FIELDS) { const d = C[f]; if (b === 4) for (let i = 0; i < n; i++) d[at + i] = u[p + i] + u[p + n + i] * 256 + u[p + 2 * n + i] * 65536 + u[p + 3 * n + i] * 16777216; else if (b === 2) for (let i = 0; i < n; i++) d[at + i] = u[p + 2 * i] | u[p + 2 * i + 1] << 8; else d.set(u.subarray(p, p + n), at); p += n * b; }
  for (let i = 1; i < n; i++) C.T[at + i] += C.T[at + i - 1];
  return new Uint32Array(Uint8Array.from(u.subarray(p)).buffer);
}
export const columns = N => Object.fromEntries(FIELDS.map(([f, b]) => [f, new (b === 4 ? Uint32Array : b === 2 ? Uint16Array : Uint8Array)(N)]));

/** all axes of the picture: [degrees, exchanged bodies]; the first one is upright, the others follow at equal distances */
export function axes(g, ax) {
  if (!(g & 1)) return []; const n = g >> 1, P = { "": [0, 1, 2], 12: [1, 0, 2], 13: [2, 1, 0], 23: [0, 2, 1] }, a = P[SWAPS[ax & 3]], b = P[SWAPS[ax >> 2 & 3]], out = []; let p = a;
  const turn = [0, 1, 2].map(i => b[a[i]]); for (let k = 0; k < n; k++) { out.push([(90 + k * 180 / n) % 180, Object.keys(P).find(s => P[s].every((v, i) => v === p[i])) ?? "?"]); p = p.map((_, i) => turn[p[i]]); } return out;
}
export const group = g => (g & 1 ? "D" : "C") + (g >> 1), code = s => 2 * +s.slice(1) + (s[0] === "D");
export const nameOf = (C, i) => `${C.len[i] ? C.len[i] + "." + C.num[i] : "0"}p${C.power[i]}-${group(C.g[i])}${["", "s", "c"][C.flag[i] & 3]}-${C.n[i]}${C.rank[i] ? "-" + C.rank[i] : ""}`;

// names.bin: finds an orbit by its name with two small downloads: 2^bits + 1 positions, then for every orbit its number and a second hash, in order of the first hash
export const hash = (s, h) => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; }, H1 = 2166136261, H2 = 84696351;
