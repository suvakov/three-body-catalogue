// Orbits from their stored states. Used by the page, by its drawing worker and by tools/ (node).
//
// Jacobi vectors u = (r1 - r2)/√2, v = (r1 + r2 - 2 r3)/√6; masses 1, G = 1, energy -1.
// Stored: states (u, v, u'x, u'y, v'x, v'y) at some collinear moments ("syzygies"), turned so that the bodies lie on the x axis, and
// how many syzygies later the next stored state comes. The motion between them is calculated here with Taylor series, so a drawing
// costs a few numbers instead of thousands of points, and it is as sharp as the screen.
const S2 = Math.SQRT2, S6 = Math.sqrt(6), C32 = Math.sqrt(1.5), ORD = 18, W = ORD + 3;
const PAIR = [[S2, 0], [1 / S2, C32], [-1 / S2, C32]];
const Y = Array.from({ length: 4 }, () => new Float64Array(W));                                  // series of ux uy vx vy
const DX = PAIR.map(() => new Float64Array(W)), DY = PAIR.map(() => new Float64Array(W)), R2 = PAIR.map(() => new Float64Array(W)), PW = PAIR.map(() => new Float64Array(W));

/** series of the motion around state s = [ux uy vx vy ux' uy' vx' vy'] into Y; returns a safe step */
function series(s) {
  for (let i = 0; i < 4; i++) { Y[i][0] = s[i]; Y[i][1] = s[i + 4]; }
  for (let n = 0; n <= ORD - 2; n++) {
    let a0 = 0, a1 = 0, a2 = 0, a3 = 0;
    for (let k = 0; k < 3; k++) {
      const al = PAIR[k][0], be = PAIR[k][1], dx = DX[k], dy = DY[k], r = R2[k], w = PW[k];
      dx[n] = al * Y[0][n] + be * Y[2][n]; dy[n] = al * Y[1][n] + be * Y[3][n];
      let q = 0; for (let j = 0; j <= n; j++) q += dx[j] * dx[n - j] + dy[j] * dy[n - j]; r[n] = q;
      if (n === 0) w[0] = Math.pow(q, -1.5);
      else { let z = 0; for (let j = 1; j <= n; j++) z += (-1.5 * j - (n - j)) * r[j] * w[n - j]; w[n] = z / (n * r[0]); }
      let fx = 0, fy = 0; for (let j = 0; j <= n; j++) { fx += w[j] * dx[n - j]; fy += w[j] * dy[n - j]; }
      a0 -= al * fx; a1 -= al * fy; a2 -= be * fx; a3 -= be * fy;
    }
    const d = (n + 1) * (n + 2); Y[0][n + 2] = a0 / d; Y[1][n + 2] = a1 / d; Y[2][n + 2] = a2 / d; Y[3][n + 2] = a3 / d;
  }
  let a = 0, b = 0; for (let i = 0; i < 4; i++) { a = Math.max(a, Math.abs(Y[i][ORD])); b = Math.max(b, Math.abs(Y[i][ORD - 1])); }
  return Math.min(Math.pow(1e-15 / a, 1 / ORD), Math.pow(1e-15 / b, 1 / (ORD - 1)));
}
const val = (c, h) => { let s = c[ORD]; for (let j = ORD - 1; j >= 0; j--) s = s * h + c[j]; return s; };
const der = (c, h) => { let s = ORD * c[ORD]; for (let j = ORD - 1; j >= 1; j--) s = s * h + j * c[j]; return s; };
const area = h => val(Y[0], h) * val(Y[3], h) - val(Y[1], h) * val(Y[2], h);

const rise = h => { const [a, b, c, d] = Y; return der(a, h) * val(d, h) + val(a, h) * der(d, h) - der(b, h) * val(c, h) - val(b, h) * der(c, h); };
/** where |area| is smallest between two points at which it falls and rises again */
const dip = (lo, hi, sign) => { for (let b = 0; b < 40; b++) { const c = (lo + hi) / 2; if (rise(c) * sign < 0) lo = c; else hi = c; } return (lo + hi) / 2; };

/** From one stored state over `count` syzygies. emit(t, ux, uy, vx, vy) gets `sub` points per step. Returns { t, s } at the last one.
 *  The area of the triangle changes its sign at a syzygy. Two of them can lie between two points; then the area has a dip there */
export function run(x, count, sub, emit) {
  let s = [x[0], 0, x[1], 0, x[2], x[3], x[4], x[5]], t = 0, left = count, sign = 0, guard = 0;
  while (left > 0 && guard++ < 200000) {
    const h = series(s); let end = h, prev = 0, was = rise(0), hit = false; if (!sign) sign = Math.sign(was);
    for (let m = 1; m <= sub; m++) {
      const g = h * m / sub, w = Math.sign(area(g)), now = rise(g); let from = prev;
      const cross = (to, v) => { sign = v; if (!--left) { let lo = from, hi = to; for (let b = 0; b < 60; b++) { const c = (lo + hi) / 2; if (Math.sign(area(c)) === v) hi = c; else lo = c; } end = hi; hit = true; } from = to; };
      if (!sign) sign = w;
      else if (w && w !== sign) cross(g, w);
      else if (w && was * sign < 0 && now * sign > 0) { const c = dip(prev, g, sign); if (area(c) * sign < 0) { cross(c, -sign); if (!hit) cross(g, w); } }
      if (hit) { emit(t + end, val(Y[0], end), val(Y[1], end), val(Y[2], end), val(Y[3], end)); break; }
      emit(t + g, val(Y[0], g), val(Y[1], g), val(Y[2], g), val(Y[3], g)); prev = g; was = now;
    }
    s = [0, 1, 2, 3].map(i => val(Y[i], end)).concat([0, 1, 2, 3].map(i => der(Y[i], end))); t += end;
  }
  return { t, s };
}

// The same for orbits with very close passes. Near a collision the series above needs endless tiny steps and loses its digits, so here the
// closest pair runs in Levi-Civita coordinates: r = w^2 with its own clock dt = |w|^2 ds, in which a pass is as smooth as
// any other motion. y = [wx wy px py Rx Ry Vx Vy t]: p = dw/ds, R = third body from the pair's centre, V = dR/dt; y.k = the body not in the pair
const hyp = Math.hypot, SIDE = [[1 / S2, 1 / S6], [-1 / S2, 1 / S6], [0, -2 / S6]];
const energy = y => { const rx = (y[0] * y[0] - y[1] * y[1]) / 2, ry = y[0] * y[1]; return 2 * (-1 - (y[6] * y[6] + y[7] * y[7]) / 3 + 1 / hyp(y[4] + rx, y[5] + ry) + 1 / hyp(y[4] - rx, y[5] - ry)); };
function toPair(B, t) {                         // B: places, then velocities, of the three bodies
  let k = 0, b = Infinity; for (let m = 0; m < 3; m++) { const i = (m + 1) % 3, j = (m + 2) % 3, d = hyp(B[2 * j] - B[2 * i], B[2 * j + 1] - B[2 * i + 1]); if (d < b) { b = d; k = m; } }
  const i = (k + 1) % 3, j = (k + 2) % 3, a = Math.atan2(B[2 * j + 1] - B[2 * i + 1], B[2 * j] - B[2 * i]) / 2, s = Math.sqrt(b), wx = s * Math.cos(a), wy = s * Math.sin(a), dx = B[6 + 2 * j] - B[6 + 2 * i], dy = B[7 + 2 * j] - B[7 + 2 * i];
  const y = [wx, wy, (dx * wx + dy * wy) / 2, (dy * wx - dx * wy) / 2, 1.5 * B[2 * k], 1.5 * B[2 * k + 1], 1.5 * B[6 + 2 * k], 1.5 * B[7 + 2 * k], t]; y.k = k;
  const need = 1 + energy(y) * b / 2, have = y[2] * y[2] + y[3] * y[3]; if (b < 1e-2 && need > 0 && have > 0) { const f = Math.sqrt(need / have); y[2] *= f; y[3] *= f; }      // the energy is known better than the speed
  return y;
}
function toBodies(y) {
  const [wx, wy, px, py, Rx, Ry, Vx, Vy] = y, k = y.k, rx = (wx * wx - wy * wy) / 2, ry = wx * wy, g = wx * wx + wy * wy, dx = (px * wx - py * wy) / g, dy = (px * wy + py * wx) / g, B = new Array(12);
  B[2 * k] = Rx / 1.5; B[2 * k + 1] = Ry / 1.5; B[6 + 2 * k] = Vx / 1.5; B[7 + 2 * k] = Vy / 1.5;
  for (const [m, s] of [[(k + 1) % 3, -1], [(k + 2) % 3, 1]]) { B[2 * m] = -Rx / 3 + s * rx; B[2 * m + 1] = -Ry / 3 + s * ry; B[6 + 2 * m] = -Vx / 3 + s * dx; B[7 + 2 * m] = -Vy / 3 + s * dy; }
  return B;
}
const slope = y => {
  const [wx, wy, px, py, Rx, Ry, Vx, Vy] = y, hx = (wx * wx - wy * wy) / 2, hy = wx * wy, ax = Rx + hx, ay = Ry + hy, bx = Rx - hx, by = Ry - hy, a = Math.pow(ax * ax + ay * ay, -1.5), b = Math.pow(bx * bx + by * by, -1.5);
  const g = wx * wx + wy * wy, h = energy(y) / 2, Fx = b * bx - a * ax, Fy = b * by - a * ay;
  return [px, py, h * wx + g / 2 * (wx * Fx + wy * Fy), h * wy + g / 2 * (wx * Fy - wy * Fx), g * Vx, g * Vy, -1.5 * g * (a * ax + b * bx), -1.5 * g * (a * ay + b * by), g];
};
const plus = (y, h, d) => { const z = new Array(9); for (let i = 0; i < 9; i++) z[i] = y[i] + h * d[i]; return z; };
const rk = (y, h) => { const a = slope(y), b = slope(plus(y, h / 2, a)), c = slope(plus(y, h / 2, b)), d = slope(plus(y, h, c)), z = new Array(9); for (let i = 0; i < 9; i++) z[i] = y[i] + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]); z.k = y.k; return z; };
function stride(y) {                            // the second limit: a tight pass turns the pair by almost 360 degrees, and no syzygy may be stepped over
  const [wx, wy, px, py, Rx, Ry, Vx, Vy] = y, rx = (wx * wx - wy * wy) / 2, ry = wx * wy, m = Math.min(hyp(Rx + rx, Ry + ry), hyp(Rx - rx, Ry - ry)), g = wx * wx + wy * wy, v = hyp(Vx, Vy) + (g > .1 * m ? hyp(px, py) / Math.sqrt(g) : 0), tau = Math.min(Math.pow(m, 1.5), m / (v + 1e-9));
  return Math.min(.04 * Math.min(1 / Math.sqrt(Math.abs(energy(y)) / 2 + 1e-9), Math.sqrt(m), tau / g), .2 * Math.sqrt(g) / (hyp(px, py) + 1e-300));
}
const area2 = y => (y[0] * y[0] - y[1] * y[1]) * y[5] - 2 * y[0] * y[1] * y[4];
export function runNear(x, count, sub, emit) {
  const B = []; for (const [a, b] of SIDE) B.push(a * x[0] + b * x[1], 0); for (const [a, b] of SIDE) B.push(a * x[2] + b * x[4], a * x[3] + b * x[5]);
  const jac = (P, o) => [(P[o] - P[o + 2]) / S2, (P[o + 1] - P[o + 3]) / S2, (P[o] + P[o + 2] - 2 * P[o + 4]) / S6, (P[o + 1] + P[o + 3] - 2 * P[o + 5]) / S6];
  let y = toPair(B, 0), left = count, sign = 0, guard = 0, P = B; const fine = sub > 5 ? .4 : 1;      // large picture: more points
  while (left > 0) {
    if (guard++ > 50000 * count) return { t: NaN, s: new Array(8).fill(NaN) };
    const h = fine * stride(y); let z = rk(y, h); const w = Math.sign(area2(z));
    if (!sign) sign = w;
    else if (w && w !== sign) { sign = w; if (!--left) { let lo = 0, hi = h; for (let b = 0; b < 50; b++) { const c = (lo + hi) / 2; if (Math.sign(area2(rk(y, c))) === w) hi = c; else lo = c; } z = rk(y, hi); } }
    P = toBodies(z); emit(z[8], ...jac(P, 0));
    const rx = (z[0] * z[0] - z[1] * z[1]) / 2, ry = z[0] * z[1]; y = left && Math.min(hyp(z[4] + rx, z[5] + ry), hyp(z[4] - rx, z[5] - ry)) < 1.4 * hyp(rx, ry) ? toPair(P, z[8]) : z;      // another pair is closer now
  }
  return { t: y[8], s: [...jac(P, 0), ...jac(P, 6)] };
}

/** the state s turned back onto the x axis: [angle, u, v, u'x, u'y, v'x, v'y] */
export function flat(s, like) {
  let a = Math.abs(s[0]) + Math.abs(s[1]) > 1e-7 ? Math.atan2(s[1], s[0]) : Math.atan2(s[3], s[2]);
  let c = Math.cos(a), d = Math.sin(a);
  if (like && (s[0] * c + s[1] * d) * like[0] + (s[2] * c + s[3] * d) * like[1] < 0) { a += Math.PI; c = -c; d = -d; }
  const r = i => [s[i] * c + s[i + 1] * d, s[i + 1] * c - s[i] * d];
  return [a, r(0)[0], r(2)[0], ...r(4), ...r(6)];
}

/** below this closest approach drawings use runNear */
export const NEAR = 1e-3, runner = near => near < NEAR ? runNear : run;

/** o = { q, psi, near: closest approach, skip: [syzygies until the next stored state], x: [6 numbers per stored state] } -> { n, t, p (x1 y1 x2 y2 x3 y3 …), T, size, miss } */
export function trace(o, sub = 6) {
  const t = [], p = [], K = o.skip.length, go = runner(o.near); let ang = o.psi * Math.PI / 180, t0 = 0, miss = 0;
  const put = (time, ux, uy, vx, vy) => {
    const c = Math.cos(ang), d = Math.sin(ang), ax = (ux * c - uy * d) / S2, ay = (ux * d + uy * c) / S2, bx = (vx * c - vy * d) / S6, by = (vx * d + vy * c) / S6;
    t.push(t0 + time); p.push(ax + bx, ay + by, bx - ax, by - ay, -2 * bx, -2 * by);
  };
  put(0, o.x[0], 0, o.x[1], 0);
  for (let k = 0; k < o.q; k++) for (let j = 0; j < K; j++) {
    const next = 6 * ((j + 1) % K), e = go(o.x.slice(6 * j, 6 * j + 6), o.skip[j], sub, put), f = flat(e.s, [o.x[next], o.x[next + 1]]);
    miss = Math.max(miss, Math.abs(f[1] - o.x[next]), Math.abs(f[2] - o.x[next + 1])); ang += f[0]; t0 += e.t;
  }
  let m = 0; for (let i = 0; i < p.length; i += 2) m = Math.max(m, p[i] * p[i] + p[i + 1] * p[i + 1]);
  return { n: t.length, t: Float64Array.from(t), p: Float32Array.from(p), T: t0, size: Math.sqrt(m), miss, share: o.share };
}

/** place of point k on the sphere of shapes: the poles are equilateral triangles, the equator holds the collinear moments */
export function shape(p, k) {
  const x1 = p[6 * k], y1 = p[6 * k + 1], x2 = p[6 * k + 2], y2 = p[6 * k + 3], x3 = p[6 * k + 4], y3 = p[6 * k + 5];
  const a = (x1 - x2) / S2, b = (y1 - y2) / S2, c = (x1 + x2 - 2 * x3) / S6, d = (y1 + y2 - 2 * y3) / S6, uu = a * a + b * b, vv = c * c + d * d, I = uu + vv || 1;
  return [(vv - uu) / I, -2 * (a * c + b * d) / I, 2 * (a * d - b * c) / I];
}
