// Before a release goes online: node stamp.mjs FOLDER VERSION. Adds ?v=VERSION to every file the page asks for (scripts, styles; store.js passes it on to
// the data). GitHub Pages lets browsers keep files for 10 minutes; so a new page can never get files of an old one.
import fs from "fs"; import path from "path";
const [, , dir, version] = process.argv; if (!/^\w+$/.test(version || "")) throw Error("usage: node stamp.mjs FOLDER VERSION"); let n = 0;
for (const f of fs.readdirSync(dir).filter(f => /\.(js|html)$/.test(f))) {
  const p = path.join(dir, f), s = fs.readFileSync(p, "utf8"); fs.writeFileSync(p, s.replace(/"((?:\.\/)?([a-z]+\.(?:js|css)))"/g, (all, ref, file) => { if (!fs.existsSync(path.join(dir, file))) throw Error(`${f} asks for ${file}, which is not there`); n++; return `"${ref}?v=${version}"`; }));
}
console.log(n, "references with version", version); if (!n) throw Error("nothing to stamp");
