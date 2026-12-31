// The page's data, one volume at a time. usage: node build_site.mjs ROWS_DIR REFERENCES.csv [K/N] [OUT_DIR]
//   ROWS_DIR/rows_NN.jsonl.gz (release.py) -> OUT_DIR (site/data):
//   vNN.cols.bin  one volume (up to 100,000 orbits by period): the columns for sorting, filtering and captions (site/columns.js)
//   vNN.draw.bin  drawings, 64 bit numbers: for every orbit its display angle, then 7 per stored state: syzygies until the next one, u, v, u'x, u'y, v'x, v'y
//   vNN.full.bin  one line per orbit with all digits, gzipped in blocks of 64 orbits; the page reads only the block it needs
//   names.bin     from a name to the orbit; index.json: how many orbits, volumes, references, orbits for the cover; both written when all volumes are there
// A volume that is newer than its rows is kept, so an interrupted build goes on where it stopped (after a change here: delete site/data).
// K/N: only every N-th volume, starting with the K-th, for N processes side by side.
import fs from "fs"; import path from "path"; import zlib from "zlib"; import readline from "readline"; import { fileURLToPath } from "url"; import { fit } from "./pack.mjs"; import { NEAR } from "../site/orbit.js";
import { encode, decode, columns, axes, code, group, nameOf, nearCode, hash, H1, H2, BLOCK, METHODS, SWAPS, T_STEP, L_STEP, P0, FIELDS } from "../site/columns.js";
const [, , dir, refFile, share = "1/1", outDir] = process.argv, [K, N] = share.split("/").map(Number), out = outDir || path.join(path.dirname(fileURLToPath(import.meta.url)), "../site/data");
const names = fs.readdirSync(dir).map(f => /^rows_(\d+)\.jsonl\.gz$/.exec(f)?.[1]).filter(Boolean).sort(), time = f => fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0, done = n => time(`${out}/v${n}.cols.bin`) >= time(`${dir}/rows_${n}.jsonl.gz`);
const COVER = ["4.4p7-D7c-42", "6.19p3-D3s-30", "4.3p3-D3s-18", "4.4p5-D2c-30", "4.4p5-D5c-30", "20.3934p1-D1c-30", "4.3p5-D5s-30-1", "4.4p4-D4c-24"], KEY = "4.4p1-D2c-6", WIDTH = FIELDS.reduce((a, f) => a + f[1], 0); fs.mkdirSync(out, { recursive: true });

async function volume(n) {
  const v = `${out}/v${n}`, c = {}, put = (k, x) => (c[k] = c[k] || []).push(x), num = [], bad = [], ids = [], given = [], sizes = [], full = fs.openSync(v + ".full.part", "w"); let block = [], worst = 0, tight = 0, states = 0;
  const flush = () => { if (!block.length) return; const b = zlib.gzipSync(block.join("\n"), { level: 9 }); fs.writeSync(full, b); sizes.push(b.length); block = []; };
  for await (const l of readline.createInterface({ input: fs.createReadStream(`${dir}/rows_${n}.jsonl.gz`).pipe(zlib.createGunzip()), crlfDelay: Infinity })) {
    if (!l) continue; const o = JSON.parse(l), p = fit(o), [, len, no, power, , , , rank] = /^(?:0|(\d+)\.(\d+))p(\d+)-([CD]\d+)([sc]?)-(\d+)(?:-(\d+))?$/.exec(o.id); worst = Math.max(worst, p.err); tight += p.tries > 1; if (!(p.err < 1e-2)) bad.push([o.id, o.closest_approach, p.err]);
    num.push(o.draw.psi); for (let k = 0; k < p.skip.length; k++) num.push(p.skip[k], ...p.x.slice(6 * k, 6 * k + 6)); states += p.skip.length;
    const A = o.draw.axes.map(([a, s]) => [((a - 90) % 180 + 180.005) % 180, s]).sort((a, b) => a[0] - b[0]), L = Math.ceil(+o.angular_momentum / L_STEP), m = (o.method || "").split("; ").filter(Boolean).map(m => METHODS.indexOf(m)); if (m.includes(-1)) throw Error("unknown method: " + o.method);
    put("T", Math.round(+o.period / T_STEP)); put("num", +(no || 0)); put("L", L); put("near", nearCode(o.closest_approach)); put("len", +(len || 0)); put("power", +power); put("rank", +(rank || 0)); put("n", o.syzygies); put("q", o.shape_periods); put("p", o.rotation + P0); put("g", code(o.symmetry)); put("h", code(o.symmetry_bodies)); put("s", p.skip.length);
    put("flag", { none: 0, semi: 1, full: 2 }[o.choreography] | { unstable: 0, stable: 1, marginal: 2 }[o.stability] << 2 | o.free_fall << 4 | o.euler_start << 5 | (o.closest_approach < NEAR) << 6); put("method", m.reduce((a, k) => a | 1 << k, 0)); put("ref", +o.reference || 0); put("ax", A.length ? SWAPS.indexOf(A[0][1]) | SWAPS.indexOf(A[1 % A.length][1]) << 2 : 0);
    ids.push(o.id); given.push(A); delete o.draw; block.push(JSON.stringify(o)); if (block.length === BLOCK) flush();
  }
  flush(); fs.closeSync(full); fs.renameSync(v + ".full.part", v + ".full.bin"); fs.writeFileSync(v + ".draw.bin", Buffer.from(Float64Array.from(num).buffer));
  const u = encode(c, sizes), C = columns(ids.length); decode(u, ids.length, C, 0);                         // read back: names and axes must follow from the numbers
  ids.forEach((id, i) => { const a = axes(C.g[i], C.ax[i]).map(([x, s]) => [(x + 90) % 180, s]), b = given[i]; if (nameOf(C, i) !== id || C.T[i] !== c.T[i] || a.length !== b.length || a.some(([x, s], k) => s !== b[k][1] || Math.abs(x - b[k][0]) > .03)) throw Error(`${id} is not the same after packing: ${nameOf(C, i)} ${JSON.stringify([a, b]).slice(0, 300)}`); });
  fs.writeFileSync(v + ".cols.bin", zlib.gzipSync(u, { level: 9 }));
  console.log(`v${n}: ${ids.length} orbits, ${(states / ids.length).toFixed(2)} states each, ${tight} needed more states; worst difference of a drawing from the exact period or state ${worst.toExponential(1)}; above 0.01: ${bad.length}`); for (const b of bad.slice(0, 20)) console.log("  ", ...b);
}
for (const [i, n] of names.entries()) if (i % N === K - 1 && !done(n)) await volume(n);
if (names.every(done)) {
  const refs = fs.readFileSync(refFile, "utf8").trim().split(/\r?\n/).slice(1).map(l => [...l.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map(m => m[1].replace(/^"|"$/g, "").replace(/""/g, '"')).slice(0, 4)); if (refs.some((r, i) => +r[0] !== i + 1)) throw Error("references are not numbered 1, 2, 3 …");
  const volumes = [], h1 = [], h2 = [], cited = refs.map(() => 0), found = new Map(); let all = 0, spare = null;
  for (const n of names) {
    const u = zlib.gunzipSync(fs.readFileSync(`${out}/v${n}.cols.bin`));
    const count = countOf(u), C = columns(count); decode(u, count, C, 0); let at = 0;
    for (let i = 0; i < count; i++) {
      const id = nameOf(C, i), look = () => { const f = fs.openSync(`${out}/v${n}.draw.bin`, "r"), b = Buffer.alloc(8 + 56 * C.s[i]); fs.readSync(f, b, 0, b.length, 8 * at); fs.closeSync(f); const x = new Float64Array(b.buffer, b.byteOffset, 1 + 7 * C.s[i]), skip = [], X = []; for (let k = 0; k < C.s[i]; k++) { skip.push(x[1 + 7 * k]); X.push(...x.subarray(2 + 7 * k, 8 + 7 * k)); } return { id, n: C.n[i], q: C.q[i], psi: x[0], near: C.flag[i] & 64 ? 0 : 1, share: [1, 1.5, 3][C.flag[i] & 3], skip, x: X }; };
      if (C.ref[i]) cited[C.ref[i] - 1]++; h1.push(hash(id, H1)); h2.push(hash(id, H2)); if (id === KEY || COVER.includes(id)) found.set(id, look()); if (!spare && (C.flag[i] & 3) === 2 && C.g[i] & 1 && C.n[i] < 40 && C.near[i] < nearCode(.3)) spare = look(); at += 1 + 7 * C.s[i];
    }
    volumes.push([`v${n}`, count, +(C.T[0] * T_STEP).toFixed(2), +(C.T[count - 1] * T_STEP).toFixed(2)]); all += count;
  }
  const bits = Math.ceil(Math.log2(all)), size = 2 ** bits, start = new Uint32Array(size + 1), list = new Uint32Array(2 * all), b = h => h >>> 32 - bits; for (const h of h1) start[b(h) + 1]++; for (let i = 0; i < size; i++) start[i + 1] += start[i];
  const next = start.slice(); h1.forEach((h, i) => { const k = next[b(h)]++; list[2 * k] = i; list[2 * k + 1] = h2[i]; }); fs.writeFileSync(out + "/names.bin", Buffer.concat([Buffer.from(start.buffer), Buffer.from(list.buffer)]));
  const cover = COVER.map(n => found.get(n)).filter(Boolean); fs.writeFileSync(out + "/index.json", JSON.stringify({ orbits: all, bits, volumes, references: refs.map((r, i) => [...r.slice(1), cited[i]]), cover: cover.length ? cover : [spare], key: found.get(KEY) || spare }));
  let sum = 0; for (const f of fs.readdirSync(out)) { const s = fs.statSync(out + "/" + f).size; sum += s; console.log(f, (s / 1e6).toFixed(2), "MB"); } console.log("together", (sum / 1e6).toFixed(1), "MB,", all, "orbits");
}
/** orbits in a file of columns: WIDTH bytes each, and 4 for every started block */
function countOf(u) { const n = Math.round(u.length / (WIDTH + 4 / BLOCK)); for (let k = Math.max(0, n - 2); k < n + 3; k++) if (k * WIDTH + 4 * Math.ceil(k / BLOCK) === u.length) return k; throw Error("columns have a wrong length"); }
