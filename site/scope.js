// The sphere of shapes, printed like the rest of the page. Every point is a shape of the triangle, whatever its size and direction.
// Equator: the bodies in line. Poles: equilateral triangles. The path belongs to all three bodies, so it is printed with all three inks.
import { shape } from "./orbit.js"; import { draw, EDITION } from "./paint.js";
const D = Math.PI / 180, PAGE = { paper: "#e8e2d3", night: "#0b0b0a" }, PAIRS = [[0, 1, [0, 0, 0, 0, 1, 0]], [0, 2, [0, 0, 1, 0, 0, 0]], [1, 2, [1, 0, 0, 0, 0, 0]]].map(([a, b, p]) => [a, b, shape(p, 0)]);
const circle = f => Float32Array.from({ length: 3 * 73 }, (_, i) => f(i / 3 | 0)[i % 3]), WEB = [];
for (const la of [-60, -30, 30, 60]) WEB.push(circle(k => [Math.cos(la * D) * Math.cos(k * 5 * D), Math.cos(la * D) * Math.sin(k * 5 * D), Math.sin(la * D)]));
for (let lo = 0; lo < 180; lo += 30) WEB.push(circle(k => [Math.cos(k * 5 * D) * Math.cos(lo * D), Math.cos(k * 5 * D) * Math.sin(lo * D), Math.sin(k * 5 * D)]));
const EQUATOR = circle(k => [Math.cos(k * 5 * D), Math.sin(k * 5 * D), 0]);

export class Scope {
  constructor() { this.home(); }
  home() { this.yaw = -.6; this.pit = .42; }
  load(tr) {                                     // the path on the sphere; points closer than half a degree are left out, so that it can turn smoothly
    const out = []; let a = null; for (let k = 0; k < tr.n; k++) { const s = shape(tr.p, k); if (a && k < tr.n - 1 && Math.abs(s[0] - a[0]) + Math.abs(s[1] - a[1]) + Math.abs(s[2] - a[2]) < .009) continue; out.push(...s); a = s; }
    this.path = Float32Array.from(out); this.tr = tr;
  }
  place(x, y, half, d, w, floor, room, edition) {      // room: height of the strip below the sphere, 0 if there is none. The whole orbit in it is drawn once and kept
    Object.assign(this, { x, y, half, d, w, floor, room, edition }); this.map = null; if (!room || !this.tr) return;
    const m = this.map = document.createElement("canvas"); m.width = m.height = Math.round(room - 6 * d); draw(m.getContext("2d"), this.tr, m.width / 2, m.width / 2, m.width / 2 - 6 * d, edition, d);
  }
  turn(x, y) { this.yaw += x * .008; this.pit = Math.max(-1.5, Math.min(1.5, this.pit + y * .008)); }
  eye(a, b, c) { const u = this.cy * a - this.sy * b, v = this.sy * a + this.cy * b; return [this.x + this.half * u, this.y - this.half * (this.sp * v + this.cp * c), this.cp * v - this.sp * c]; }      // last: negative = towards us
  line(c, p, style, width, front, alpha, dash = [], slip = [0, 0]) {
    c.strokeStyle = style; c.lineWidth = width * this.d; c.globalAlpha = alpha; c.setLineDash(dash.map(v => v * this.d)); c.beginPath(); let on = false; const sx = slip[0] * c.lineWidth, sy = slip[1] * c.lineWidth;
    for (let i = 0; i < p.length; i += 3) { const q = this.eye(p[i], p[i + 1], p[i + 2]); if (q[2] < 0 !== front) { on = false; continue; } on ? c.lineTo(q[0] + sx, q[1] + sy) : c.moveTo(q[0] + sx, q[1] + sy); on = true; } c.stroke();
  }
  still(c) {
    const { d, x, y, half } = this, e = EDITION[this.edition], ink = e.line; [this.cy, this.sy, this.cp, this.sp] = [Math.cos(this.yaw), Math.sin(this.yaw), Math.cos(this.pit), Math.sin(this.pit)];
    c.save(); c.lineJoin = "round"; c.lineCap = "round"; const w = Math.max(1.4, Math.min(3.6, 3.4 * (2400 / this.path.length) ** .33)) * e.heavy;
    for (const p of WEB) this.line(c, p, ink, .8, false, .16, [1, 4]); this.line(c, EQUATOR, ink, 1, false, .35, [4, 4]);
    this.points(c, false); this.line(c, this.path, ink, w * .7, false, .22);
    for (const p of WEB) this.line(c, p, ink, .8, true, .26); this.line(c, EQUATOR, ink, 1.3, true, .7);
    c.setLineDash([]); c.globalAlpha = .55; c.strokeStyle = ink; c.lineWidth = 1.1 * d; c.beginPath(); c.arc(x, y, half, 0, 7); c.stroke();
    c.globalCompositeOperation = e.blend; e.inks.forEach((s, b) => this.line(c, this.path, s, w, true, e.alpha[1], [], e.slip[b])); c.globalCompositeOperation = "source-over";
    this.points(c, true); c.restore();
  }
  points(c, front) {                             // a collision is one ball in the colours of its two bodies, an Euler point a ring in the colour of the body in the middle, a pole a triangle
    const { d } = this, e = EDITION[this.edition], z = d * Math.max(.72, Math.min(1, this.half / d / 260)), a = front ? 1 : .35; c.setLineDash([]); c.globalCompositeOperation = "source-over";
    const at = s => { const q = this.eye(...s); return q[2] < 0 === front ? q : null; }, clear = (q, r) => { if (!front) return; c.globalAlpha = .9; c.fillStyle = PAGE[this.edition]; c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fill(); };
    for (const [m, n, s] of PAIRS) {
      let q = at(s); if (q) this.ball(c, q, 10.5 * z, s, m, n, a, clear);
      q = at([-s[0], -s[1], 0]); if (q) { clear(q, 7.6 * z); c.globalAlpha = a; c.strokeStyle = e.inks[3 - m - n]; c.lineWidth = 2.3 * z; c.beginPath(); c.arc(q[0], q[1], 4.9 * z, 0, 7); c.stroke(); }
    }
    for (const s of [1, -1]) { const q = at([0, 0, s]), r = 9.5 * z; if (!q) continue; clear(q, r * 1.15); c.globalAlpha = a * .85; c.strokeStyle = e.line; c.lineWidth = 1.7 * z; c.beginPath(); for (let k = 0; k < 3; k++) c.lineTo(q[0] + r * Math.sin(k * 120 * D), q[1] - r * s * Math.cos(k * 120 * D)); c.closePath(); c.stroke(); }
  }
  /** the half in the colour of body m looks along the equator to the Euler point where m is in the middle, the other half to that of n. The border between them turns
   *  with the sphere, but never so far that one colour is lost */
  ball(c, q, r, s, m, n, alpha, clear) {
    const E = PAIRS.find(p => p[0] !== m && p[1] !== m)[2], k = -(E[0] * s[0] + E[1] * s[1]), x = -E[0] - k * s[0], y = -E[1] - k * s[1], l = Math.hypot(x, y), u = (this.cy * x - this.sy * y) / l, v = (this.sy * x + this.cy * y) / l;      // tangent towards that Euler point, seen by the eye
    const turn = Math.atan2(-this.sp * v, u), near = Math.max(-.55, Math.min(.55, -this.cp * v)), inks = EDITION[this.edition].inks; clear(q, r * 1.3); c.save(); c.translate(q[0], q[1]); c.rotate(turn); c.globalAlpha = 1;
    if (alpha < 1) { c.fillStyle = PAGE[this.edition]; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.globalAlpha = alpha; }
    for (const [b, side] of [[m, 1], [n, -1]]) { const w = side * near; c.fillStyle = inks[b]; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, side < 0); c.ellipse(0, 0, r * Math.abs(near), r, 0, Math.PI / 2, -Math.PI / 2, w > 0 === side < 0); c.fill(); }
    c.restore();
  }
  live(c, now, hide) {
    const { d } = this, e = EDITION[this.edition]; c.save();
    if (!hide) {                                 // the present shape: one large dot, printed with all three inks; paler while it is behind the sphere
      const q = this.eye(...shape(now, 0)), front = q[2] < 0, r = Math.max(10, Math.min(17, this.half / d * .042)) * d; c.globalAlpha = 1; c.fillStyle = PAGE[this.edition]; c.beginPath(); c.arc(q[0], q[1], r * 1.28, 0, 7); c.fill();
      c.globalCompositeOperation = e.blend; e.inks.forEach((s, b) => { const a = (b * 120 + 30) * D; c.fillStyle = s; c.beginPath(); c.arc(q[0] + .13 * r * Math.cos(a), q[1] + .13 * r * Math.sin(a), r * .9, 0, 7); c.fill(); }); c.globalCompositeOperation = "source-over";
      if (!front) { c.globalAlpha = .55; c.fillStyle = PAGE[this.edition]; c.beginPath(); c.arc(q[0], q[1], r * 1.28, 0, 7); c.fill(); }
    }
    this.gauges(c, now); c.restore();
  }
  gauges(c, p) {                                 // the bodies on their orbit in real space, always at the same scale, and the three sides of the triangle against the size of the orbit
    if (!this.map) return; const { d, tr, map } = this, e = EDITION[this.edition], M = map.width, W = Math.min(this.w - 40 * d, M + 232 * d), x0 = (this.w - W) / 2, y = this.floor - M / 2 - 2 * d, cx = x0 + M / 2, k = (M / 2 - 6 * d) / tr.size; c.lineCap = "round"; c.lineJoin = "round";
    const dot = (b, u, v, r) => { c.fillStyle = e.inks[b]; c.beginPath(); c.arc(u, v, r * d, 0, 7); c.fill(); };
    c.globalAlpha = .42; c.drawImage(map, x0, y - M / 2); c.globalAlpha = .75; c.strokeStyle = e.line; c.lineWidth = 1.2 * d; c.beginPath(); for (let b = 0; b < 3; b++) c.lineTo(cx + k * p[2 * b], y - k * p[2 * b + 1]); c.closePath(); c.stroke(); c.globalAlpha = 1; for (let b = 0; b < 3; b++) dot(b, cx + k * p[2 * b], y - k * p[2 * b + 1], 4.6);
    const a0 = x0 + M + 32 * d, a1 = x0 + W - 6 * d; PAIRS.forEach(([a, b], j) => { const v = y + (j - 1) * 25 * d, r = Math.min(1, Math.hypot(p[2 * a] - p[2 * b], p[2 * a + 1] - p[2 * b + 1]) / (2 * tr.size)); c.lineWidth = 2 * d; c.strokeStyle = e.line; c.globalAlpha = .16; c.beginPath(); c.moveTo(a0, v); c.lineTo(a1, v); c.stroke(); c.globalAlpha = .85; c.beginPath(); c.moveTo(a0, v); c.lineTo(a0 + r * (a1 - a0), v); c.stroke(); c.globalAlpha = 1; dot(a, a0, v, 4.5); dot(b, a0 + r * (a1 - a0), v, 4.5); });
  }
}
