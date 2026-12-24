#!/usr/bin/env python3
"""Does an orbit of the catalogue return to its start after one period? Needs only Python 3.6 or newer.

  python3 check_orbit.py orbits_01.csv.gz                    the first 5 orbits of the file
  python3 check_orbit.py orbits_01.csv.gz 1.1p1-D2-2 ...     these orbits
  python3 check_orbit.py orbits_01.csv.gz --random 20        20 orbits by chance

Three equal masses, G = 1. The equations of motion are solved with Taylor series, written out below, with more digits than the start has:
the errors of the last digit grow along the way, for some orbits by a factor of 1e100 and more, and ordinary numbers have only 16 digits.
Most orbits take 5 to 60 seconds; long ones, those with many digits and those with very close passes take much longer."""
import csv, gzip, math, random, sys, time
from decimal import Decimal as D, getcontext
from operator import mul


def closing_error(o):
    digits = int(o["digits"]) + 12; getcontext().prec = digits; order = math.ceil(digits * math.log(10) / 2) + 2; T = D(o["period"])
    x1, x2, vx1, vy1, vx2, vy2 = (D(o[k]) for k in ("x1", "x2", "vx1", "vy1", "vx2", "vy2")); x3, vx3, vy3 = -x1 - x2, -vx1 - vx2, -vy1 - vy2
    # the sides of the triangle a = 1 - 2, b = 2 - 3, c = 3 - 1 and their velocities; the centre of mass stays at rest
    start = [x1 - x2, D(0), x2 - x3, D(0), vx1 - vx2, vy1 - vy2, vx2 - vx3, vy2 - vy3]; s, t = start, D(0); F = D(-3) / 2; inv = [D(0)] + [1 / D(k) for k in range(1, order + 3)]
    while t < T:
        X = [[s[0], s[4]], [s[1], s[5]], [s[2], s[6]], [s[3], s[7]], [-s[0] - s[2], -s[4] - s[6]], [-s[1] - s[3], -s[5] - s[7]]]      # coefficients of ax ay bx by cx cy
        R, Q = [[], [], []], [[], [], []]                                                                                            # r^2 and r^-3 of the three sides
        for n in range(order):
            f = []
            for i in range(3):
                x, y, r, q = X[2 * i], X[2 * i + 1], R[i], Q[i]; r.append(sum(map(mul, x[:n + 1], x[n::-1])) + sum(map(mul, y[:n + 1], y[n::-1])))
                q.append(1 / (r[0] * r[0].sqrt()) if n == 0 else sum((F * k - (n - k)) * r[k] * q[n - k] for k in range(1, n + 1)) * inv[n] / r[0])
                f += [sum(map(mul, x[:n + 1], q[::-1])), sum(map(mul, y[:n + 1], q[::-1]))]
            w = inv[n + 1] * inv[n + 2]; W = (f[0] + f[2] + f[4], f[1] + f[3] + f[5])
            for k in range(4): X[k].append((W[k % 2] - 3 * f[k]) * w)
            X[4].append(-X[0][-1] - X[2][-1]); X[5].append(-X[1][-1] - X[3][-1])
        big = lambda n: max(abs(x[n]) for x in X); size = max(big(0), D(1)); h = min((size / big(n)) ** (D(1) / n) for n in (order, order + 1) if big(n)) / D("7.4"); h = min(h, T - t); t += h; s = [None] * 8
        for k in range(4):
            p = v = D(0)
            for n in range(order + 1, 0, -1): p = p * h + X[k][n]; v = v * h + n * X[k][n]
            s[k], s[4 + k] = p * h + X[k][0], v
    return float(max(abs(a - b) for a, b in zip(s, start)))


if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    a = sys.argv[2:]; f = sys.argv[1]; rows = csv.DictReader(gzip.open(f, "rt", encoding="utf-8") if f.endswith(".gz") else open(f, encoding="utf-8")); csv.field_size_limit(10 ** 8)
    if a[:1] == ["--random"]: rows = list(rows); rows = random.sample(rows, min(len(rows), int(a[1])))
    elif a: rows = [r for r in rows if r["id"] in a]
    else: rows = [r for r, _ in zip(rows, range(5))]
    for o in rows:
        c = time.time(); e = closing_error(o); print("%-24s %3s digits   period %-12.8s  distance from the start after one period %.1e   %s   (%.0f s)" % (o["id"], o["digits"], o["period"], e, "closed" if e < 1e-9 else "NOT CLOSED", time.time() - c), flush=True)
