// One moving orbit on two canvases: the whole path (still) and the bodies with their fresh trails (live). On the cover there is only the
// live one, and the path glows faintly behind the bodies. sphere: the same motion on the sphere of shapes (scope.js). hide: paths only.
// grip: a finger is on the drawing. rest: seconds until the sphere turns by itself again
import { draw, symmetry, EDITION } from "./paint.js"; import { Scope } from "./scope.js";
const calm = matchMedia("(prefers-reduced-motion: reduce)");
export class Player {
  constructor(still, live, on) { Object.assign(this, { still, live, on, run: !calm.matches, f: 0, scope: new Scope(), sphere: false, lines: false, held: false, hide: false, grip: false, rest: 0, pull: 0 }); }
  reset(lines) { Object.assign(this, { run: !calm.matches, sphere: false, lines, hide: false, grip: false, rest: 0, pull: 0 }); this.scope.home(); }
  load(tr, sym, n, edition) { Object.assign(this, { tr, sym, edition, f: 0, pace: 7 + .42 * n }); if (!this.cover) this.scope.load(tr); this.fit(); }      // pace: seconds for one period
  wipe() { for (const c of [this.still, this.live]) c.getContext("2d").clearRect(0, 0, c.width, c.height); }
  fit() {
    if (!this.tr) return; const d = this.d = Math.min(2, devicePixelRatio || 1), w = this.live.clientWidth, h = this.live.clientHeight; if (!w) return;
    for (const c of [this.still, this.live]) if (c && (c.width !== Math.round(w * d) || c.height !== Math.round(h * d))) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const base = this.under || 112, gauge = !this.sphere || h - base <= 330 ? 0 : h - base > 560 ? 136 : 104, name = this.cover?.previousElementSibling, top = name ? name.offsetTop + name.offsetHeight + h * .03 : 84, low = this.cover ? h - this.cover.offsetTop + h * .03 : base + gauge; this.w = w; this.h = h; this.x = w / 2 * d; this.y = (top + (h - low - top) / 2) * d; this.half = Math.max(60, Math.min(w / 2 - (this.cover ? 14 : 20), (h - low - top) / 2 - (this.cover ? 4 : 12))) * d;
    this.scope.place(this.x, this.y, this.half * .97, d, w * d, (h - base) * d, gauge * d, this.edition);
    if (this.cover) { const b = this.back = document.createElement("canvas"); b.width = this.live.width; b.height = this.live.height; draw(b.getContext("2d"), this.tr, this.x, this.y, this.half, "night", d); } else this.base();
    this.frame();
  }
  base() {
    const c = this.still.getContext("2d"); c.clearRect(0, 0, this.still.width, this.still.height); if (this.sphere) return this.scope.still(c);
    if (this.lines) symmetry(c, this.sym, this.x, this.y, this.half, this.edition, this.d); draw(c, this.tr, this.x, this.y, this.half, this.edition, this.d);
  }
  turn(x, y) { this.rest = 3; this.pull = 0; this.scope.turn(x, y); this.base(); this.frame(); }
  at(f) { const t = this.tr, T = f * t.T; let a = 0, b = t.n - 1; while (b - a > 1) { const m = (a + b) >> 1; t.t[m] <= T ? a = m : b = m; } const g = (T - t.t[a]) / (t.t[b] - t.t[a] || 1), o = new Array(6); for (let i = 0; i < 6; i++) o[i] = t.p[6 * a + i] * (1 - g) + t.p[6 * b + i] * g; return [a, o]; }
  frame() {
    const c = this.live.getContext("2d"), { tr: t, d, x, y } = this, k = this.half / t.size, ed = this.cover ? "night" : this.edition, e = EDITION[ed], night = ed === "night", [n, now] = this.at(this.f); c.clearRect(0, 0, this.live.width, this.live.height);
    if (this.cover) { c.globalAlpha = .3; c.drawImage(this.back, 0, 0); c.globalAlpha = 1; }
    if (this.sphere) return this.scope.live(c, now, this.hide); if (this.hide) return;
    c.save(); c.globalCompositeOperation = e.blend; c.lineCap = "butt"; c.lineJoin = "round"; const long = Math.min(.12, 9 / this.pace * .5) * t.T, parts = 12, r = Math.max(5, Math.min(11, this.half / d * .024)) * d;
    let m = n; const here = this.f * t.T, idx = []; for (let s = 1; s <= parts; s++) { const to = here - long * s / parts; let guard = 0; while (guard++ < t.n && m > 0 && t.t[m] > to) m--; idx.push(m); if (!m) break; }
    for (let b = 0; b < 3; b++) {
      c.strokeStyle = c.fillStyle = e.inks[b]; let from = n, px = now[2 * b], py = now[2 * b + 1];
      idx.forEach((to, s) => { const z = 1 - s / parts; c.globalAlpha = (night ? .85 : .75) * z * z; c.lineWidth = (1.2 + 3.4 * z) * d; c.beginPath(); c.moveTo(x + k * px, y - k * py); for (let i = from; i >= to; i--) c.lineTo(x + k * t.p[6 * i + 2 * b], y - k * t.p[6 * i + 2 * b + 1]); c.stroke(); from = to; px = t.p[6 * to + 2 * b]; py = t.p[6 * to + 2 * b + 1]; });
      const X = x + k * now[2 * b], Y = y - k * now[2 * b + 1]; c.globalAlpha = 1;
      if (night) { const g = c.createRadialGradient(X, Y, 0, X, Y, r * 4); g.addColorStop(0, e.inks[b]); g.addColorStop(.2, e.inks[b] + "66"); g.addColorStop(1, e.inks[b] + "00"); c.fillStyle = g; c.beginPath(); c.arc(X, Y, r * 4, 0, 7); c.fill(); c.fillStyle = e.inks[b]; }
      c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill();
    }
    c.restore();
  }
  seek(f) { this.f = f; this.frame(); }
  start() {
    if (this.id || !this.tr) return; let last = performance.now();
    const go = now => {
      const s = Math.min(.05, (now - last) / 1000); last = now; const moves = this.run && !this.held; if (moves) { this.f = (this.f + s / this.pace) % 1; this.on.time?.(this.f); }
      if (moves && this.sphere && !this.cover && !this.grip && !calm.matches && (this.rest -= s) <= 0) { this.pull = Math.min(1, this.pull + s); this.scope.yaw += s * .12 * this.pull; this.base(); } if (moves) this.frame(); this.id = requestAnimationFrame(go);
    }; this.id = requestAnimationFrame(go);
  }
  stop() { cancelAnimationFrame(this.id); this.id = 0; }
}
