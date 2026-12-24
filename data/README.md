# Three-Body Catalogue: the data

> **Preliminary.** These files hold a random sample of 35,413 orbits. The full catalogue has 1,578,139: 1,346,472 new ones and 231,667 published before. The names are counted over the full catalogue, but can still change until a few possible doubles are checked.

Periodic orbits of three equal masses in a plane, without collisions. After one period every body is back at its own start with its own velocity.

| File | Content |
|---|---|
| `orbits_01.csv.gz`, … | The orbits in order of period, up to 100,000 in one file |
| `references.csv` | First publications of the known orbits |
| `words.csv.gz` | The root word for every word number in the names |
| `check_orbit.py` | Follows an orbit for one period and prints how far it ends from its start. Needs only Python |

## Units and start

G = 1, all masses 1, energy E = −1, centre of mass at rest at the origin. All three bodies start on the x axis:

- body 1 at (`x1`, 0) with velocity (`vx1`, `vy1`), body 2 at (`x2`, 0) with velocity (`vx2`, `vy2`)
- body 3 at (−`x1`−`x2`, 0) with velocity (−`vx1`−`vx2`, −`vy1`−`vy2`)

Small errors grow along an unstable orbit, for some by a factor of 1e100 and more. So every orbit has as many digits as it needs, at least 40. **Read these columns as text or with a high-precision type, and calculate with more digits than the start has.** With ordinary 16-digit numbers most orbits do not close.

## Columns

| Column | Meaning |
|---|---|
| `id` | Name of the orbit, see below |
| `period` | Time until all bodies are back at the start |
| `angular_momentum` | L, never negative; `0` means exactly zero |
| `x1`, `x2`, `vx1`, `vy1`, `vx2`, `vy2` | The start |
| `display_angle` | Turn the picture by this many degrees and a mirror axis stands upright |
| `shape_periods` | How many times the changing triangle repeats in one period |
| `rotation` | Turns of the line between bodies 1 and 2 in one period, counterclockwise. The bodies are numbered so that 1 and 2 are the pair that turns least |
| `syzygies` | How often the three bodies are in line in one period |
| `syzygy_sequence` | The body in the middle each time, over one shape period; the first is the start itself |
| `root_word`, `power` | Topology over the full period: the root word repeated `power` times. `0` = trivial word |
| `symmetry` | Symmetry of the whole picture, where bodies may be exchanged. C1 none; Cn turns by 1/n; Dn also n mirror axes |
| `symmetry_bodies` | The same, but every body must keep its own path |
| `choreography` | `full`: all three bodies on one path; `semi`: two of them; `none` |
| `stability` | Linear stability: `stable`, `unstable`, `marginal` |
| `max_multiplier` | Growth of a small error over one shape period; empty for five orbits |
| `closest_approach` | Smallest distance between two bodies |
| `method` | How a new orbit was found (one or more); empty for known orbits |
| `group` | `new`, or `known`: in one of the published catalogues we collected, as of December 2026 |
| `reference` | Number in `references.csv` |
| `closing_error` | Largest difference from the start, in any position or velocity, after one period calculated from exactly these digits |
| `free_fall` | 1: at one moment all bodies are at rest |
| `euler_start` | 1: at one moment one body is exactly halfway between the others and these two have equal velocities |
| `digits` | Digits of the start, period and angular momentum |

`method`: **joining** pieces of orbits found by other methods; **cutting** pieces and lower powers out of longer orbits; **symmetry**: search for orbits whose later part is a mirror image or a renumbering of the first; **continuation** in L from a published orbit; **special start**: random starts with a special shape; **direct search**: genetic, grid and random; **strong potential**: followed from an orbit of the 1/r² potential. It says where the starting orbit came from. Nearly all new orbits with L ≠ 0 were then finished by tuning L until they closed.

## Names

`4.4p11-D1c-66-2`: root word number 4 among those with 4 letters, power 11, symmetry D1, full choreography (`c`; `s` = semi), 66 syzygies, number 2 by period among the orbits that share all this. The last number is left out when it is 0.

## Example

```bash
python3 check_orbit.py orbits_01.csv.gz --random 5
```

Licence: data CC BY 4.0, program MIT.
