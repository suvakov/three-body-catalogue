// Drawing of one orbit. Two editions:
//   paper: three printing inks that multiply, so where all three bodies share one path the print turns nearly black
//   night: three lights that add up, so the same path turns white
// slip: the inks of the paper edition are printed slightly beside each other, in line widths, as on a cheap press of 1968
export const EDITION = {
  paper: { inks: ["#e8432e", "#0b7fc4", "#f2ae00"], blend: "multiply", alpha: [.66, 1], heavy: 1, line: "#1d1a16", slip: [[0, 0], [.4, .3], [-.33, .4]] },
  night: { inks: ["#ff5a3d", "#2f8dff", "#ffb52e"], blend: "lighter", alpha: [.28, .9], heavy: .8, line: "#ece6d8", slip: [[0, 0], [0, 0], [0, 0]] },
};
const LEVELS = 6, SWELL = .34;

/** How thick and how strong, after the figures of the paper: the width falls with the length of the whole path (in units of the picture's half width; a
 *  shared path counts once), so open orbits get bold lines and dense ones fine ones. d: screen dots per CSS pixel */
export function pen(tr, half, edition, d = 1) {
  if (!tr.len) { let s = 0; const p = tr.p; for (let i = 6; i < p.length; i += 6) s += Math.hypot(p[i] - p[i - 6], p[i + 1] - p[i - 5]) + Math.hypot(p[i + 2] - p[i - 4], p[i + 3] - p[i - 3]) + Math.hypot(p[i + 4] - p[i - 2], p[i + 5] - p[i - 1]); tr.len = s / tr.size; }
  const e = EDITION[edition], top = Math.max(.9, .26 * Math.sqrt(half / d)) * e.heavy, thin = Math.min(1, 14 * (tr.share || 1) / tr.len) ** .36, dense = Math.min(1, tr.len / 260), [a, b] = e.alpha;
  return { width: Math.max(.8, top * thin * d), alpha: b + (a - b) * Math.sqrt(dense) };
}

/** where a body is slow its line swells, where it is fast it thins: a level 0 (fast) .. LEVELS - 1 (slow) for every point; only for open orbits */
function swell(tr) {
  if (tr.swell !== undefined) return tr.swell; if (tr.len / (tr.share || 1) > 110 || tr.n < 40) return tr.swell = null;
  const { n, p, t } = tr; return tr.swell = [0, 1, 2].map(b => {
    const v = new Float32Array(n); for (let i = 1; i < n; i++) v[i] = Math.log(Math.hypot(p[6 * i + 2 * b] - p[6 * i - 6 + 2 * b], p[6 * i + 2 * b + 1] - p[6 * i - 5 + 2 * b]) / (t[i] - t[i - 1] || 1e-12) + 1e-6); v[0] = v[1];
    const s = Float32Array.from({ length: 300 }, (_, k) => v[Math.floor(k * n / 300)]).sort(), lo = s[12], hi = Math.max(s[287], lo + .3), out = new Uint8Array(n); let was = -9;
    for (let i = 0; i < n; i++) { let m = 0, w = 0; for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) { m += v[j]; w++; } const x = (1 - Math.max(0, Math.min(1, (m / w - lo) / (hi - lo)))) * (LEVELS - 1); if (Math.abs(x - was) > .65) was = Math.round(x); out[i] = was; }
    return out;
  });
}

/** paths of the three bodies on context c, centred at (x, y), reaching `half` */
export function draw(c, tr, x, y, half, edition, d = 1) {
  const e = EDITION[edition], k = half / tr.size, p = tr.p, n = tr.n, { width, alpha } = pen(tr, half, edition, d), S = swell(tr);
  c.save(); c.globalCompositeOperation = e.blend; c.globalAlpha = alpha; c.lineJoin = "round"; c.lineCap = "butt";
  const piece = Math.max(200, Math.ceil(n / 14));            // in pieces, so that the ink builds up where a path crosses itself
  for (let b = 0; b < 3; b++) {
    c.strokeStyle = e.inks[b]; const sx = x + e.slip[b][0] * width, sy = y + e.slip[b][1] * width, L = S?.[b], X = i => sx + k * p[6 * i + 2 * b], Y = i => sy - k * p[6 * i + 2 * b + 1];
    for (let s = 0, end; s < n - 1; s = end) {
      end = Math.min(n - 1, (Math.floor(s / piece) + 1) * piece); if (L) { let i = s + 1; while (i < end && L[i] === L[s]) i++; end = i; }
      c.lineWidth = L ? width * (1 - SWELL + 2 * SWELL * L[s] / (LEVELS - 1)) : width; c.beginPath(); let px = X(s), py = Y(s);
      if (L && s) { const a = X(s + 1) - px, q = Y(s + 1) - py, h = Math.hypot(a, q) || 1; c.moveTo(px - .45 * a / h, py - .45 * q / h); c.lineTo(px, py); } else c.moveTo(px, py);      // a hair of overlap closes the seam
      for (let i = s + 1; i <= end; i++) { const a = X(i), q = Y(i); if (i < end && Math.abs(a - px) + Math.abs(q - py) < .6) continue; c.lineTo(a, q); px = a; py = q; }
      c.stroke();
    }
  }
  c.restore();
}

/** symmetry lines. sym = { g, h, axes }: axes are dashed where every body keeps its own path and dotted where bodies exchange paths; the sign in the middle has
 *  as many corners as there are turns, full if a single turn keeps the paths and open if it exchanges bodies; without axes a ring of arrows shows the turns, dashed or dotted in the same way */
export function symmetry(c, sym, x, y, half, edition, d = 1) {
  const n = sym.g >> 1, keeps = n === sym.h >> 1; if (n < 2 && !sym.axes.length) return;
  c.save(); c.strokeStyle = c.fillStyle = EDITION[edition].line; c.lineCap = "round"; const w = c.lineWidth = Math.max(.7, Math.min(1.5, half / d / 130)) * d, R = half * 1.06; c.globalAlpha = n > 24 ? .4 : .75;
  for (const [a, swap] of sym.axes) { const u = Math.cos(a * Math.PI / 180) * R, v = Math.sin(a * Math.PI / 180) * R; c.setLineDash(swap ? [.01, 3.6 * w] : [7 * w, 4 * w]); c.lineWidth = swap ? 1.5 * w : w; c.beginPath(); c.moveTo(x - u, y + v); c.lineTo(x + u, y - v); c.stroke(); }
  const dash = swap => { c.setLineDash(swap ? [.01, 3.6 * w] : [7 * w, 4 * w]); c.lineWidth = swap ? 1.5 * w : w; }, solid = () => { c.setLineDash([]); c.lineWidth = w; }; solid(); c.globalAlpha = .85;
  if (n > 1) {
    if (!sym.axes.length) for (let k = 0; k < n; k++) {      // one arc with an arrow head for every turn
      const a = 2 * Math.PI * k / n - Math.PI / 2, b = a - 2 * Math.PI / n * (n > 24 ? .6 : .82), h = Math.min(6 * w, R * 2 / n); dash(!keeps); c.beginPath(); c.arc(x, y, R, a, b, true); c.stroke(); solid();
      const u = x + R * Math.cos(b), v = y + R * Math.sin(b), t = b - Math.PI / 2; c.beginPath(); c.moveTo(u + h * Math.cos(t + 2.6), v + h * Math.sin(t + 2.6)); c.lineTo(u, v); c.lineTo(u + h * Math.cos(t - 2.6), v + h * Math.sin(t - 2.6)); c.stroke();
    }
    const r = Math.max(3.4, Math.min(9, half / d * .045)) * d; c.globalAlpha = 1; c.beginPath();
    if (n === 2) c.ellipse(x, y, r * .55, r * 1.15, 0, 0, 7); else if (n > 8) c.arc(x, y, r, 0, 7); else for (let k = 0; k <= n; k++) c.lineTo(x + r * Math.sin(2 * Math.PI * k / n), y - r * Math.cos(2 * Math.PI * k / n));
    if (keeps) c.fill(); else { c.fillStyle = edition === "night" ? "#0b0b0a" : "#e8e2d3"; c.fill(); c.lineWidth = 1.4 * w; c.stroke(); }
  }
  c.restore();
}
