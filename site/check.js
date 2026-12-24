// A link that lets somebody else's software check an orbit: SageMathCell (sagecell.sagemath.org, free, no account) opens with a short
// program in it and starts it. TIDES, a Taylor-series solver for any number of digits by A. Abad, R. Barrio, F. Blesa and M. Rodriguez,
// follows the orbit for one period; the page then shows how far it ends from its start, and a drawing.
// Wolfram Alpha cannot do this: it only classifies such equations (tried on 23 December 2026).
const PROGRAM = o => `# ${o.id}: three equal masses, G = 1. Does it return to its start after one period?
# Solved by TIDES (Taylor series, any number of digits), which is part of SageMath.
T = "${o.period}"
start = ["${o.x1}", "0", "${o.x2}", "0",
         "${o.vx1}", "${o.vy1}", "${o.vx2}", "${o.vy2}"]
digits = ${o.need}
N = ${o.points}          # points on the drawing; point N is one full period

var("x1 y1 x2 y2 u1 v1 u2 v2")
x3, y3 = -x1 - x2, -y1 - y2          # centre of mass at rest
r12 = ((x1-x2)^2 + (y1-y2)^2)^(-3/2)
r13 = ((x1-x3)^2 + (y1-y3)^2)^(-3/2)
r23 = ((x2-x3)^2 + (y2-y3)^2)^(-3/2)
f(t, x1, y1, x2, y2, u1, v1, u2, v2) = [u1, v1, u2, v2,
    (x2-x1)*r12 + (x3-x1)*r13, (y2-y1)*r12 + (y3-y1)*r13,
    (x1-x2)*r12 + (x3-x2)*r23, (y1-y2)*r12 + (y3-y2)*r23]

import subprocess; call = subprocess.check_call     # SageMath 10.10 needs this line and the next
subprocess.check_call = lambda a, **k: call(str(a), **k)
R = RealField(4*digits); s = [R(a) for a in start]; e = 10.0^-digits
path = desolve_tides_mpfr(f, s, R(0), R(T)*(1 + 1/(2*N)), R(T)/N, e, e, digits)     # half a point more: rounding must not lose point N

end = [R(a) for a in path[N][1:]]
print("Distance from start after one period:")
print(sqrt(sum((a-b)^2 for a, b in zip(end, s))).n(20))
P = [[float(a) for a in p[1:5]] for p in path[:N+1]]
show(line([(p[0], p[1]) for p in P], color="#e8432e") + line([(p[2], p[3]) for p in P], color="#0b7fc4")
     + line([(-p[0]-p[2], -p[1]-p[3]) for p in P], color="#f2ae00"), aspect_ratio=1, title="${o.id}")
`;
/** o: a line of the full file. Digits for the calculation: what errors grow by on the way (digits + log10 of the closing error), and 14 more */
export async function checkLink(o) {
  const need = Math.min(o.digits + 6, Math.max(20, Math.ceil(o.digits + Math.log10(Math.max(o.closing_error, 1e-99)) + 14))), points = Math.max(1200, Math.min(4000, 30 * o.syzygies));
  const z = new Uint8Array(await new Response(new Blob([PROGRAM({ ...o, need, points })]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  return "https://sagecell.sagemath.org/?z=" + btoa(String.fromCharCode(...z)).replace(/\+/g, "-").replace(/\//g, "_") + "&lang=sage";
}
