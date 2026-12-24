// Which stored states does a drawing need? As few as possible: each one is followed until it has drifted by TOL from the list, then the
// next one is taken. x: all states of one shape period (6 numbers each); near: closest approach, which decides how the page will calculate it.
import { runner, flat, trace } from "../site/orbit.js";
export function pack(x, near, TOL = 1e-4) {
  const run = runner(near);
  const N = x.length / 6, skip = [], out = []; let j = 0, bad = 0;
  while (j < N) {
    const at = x.slice(6 * j, 6 * j + 6); let cur = at, m = 0;
    while (j + m < N) {
      const n = 6 * ((j + m + 1) % N), f = flat(run(cur, 1, 4, () => {}).s, [x[n], x[n + 1]]).slice(1), d = Math.max(...f.map((a, i) => Math.abs(a - x[n + i]) / (1 + Math.abs(a))));
      if (!(d < TOL)) { if (!m) { bad = Math.max(bad, d); m = 1; } break; }
      cur = f; m++;
    }
    skip.push(m); out.push(...at); j += m;
  }
  return { skip, x: out, bad };
}
/** as pack, but looks at the finished drawing (rows.jsonl line o) and keeps more states until it ends where it should; err: its largest error */
export function fit(o) {
  const x = o.draw.x, near = o.closest_approach; let best = null, tries = 0;
  for (const tol of [1e-4, 1e-5, 1e-6, 1e-7, 0]) {
    const p = pack(x, near, tol), t = trace({ q: o.shape_periods, psi: o.draw.psi, near, ...p }, 2), e = Math.max(Math.abs(t.T - o.period), t.miss); p.err = e === e ? e : Infinity; tries++;
    if (!best || p.err < best.err) best = p; if (best.err < 2e-3) break;
  }
  best.tries = tries; return best;
}
