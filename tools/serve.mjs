// The page on this computer: node serve.mjs [PORT]. Answers partial downloads (Range), as GitHub Pages does and python's http.server does not.
import http from "http"; import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../site"), port = +(process.argv[2] || 8143), TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (f.endsWith("/")) f += "index.html";
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404).end("not found"); return; }
  const size = fs.statSync(f).size, h = { "Content-Type": TYPE[path.extname(f)] || "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "no-cache" }, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || "");
  if (!m) { r.writeHead(200, { ...h, "Content-Length": size }); fs.createReadStream(f).pipe(r); return; }
  const a = +m[1], b = Math.min(size - 1, m[2] ? +m[2] : size - 1); if (a > b) { r.writeHead(416, { "Content-Range": `bytes */${size}` }).end(); return; }
  r.writeHead(206, { ...h, "Content-Range": `bytes ${a}-${b}/${size}`, "Content-Length": b - a + 1 }); fs.createReadStream(f, { start: a, end: b }).pipe(r);
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
