# Three-Body Catalogue

<p align="center">
<b>Paper</b><br>
"A catalogue of over a million periodic orbits of the planar three-body problem", Milovan Šuvakov<br>
<a href="https://arxiv.org/abs/2612.44942">https://arxiv.org/abs/2612.44942</a>
</p>

<p align="center">
<b>Web catalogue</b><br>
<a href="https://suvakov.github.io/three-body-catalogue/">https://suvakov.github.io/three-body-catalogue/</a>
</p>

<p align="center">
<a href="https://suvakov.github.io/three-body-catalogue/"><img src="docs/cover.png" width="320" alt="Front page of the Three-Body Catalogue: an orbit drawn by three glowing bodies. Opens the web catalogue"></a>
</p>

Periodic orbits of three bodies with equal masses that attract each other by gravity and move in a plane. After one period every body is back at its start, with its own velocity. None of these orbits has a collision.

First edition, winter 2026: 1,578,139 orbits, 1,346,472 of them new and 231,667 published before.

## Download the data

Everything is in the folder [`data/`](data). Click a file to download it:

| File | Size | Content |
|---|---|---|
| `orbits_01.csv.gz` … `orbits_16.csv.gz` | 358 MB in all | The orbits in order of period, one per line, 100,000 in each file and 78,139 in the last. Single files are listed below |
| [`references.csv`](https://github.com/suvakov/three-body-catalogue/raw/main/data/references.csv) | 11 kB | First publications of the known orbits |
| [`words.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/words.csv.gz) | 3.0 MB | The root word for every word number in the names |
| [`check_orbit.py`](https://github.com/suvakov/three-body-catalogue/raw/main/data/check_orbit.py) | 4 kB | Checks that an orbit closes, see below |

<details><summary>The 16 orbit files</summary>

| File | Size |
|---|---|
| [`orbits_01.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_01.csv.gz) | 20 MB |
| [`orbits_02.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_02.csv.gz) | 20 MB |
| [`orbits_03.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_03.csv.gz) | 20 MB |
| [`orbits_04.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_04.csv.gz) | 20 MB |
| [`orbits_05.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_05.csv.gz) | 20 MB |
| [`orbits_06.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_06.csv.gz) | 20 MB |
| [`orbits_07.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_07.csv.gz) | 20 MB |
| [`orbits_08.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_08.csv.gz) | 20 MB |
| [`orbits_09.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_09.csv.gz) | 21 MB |
| [`orbits_10.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_10.csv.gz) | 21 MB |
| [`orbits_11.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_11.csv.gz) | 22 MB |
| [`orbits_12.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_12.csv.gz) | 23 MB |
| [`orbits_13.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_13.csv.gz) | 23 MB |
| [`orbits_14.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_14.csv.gz) | 25 MB |
| [`orbits_15.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_15.csv.gz) | 31 MB |
| [`orbits_16.csv.gz`](https://github.com/suvakov/three-body-catalogue/raw/main/data/orbits_16.csv.gz) | 30 MB |

</details>

Or get everything at once:

```bash
git clone https://github.com/suvakov/three-body-catalogue.git
```

The tables are ordinary CSV files, compressed with gzip. Single orbits can also be copied from the web page as text, JSON, CSV or Python.

**Read the numbers as text or with a high-precision type.** Small errors grow along an unstable orbit, for some by a factor of 1e100 and more. So every orbit has as many digits as it needs, at least 40 (two known orbits keep the 34 digits of their publication). With ordinary 16-digit numbers most orbits do not close.

```python
import csv, gzip
from decimal import Decimal, getcontext

with gzip.open("data/orbits_01.csv.gz", "rt", encoding="utf-8") as f:
    orbit = next(csv.DictReader(f))               # every value is text, no digit is lost
getcontext().prec = int(orbit["digits"]) + 12     # calculate with more digits than the start has
T, x1, x2 = (Decimal(orbit[k]) for k in ("period", "x1", "x2"))
```

## Check an orbit: `check_orbit.py`

This program follows an orbit for one period and prints how far it ends from its start. It solves the equations of motion itself, with Taylor series and enough digits, so anyone can test the catalogue without our software. It needs only Python 3.6 or newer.

```bash
cd three-body-catalogue/data
python3 check_orbit.py orbits_01.csv.gz                 # the first 5 orbits
python3 check_orbit.py orbits_01.csv.gz 1.1p7-D14-14    # this orbit
python3 check_orbit.py orbits_01.csv.gz --random 5      # 5 orbits by chance
```

Most orbits take 5 to 60 seconds. Long ones, those with many digits and those with very close passes take much longer.

## How to read a name

Every name describes its orbit. For example, [`4.4p2-D1c-30-6`](https://suvakov.github.io/three-body-catalogue/#4.4p2-D1c-30-6):

| Part | Meaning | Here |
|---|---|---|
| `4.4` | Root word: how many letters it has, then its number among the root words of this length. `0` is the trivial word. All words are in `words.csv.gz` | 4 letters, number 4: `abAB`, the word of the figure-eight |
| `p2` | Power: how many times the root word is repeated in one period | twice |
| `D1` | Symmetry of the picture, where bodies may exchange their paths. `C1`: none. `Cn`: turns by 1/n of a full turn. `Dn`: the same turns and n axes | one axis |
| `c` | Shared path. `c`: all three bodies on one path (choreography). `s`: two of them (semi-choreography). No letter: three separate paths | choreography |
| `30` | Syzygies in one period: moments when the three bodies are in line | 30 |
| `6` | Tells orbits apart that share all of this, in order of period. The first has no number, the second has `1`, and so on | the seventh |

On the web page, "Details" explains the name of every orbit in this way.

**Words** describe how the changing triangle winds around the possible collisions. Go through the syzygies: write `a` if body 1 is in the middle, `b` if body 2 is, and nothing for body 3. At every second syzygy write `A` or `B` instead. Then remove neighbours that cancel, such as `aA`. Words that differ only by the numbers of the bodies, a reflection or the direction of time count as one, written in its shortest form.

## Structure of the data

### `orbits_NN.csv.gz`

Units: G = 1, all masses 1, energy E = −1. The centre of mass rests at the origin. All three bodies start on the x axis:

- body 1 at (`x1`, 0) with velocity (`vx1`, `vy1`)
- body 2 at (`x2`, 0) with velocity (`vx2`, `vy2`)
- body 3 at (−`x1`−`x2`, 0) with velocity (−`vx1`−`vx2`, −`vy1`−`vy2`)

| Column | Meaning |
|---|---|
| `id` | Name of the orbit |
| `period` | Time until all bodies are back at the start |
| `angular_momentum` | L, never negative; `0` means exactly zero |
| `x1`, `x2`, `vx1`, `vy1`, `vx2`, `vy2` | Initial condition |
| `display_angle` | Turn the picture by this many degrees, and a symmetry axis stands upright |
| `shape_periods` | q: how many times the changing triangle repeats in one period |
| `rotation` | p: turns of the line between bodies 1 and 2 in one period, counterclockwise. The bodies are numbered so that 1 and 2 are the pair that turns least |
| `syzygies` | How often the three bodies are in line in one period |
| `syzygy_sequence` | The body in the middle each time, over one shape period; the first is the start itself |
| `root_word`, `power` | Topology over the full period: the root word repeated `power` times |
| `symmetry` | Symmetry of the whole picture, where bodies may exchange their paths ("Symmetry with exchange" on the web page) |
| `symmetry_bodies` | The same, but every body must keep its own path ("Symmetry" on the web page) |
| `choreography` | `full`: all three bodies on one path; `semi`: two of them; `none` |
| `stability` | Linear stability: `stable`, `unstable`, `marginal` |
| `max_multiplier` | Growth of a small error over one shape period; empty for a few orbits |
| `closest_approach` | Smallest distance between two bodies |
| `method` | How a new orbit was found, one or more of the methods below; empty for known orbits |
| `group` | `new`, or `known`: in one of the published catalogues we collected, as of December 2026 |
| `reference` | Number in `references.csv`; empty for new orbits |
| `closing_error` | Largest difference from the start, in any position or velocity, after one period calculated from exactly these digits; never above 1e-10 |
| `free_fall` | 1: at one moment all bodies are at rest |
| `euler_start` | 1: at one moment one body is exactly halfway between the others, and these two have equal velocities |
| `digits` | Digits of the initial condition, period and angular momentum |

`method` says where the starting orbit came from. Nearly all new orbits with L ≠ 0 were then finished by tuning L until they closed.

| Method | Meaning |
|---|---|
| joining | Joining pieces of orbits found by other methods |
| cutting | Cutting pieces and lower powers out of longer orbits |
| symmetry | Search for orbits whose later part repeats the first after a reflection or a renumbering of the bodies |
| continuation | Continuation in L from a published orbit |
| special start | Random starts with a special shape |
| direct search | Genetic, grid and random search |
| strong potential | Followed from an orbit of the 1/r² potential |

### `references.csv`

`reference` (the number used in the orbit tables), `citation` (short form), `full`, `link`.

### `words.csv.gz`

`number` (as in the names, for example `4.4`), `word` (`abAB`).

## Other folders

[`site/`](site) is the web page, plain HTML, CSS and JavaScript without libraries. [`tools/`](tools) has the programs that build its files, and notes on how the page works.

## Licence

Data: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Programs: MIT. See [`LICENSE`](LICENSE).

Please cite the paper, M. Šuvakov, "A catalogue of over a million periodic orbits of the planar three-body problem", [arXiv:2612.44942](https://arxiv.org/abs/2612.44942), and the web catalogue, https://suvakov.github.io/three-body-catalogue/. For orbits published before, please also cite their first publication, given in `reference`.
