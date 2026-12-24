# Three-Body Catalogue

Periodic orbits of three equal masses in a plane: a web catalogue to look through, and the data to download.

> **First draft.** It holds a random sample of 35,413 orbits. The full catalogue will have 1,578,139: 1,346,472 new ones and 231,667 published before. Names and data can still change.

| Folder | Content |
|---|---|
| `site/` | The web page: plain HTML, CSS and JavaScript, no build step, no libraries. GitHub Actions puts it online after every push |
| `data/` | The orbits as tables with all digits, the references, and a program to check an orbit. All columns are explained in its `README.md` |
| `tools/` | `build_site.mjs` and `pack.mjs` turn the orbits into the compact files of the page, `serve.mjs` shows the page on your computer |

To see the page on your own computer: `node tools/serve.mjs 8143`, then open http://localhost:8143/. Opening `index.html` as a file does not work.

## From a batch to the page

```bash
node tools/build_site.mjs ROWS data/references.csv
```

`ROWS` is a folder with `rows_NN.jsonl.gz`, one orbit per line with the columns of `data/` and a few states along the orbit; these files are not in the repository.

The builder works through one volume at a time and keeps finished ones, so it can be interrupted. For two processes add `1/2` and `2/2`; run it once more without them if `index.json` is missing. A fourth argument is another output folder. After a change of the builder itself use a new folder or delete `site/data` first. `?data=FOLDER` in the address makes the page read `site/FOLDER` instead of `site/data`, for tests. `serve.mjs` answers partial downloads as GitHub Pages does.

## How the page works

- A drawing is stored as a few states (56 bytes each, on average under two per orbit in the example) and calculated in the browser with Taylor series of order 18, about 2-4 ms per orbit. Two workers draw, so scrolling stays smooth.
- A volume holds up to 100,000 orbits in order of period, like the CSV files. `vNN.cols.bin` has the columns for filters, sorting and captions (packed as in `columns.js`, about 0.5 MB per full volume); drawings (`vNN.draw.bin`) and full digits (`vNN.full.bin`, gzipped blocks of 64 orbits) come as partial downloads. `names.bin` finds an orbit by its name, so a link opens without loading all volumes.
- The first volume loads at once, others when their plates come into view, and all of them for a filter or another order (`store.js`, `filter.js`).
- Browsers cannot make a page as high as 1.58 million plates need. Above 12 million pixels `app.js` keeps the plates' position apart from the page's; both ends have their true height, the middle is squeezed for long jumps only.
- Orbits with a closest approach below 1e-3 are calculated in Levi-Civita coordinates (`runNear` in `orbit.js`), the others with the plain series. The builder follows every drawing to its end and stores more states until it closes to 0.002.
- Only the plates on the screen exist.
- Line widths follow the figures of the paper: they fall with the length of the whole path, and in open orbits a line swells where the body is slow (`paint.js`).
- Symmetry lines: dashed if every body keeps its own path, dotted if bodies are exchanged. The sphere of shapes is in `scope.js`, everything that moves in `player.js`.
- The page calls the column `symmetry_bodies` "Symmetry" and the column `symmetry` "Symmetry with exchange" (the one in the name). They are two filters; C1 with exchange is not offered.
- Opening an orbit adds one step to the browser's history, going on to others replaces it, so one press closes.
- Paper edition: three inks that multiply, printed slightly beside each other. Night edition: three lights that add up. A path shared by all three bodies turns nearly black, or white.
- "Check it yourself" (`check.js`) opens SageMathCell with a program for the orbit, solved there by TIDES. The program goes to that public site only when somebody follows the link. Plain Python would be too slow there for about two thirds of the new orbits (estimate from 28 random ones). Two traps: Sage replaces `round` by one with 16 digits, and TIDES can lose its last output point by rounding, which looks like an orbit that does not close; so the program asks for half a point more and takes point N.

## Licence

Data CC BY 4.0, programs MIT.
