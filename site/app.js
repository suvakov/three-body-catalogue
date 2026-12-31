import { index, N, C, volumes, volOf, have, load, loadAll, orbit, full, name, find } from "./store.js"; import { axes, group, METHODS, T_STEP, L_STEP, P0 } from "./columns.js"; import { fresh, active, select, shuffle, symName, symSet, symRead } from "./filter.js";
import { trace } from "./orbit.js"; import { draw } from "./paint.js"; import { Player } from "./player.js";
const $ = i => document.getElementById(i), root = document.documentElement, num = n => n.toLocaleString("en"), minus = s => String(s).replace("-", "−"), esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), dots = () => Math.min(2, devicePixelRatio || 1);
const icon = i => `<svg><use href="#i-${i}"/></svg>`;
let edition = "paper", lines = true, form = "txt", shown = null;      // nothing is remembered, every visit starts like this. shown: numbers of the chosen orbits, null = all in order of period
const total = () => shown ? shown.length : N, nth = k => shown ? shown[k] : k, place = i => shown ? shown.indexOf(i) : i, T = i => C.T[i] * T_STEP, path = i => C.flag[i] & 3, stable = i => (C.flag[i] >> 2 & 3) === 1, sym = i => ({ g: C.g[i], h: C.h[i], axes: axes(C.g[i], C.ax[i]) });
const ALL = 1578139, OLD = index.references.reduce((a, r) => a + (r[3] || 0), 0); if (N < ALL) $("total").textContent = num(N);      // OLD: published before

// ---------- cover: one orbit drawn by light, where the Earth was. Its numbers come with the index, so it is there before the catalogue.
// Another one every day, from midnight where the visitor is. It is only to look at: the ways on are "Open" and scrolling
// One of them can stay for some days: its name, and the day (year, month - 1, day) on which the others go on
const [held, until] = ["20.3934p1-D1c-30", new Date(2027, 0, 4)], today = Math.floor((Date.now() / 6e4 - new Date().getTimezoneOffset()) / 1440);
const lead = Date.now() < until && index.cover.find(o => o.id === held) || index.cover[today % index.cover.length], sky = new Player(null, $("sky"), {});
sky.cover = $("cover").querySelector(".foot"); sky.load(trace(lead, 8), null, lead.n, "night"); document.fonts?.ready.then(() => sky.fit());
// It is lifted like a sheet, and below it the catalogue comes up. front: it lies there, and the page itself does not scroll. Lifted a little it falls back, from a
// fifth of the height on it goes up. Then the catalogue scrolls alone, and only the name at the top brings the cover back
let front = true, going = 0, hear = () => { }; const LIFT = .2, OUT = "cubic-bezier(.2, .7, .2, 1)", INOUT = "cubic-bezier(.45, 0, .15, 1)";
const raise = (y, ms = 0, curve = OUT) => { for (const [e, t] of [[$("cover"), `translateY(calc(-1 * ${y}))`], [$("book"), `translateY(calc(100% - ${y}))`]]) { e.style.transition = ms ? `transform ${ms}ms ${curve}` : "none"; e.style.transform = t; } };
const after = (ms, f) => { clearTimeout(going); going = setTimeout(() => { going = 0; f(); }, ms); };
function enter(ms = 560, curve = INOUT) {
  if (!front || going && ms) return; const keys = $("cover").contains(document.activeElement), done = () => { front = false; root.classList.remove("front"); for (const e of [$("cover"), $("book")]) e.style.transition = e.style.transform = ""; sky.stop(); scroll(); if (keys) $("home").focus({ preventScroll: true }); };
  $("book").inert = false; if (!ms) { clearTimeout(going); going = 0; return done(); } raise("100%", ms, curve); after(ms + 20, done); $("dock").classList.remove("away");
}
// back: the plates on the screen stay where they are while the page goes to its start, so they move down with the cover above them
function cover() {
  if (front || cur >= 0) return; pick(""); if (which) shut(); clearTimeout(rest); shift += scrollY; front = true; root.classList.add("front"); scrollTo(0, 0); hear(true); $("book").inert = true; raise("100%"); live.forEach(hangAt); scroll(); sky.fit(); sky.start();
  const keys = $("home").matches(":focus-visible"); $("cover").offsetWidth; raise("0px", 620, INOUT); after(640, () => { shift = 0; live.forEach(hangAt); scroll(); if (keys) $("open").focus(); });
}
{ // by wheel or touch pad. What is left of the same push after the cover has gone (it gets weaker and weaker) does not move the catalogue
  let up = 0, fall = 0, tail = false, at = 0, was = 0;
  const wheel = e => {
    if (e.ctrlKey || cur >= 0) return; const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode ? innerHeight : 1), gap = e.timeStamp - at, size = Math.abs(dy); at = e.timeStamp;
    if (!front) { if (!tail || gap > 120 || size >= was && size > 40 || size > was * 1.5 + 8) { tail = false; hear(false); return; } was = size; e.preventDefault(); return; }
    e.preventDefault(); was = size; if (going) return; up = Math.max(0, up + dy); clearTimeout(fall);
    if (up > LIFT * innerHeight) { up = 0; tail = true; enter(480, OUT); } else { raise(up + "px", 90, "ease-out"); fall = setTimeout(() => { up = 0; if (front && !going) raise("0px", 320); }, 170); }
  }; hear = on => on ? addEventListener("wheel", wheel, { passive: false }) : removeEventListener("wheel", wheel); hear(true);      // only while it is needed, scrolling is smoother without
  // by finger: it follows, and a short quick push is enough too
  let a = null, moved = false; const c = $("cover");
  c.onpointerdown = e => { moved = false; if (e.pointerType === "mouse" || !e.isPrimary || going || !front) return; a = { id: e.pointerId, y: e.clientY, past: [[e.timeStamp, e.clientY]] }; };
  c.onpointermove = e => { if (!a || e.pointerId !== a.id) return; const up = a.y - e.clientY; if (!moved && Math.abs(up) < 7) return; if (!moved) { moved = true; c.setPointerCapture(a.id); } a.past.push([e.timeStamp, e.clientY]); while (a.past.length > 2 && e.timeStamp - a.past[0][0] > 90) a.past.shift(); raise(Math.max(0, up) + "px"); };
  c.onpointerup = e => { if (!a || e.pointerId !== a.id) return; const up = a.y - e.clientY, [t, y] = a.past[0], fast = (y - e.clientY) / Math.max(1, e.timeStamp - t); a = null; if (!moved) return; setTimeout(() => moved = false, 60); if (up > LIFT * innerHeight && fast > -.2 || up > 30 && fast > .5) enter(420, OUT); else raise("0px", 320); };
  c.onpointercancel = () => { if (a) { a = null; raise("0px", 320); } }; c.addEventListener("click", e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
}

// ---------- plates: only the ones on the screen exist
const plates = $("plates"), SIZES = [128, 190, 330], PHONE = [4, 3, 2, 1], phone = () => plates.clientWidth < 620;      // widths of a plate; on a phone the number of columns
let cur = -1, size = 1, cols = 2, cell = 190, em = 12, head = 13, foot = 23, first = -1, last = -1; const live = new Map(), spare = [], CAP = () => head + foot;      // head: how far the numbers stand above the drawing, foot: place for the name
const crew = Array.from({ length: Math.min(2, Math.max(1, (navigator.hardwareConcurrency || 2) - 2)) }, () => { const w = new Worker("worker.js", { type: "module" }); w.idle = true; w.onmessage = e => { w.idle = true; hang(e.data.key, e.data.map); feed(); }; return w; });
let queue = []; const seen = new Map();                                            // finished drawings, the latest 160
function hang(key, map) { seen.set(key, map); if (seen.size > 160) { const k = seen.keys().next().value; seen.get(k).close(); seen.delete(k); } for (const p of live.values()) if (p.key === key) show(p, map); }
function show(p, map) { const c = p.cv; if (c.width !== map.width) c.width = c.height = map.width; const g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); g.drawImage(map, 0, 0); }
async function feed() {
  for (const w of crew) while (w.idle && queue.length) {
    const p = queue.shift(); if (live.get(p.at) !== p || seen.has(p.key)) continue;
    w.idle = false; const { key, i, px } = p; try { const o = await orbit(i); w.postMessage({ key, orbit: o, w: px, half: px * .43, edition, sym: lines ? sym(i) : null, d: dots() }); } catch { w.idle = true; }
  }
}
function plate(at) {
  const p = spare.pop() || (() => { const b = document.createElement("button"), cv = document.createElement("canvas"), t = document.createElement("div"); b.className = "plate"; b.append(cv, t); b.onclick = () => go(nth(b.p.at), true); plates.append(b); return b.p = { b, cv, t }; })();
  Object.assign(p, { at, i: nth(at), px: Math.round(cell * dots()) }); p.key = `${p.i} ${p.px} ${edition} ${lines}`; live.set(at, p); p.b.hidden = false; p.b.style.width = cell + "px"; p.b.style.height = cell + CAP() + "px"; hangAt(p);
  if (seen.has(p.key)) show(p, seen.get(p.key)); else p.cv.getContext("2d").clearRect(0, 0, p.cv.width, p.cv.height);
  if (have(p.i)) caption(p); else { p.t.textContent = ""; const i = p.i; load(volOf(i)).then(() => { if (live.get(at) === p && p.i === i) { caption(p); feed(); } }, lost); }
}
const hangAt = p => p.b.style.transform = `translate(${p.at % cols * cell}px,${Math.floor(p.at / cols) * (cell + CAP()) - shift}px)`;
// the numbers on a plate stand as in the periodic table: p above q on the left, T and L on the right, the name below, with a star if the orbit is new
const L = i => C.L[i] ? ((C.L[i] - .5) * L_STEP).toFixed(2) : "0", signed = p => (p > 0 ? "+" : p < 0 ? "−" : "") + Math.abs(p);
const face = (p, q, T, L, id, fresh) => `<span class="rot"><i>${p ? signed(p)[0] : ""}</i><span>${Math.abs(p)}</span><i></i><span>${q}</span></span><span class="tl"><span><i>T</i>${T}</span><span><i>L</i>${L}</span></span><b style="font-size:${Math.min(1.04, (cell / em - .9) / (id.length * .5 + 1.3)).toFixed(3)}em">${fresh ? icon("new") : ""}<span>${id}</span></b>`;
function caption(p) { const i = p.i, id = name(i), t = T(i).toFixed(2), r = C.p[i] - P0, fresh = !C.ref[i]; p.t.innerHTML = face(r, C.q[i], t, L(i), id, fresh); p.b.setAttribute("aria-label", `Orbit ${id}, p/q = ${signed(r)}/${C.q[i]}, T ${t}, L ${L(i)}${fresh ? ", new" : ""}`); if (!seen.has(p.key)) queue.push(p); }
const lost = () => toast("Part of the catalogue could not be loaded");
// A page can not be as high as 1.58 million plates need. Above LIMIT it scrolls normally, but the plates' own position Y runs ahead of the page's:
// Y = page position + shift. Both ends of the list have their true height, only the middle is squeezed: a long jump there (dragging the scroll bar) goes to the
// same fraction of the middle. shift is put right again when scrolling rests.
const LIMIT = 12e6; let shift = 0, wasAt = 0, rest = 0; const top0 = () => $("book").offsetTop + 54, tall = () => Math.ceil(total() / cols) * (cell + CAP()), page = () => Math.min(LIMIT, tall());
const bend = (v, from, to) => { const E = 2e6; from -= innerHeight; to -= innerHeight; return v < E ? v : v > from - E ? v - from + to : E + (v - E) * (to - 2 * E) / (from - 2 * E); }, toPage = Y => bend(Y, tall(), page()), toList = r => bend(r, page(), tall());
function follow() {
  if (front) return;
  const r = scrollY - top0(), step = r - wasAt; wasAt = r; if (tall() <= LIMIT) { if (shift) { shift = 0; live.forEach(hangAt); } return; }
  const was = shift; if (r <= 0) shift = 0; else if (r >= page() - innerHeight - 1) shift = tall() - page(); else if (Math.abs(step) > 5 * innerHeight) shift = toList(r) - r;
  if (shift !== was) live.forEach(hangAt); clearTimeout(rest); rest = setTimeout(() => { const Y = scrollY - top0() + shift; if (cur < 0 && !front && Y > 0 && Math.abs(toPage(Y) - Y + shift) > 6e4) seekTo(Y); }, 250);
}
function seekTo(Y) { const r = tall() > LIMIT && Y > 0 ? toPage(Y) : Y; shift = Y - r; wasAt = r; scrollTo(0, r + top0()); wasAt = scrollY - top0(); rested = scrollY; shift = tall() > LIMIT ? Y - wasAt : 0; live.forEach(hangAt); scroll(); }
function lay(fresh) {
  const w = plates.clientWidth; if (!phone()) size = Math.min(size, 2); const c = phone() ? PHONE[size] : Math.max(size === 2 ? 1 : 2, Math.round(w / SIZES[size])); if (c !== cols || Math.abs(w / c - cell) > .01) fresh = true;
  cols = c; cell = w / c; const f = Math.max(8.5, Math.min(13, 5 + cell * .037)); em = f; head = Math.round(f * (cell < 150 ? 1.6 : 1.1)); foot = Math.round(f * 1.9); plates.style.setProperty("--f", f + "px"); plates.style.setProperty("--head", head + "px"); plates.classList.toggle("small", cell < 112); plates.style.height = page() + "px"; rested = scrollY; if (fresh) { first = last = -1; for (const [k, p] of live) { p.b.hidden = true; spare.push(p); live.delete(k); } queue = []; } scroll();
}
function scroll() {
  follow(); $("dock").classList.toggle("away", cur >= 0 || $("book").inert); const h = cell + CAP(), y = scrollY - top0() + shift, a = Math.max(0, Math.floor((y - h) / h)) * cols, b = Math.min(total(), Math.ceil((y + innerHeight + h) / h) * cols);
  if (a === first && b === last) return; first = a; last = b;
  for (const [k, p] of live) if (k < a || k >= b) { p.b.hidden = true; spare.push(p); live.delete(k); }
  queue = queue.filter(p => live.get(p.at) === p); for (let k = a; k < b; k++) if (!live.has(k)) plate(k); feed();
}
addEventListener("scroll", () => { scroll(); retract(); }, { passive: true });
// Whatever is open goes away when the page is scrolled by hand. rested: where the page was put last, by the program or before a panel opened. On a touch screen the
// keyboard may move the page while somebody types into the filter. On a computer the filter stays, so that one can look and choose at the same time
let rested = 0; function retract() { if (cur >= 0 || which === "filter" && matchMedia("(hover: hover) and (pointer: fine)").matches || !picked && !which || Math.abs(scrollY - rested) < 40 || document.activeElement?.tagName === "INPUT" && matchMedia("(pointer: coarse)").matches) return; if (picked) pick(""); if (which) shut(); }
 new ResizeObserver(() => lay()).observe(plates);

// ---------- choosing
let F = fresh(), order = "T", down = false, turn = 0, told = () => { };
const SORT = { T: "Period", n: "Syzygies", L: "Angular momentum", near: "Closest approach", mix: "Shuffled" }, PATHS = [["", "Any", ""], ["2", "All three", "choreography"], ["1", "Two", "semi-choreography"], ["0", "None", "three paths"]];
const missing = () => volumes.filter(v => !v.ready).length;
function settle(note) {
  $("count").innerHTML = note ? `${shown ? num(shown.length) + " so far, " : ""}${note}` : shown && shown.length < N ? `${num(shown.length)}<i> of ${num(N)}</i>` : `${num(N)}<i> orbits</i>`; const k = active(F); $("on").hidden = !k; $("on").textContent = k; const none = !note && total() === 0; $("none").hidden = !none; plates.hidden = none; quick(); told(note);
}
async function choose() {
  const my = ++turn, all = !active(F) && order === "T" && !down, grows = order === "T" && !down, note = () => `loading ${volumes.length - missing()} of ${volumes.length}`;
  const apply = n => { shown = all ? null : select(F, order, down); settle(n); lay(true); }; if (all || !missing()) return apply();
  if (grows) apply(note()); else settle(note());                                   // in order of period the first results are already right; any other order needs all volumes
  try { await loadAll(() => { if (my === turn && missing()) grows ? apply(note()) : settle(note()); }); if (my === turn) apply(); } catch { if (my === turn) { lost(); apply(); } }
}
const toBook = () => { if (scrollY > 0) { shift = wasAt = 0; scrollTo(0, 0); lay(true); rested = scrollY; } };
const chips = (k, list) => `<div class="chips" data-k="${k}">${list.map(([v, t, u]) => `<button data-v="${v}" aria-pressed="${F[k] === v}" class="${F[k] === v ? "on" : ""}">${t}${u ? `<small>${u}</small>` : ""}</button>`).join("")}</div>`;
const grid = x => `<div class="grid">${[0, 1].map(k => Array.from({ length: 11 }, (_, n) => { const v = n + 11 * k; return `<button data-s="${v}" data-x="${x}"${x && !v ? " disabled" : ""}>${symName(v)}</button>`; }).join("") + `<button data-s="${symSet(k, 0, x)}" data-x="${x}">${k ? "All D" : "C2+"}</button>`).join("")}</div>`, FIELD = ["sym", "symx"];
const count = (k, list) => `<div class="grid" role="group" aria-label="${k}">${list.map(v => `<button data-c="${k}" data-v="${v}">${v === "" ? "Any" : k === "q" ? v > 10 ? "11+" : v : signed(v) + (v > 4 ? "+" : v < -4 ? "−" : "")}</button>`).join("")}</div>`;
function filterPanel() {
  panel(`<h3>Filter</h3><input class="field" id="f-name" placeholder="Name, such as 4.4p1" aria-label="Name" value="${esc(F.name)}" autocomplete="off" autocapitalize="off" spellcheck="false">
    <h4>Shared path</h4>${chips("path", PATHS)}
    <h4>Symmetry</h4>${grid(0)}
    <h4>Symmetry with exchange</h4>${grid(1)}<p class="hint">C: turns only. D: turns and axes. The number counts them, so D3 has 3 axes and turns by 1/3. C1 is no symmetry, C2+ is every C with turns. An orbit is only under its full symmetry: one with D3 is not under C3 too. In the second table bodies may exchange their paths. Several buttons in one table: any of them. Both tables: both must hold.</p>
    <h4>Angular momentum</h4>${chips("L", [["", "Any"], ["0", "Zero"], ["n", "Not zero"]])}
    <h4>Stability</h4>${chips("stab", [["", "Any"], ["1", "Stable"], ["0", "Unstable"], ["2", "Marginal"]])}
    <h4>p, turns of the picture in one period</h4>${count("p", ["", 1, 2, 3, 4, 5, 0, -1, -2, -3, -4, -5])}
    <h4>q, repeats of the shape in one period</h4>${count("q", ["", 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])}<p class="hint">+5+ is +5 and more, −5− is −5 and less. Several buttons in one table: any of them.</p>
    <h4>Published</h4>${chips("ref", [["", "Any"], ["new", "New here"], ["known", "Published before"]])}
    <h4>First published in</h4><div class="refs" id="f-refs">${index.references.map(([t, , , n], k) => n ? `<button data-r="${k + 1}" aria-pressed="${F.refs.includes(k + 1)}" class="${F.refs.includes(k + 1) ? "on" : ""}"><span>${esc(t)}</span><small>${num(n)}</small></button>` : "").join("")}</div>
    <h4>Method, for new orbits</h4><div class="chips" id="f-method">${METHODS.map((m, k) => `<button data-m="${k}" aria-pressed="${!!(F.method >> k & 1)}" class="${F.method >> k & 1 ? "on" : ""}">${m[0].toUpperCase() + m.slice(1)}</button>`).join("")}</div>
    <h4>Most syzygies, and smallest distance</h4><div class="two"><input class="field" id="f-max" type="number" min="2" inputmode="numeric" placeholder="Any number" aria-label="Most syzygies" value="${F.max}"><input class="field" id="f-near" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Any distance" aria-label="Smallest distance" value="${F.near}"></div>
    <div class="acts"><button id="f-clear">Clear</button><button class="main" id="f-go"></button></div>`, "filter");
  told = note => { const b = $("f-go"); if (b) b.textContent = note ? note[0].toUpperCase() + note.slice(1) : `Show ${num(total())} orbit${total() === 1 ? "" : "s"}`; }; told();
  const mark = (b, on) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); };
  $("in").querySelectorAll("[data-k] button").forEach(b => b.onclick = () => { const k = b.parentNode.dataset.k; F[k] = b.dataset.v; b.parentNode.querySelectorAll("button").forEach(x => mark(x, x === b)); if (F.ref === "new" && F.refs.length) { F.refs = []; cited(); } choose(); });
  const nums = b => b.dataset.s.split(",").map(Number), lit = () => $("in").querySelectorAll("[data-s]").forEach(b => mark(b, nums(b).every(v => F[FIELD[b.dataset.x]].includes(v)))); lit();
  $("in").querySelectorAll("[data-s]").forEach(b => b.onclick = () => { const v = nums(b), k = FIELD[b.dataset.x], on = !v.every(x => F[k].includes(x)); F[k] = F[k].filter(x => !v.includes(x)); if (on) F[k].push(...v); swap = F.symx.length ? 1 : 0; lit(); choose(); });
  const cited = () => $("f-refs").querySelectorAll("button").forEach(b => mark(b, F.refs.includes(+b.dataset.r)));
  $("f-refs").querySelectorAll("button").forEach(b => b.onclick = () => { const v = +b.dataset.r; F.refs = F.refs.includes(v) ? F.refs.filter(x => x !== v) : [...F.refs, v]; if (F.refs.length && F.ref === "new") { F.ref = ""; $("in").querySelectorAll("[data-k=ref] button").forEach(x => mark(x, x.dataset.v === "")); } cited(); choose(); });
  $("f-method").onclick = e => { const m = e.target.dataset.m; if (m == null) return; F.method ^= 1 << m; mark(e.target, !!(F.method >> m & 1)); choose(); };
  const counted = () => $("in").querySelectorAll("[data-c]").forEach(b => { const l = F[b.dataset.c]; mark(b, b.dataset.v === "" ? !l.length : l.includes(+b.dataset.v)); }); counted();
  $("in").querySelectorAll("[data-c]").forEach(b => b.onclick = () => { const k = b.dataset.c, v = +b.dataset.v; F[k] = b.dataset.v === "" ? [] : F[k].includes(v) ? F[k].filter(x => x !== v) : [...F[k], v]; counted(); choose(); });
  let wait = 0; for (const k of ["name", "max", "near"]) $("f-" + k).oninput = e => { F[k] = e.target.value; clearTimeout(wait); wait = setTimeout(choose, 250); };
  $("f-clear").onclick = () => { F = fresh(); swap = 0; choose(); filterPanel(); }; $("f-go").onclick = () => { shut(); toBook(); };
}
function sortPanel() {
  panel(`<h3>Sort</h3><div class="chips" id="s-by">${Object.entries(SORT).map(([k, t]) => `<button data-v="${k}" class="${order === k ? "on" : ""}" aria-pressed="${order === k}">${t}</button>`).join("")}</div>${order === "mix" ? `<p class="hint">Press Shuffled again for a new order.</p>` : `<h4>Direction</h4><div class="chips" id="s-dir"><button data-v="" class="${down ? "" : "on"}">Smallest first</button><button data-v="1" class="${down ? "on" : ""}">Largest first</button></div>`}`, "sort");
  $("s-by").onclick = e => { const v = e.target.dataset.v; if (!v) return; order = v; if (v === "mix") { shuffle(); down = false; } choose(); sortPanel(); toBook(); };
  if ($("s-dir")) $("s-dir").onclick = e => { if (e.target.dataset.v == null) return; down = !!e.target.dataset.v; choose(); sortPanel(); toBook(); };
}
// two shortcuts in the bar, each opens a small selector above it. swap: the one for symmetry is set to the symmetry with exchange
let swap = 0, picked = "";
function symLabel() { if (F.sym.length && F.symx.length) return "Both"; const s = symRead(F[FIELD[swap]], swap); if (!s) return "Several"; const { k, n } = s, m = n > 10 ? "11+" : n; return k < 0 ? n ? `C${m}, D${m}` : "Symmetry" : n ? "CD"[k] + m : k ? "Any D" : "C2+"; }
function quick() {
  const b = (d, on, t) => { const x = $("dock").querySelector(`[data-do=${d}]`); x.classList.toggle("on", on); x.querySelector("span").textContent = t; return x; }; b("paths", F.path !== "", F.path === "" ? "Paths" : PATHS.find(p => p[0] === F.path)[1]);
  const g = b("group", F.sym.length + F.symx.length > 0, symLabel()), u = swap || F.symx.length ? "swap" : "group"; g.querySelector("svg").classList.toggle("wide", u === "swap"); g.querySelector("use").setAttribute("href", "#i-" + u); g.setAttribute("aria-label", `Symmetry${u === "swap" ? " with exchange" : ""}: ${symLabel()}`); if (picked) picker();
}
function picker() {
  const box = $("pick"), b = (a, v, on, t, u = "", off = false) => `<button data-${a}="${v}" aria-pressed="${on}" class="${on ? "on" : ""}"${off ? " disabled" : ""}>${t}${u ? `<small>${u}</small>` : ""}</button>`, had = box.contains(document.activeElement) ? Object.entries(document.activeElement.dataset)[0] : null;
  if (picked === "paths") {
    box.innerHTML = `<h4>Shared path</h4><div class="kinds">${[1, 2, 3].map(j => { const [v, t, u] = PATHS[j]; return b("p", v, F.path === v, t, u); }).join("")}</div><div class="nums">${b("p", "", F.path === "", "Any")}</div>`;
    box.querySelectorAll("button").forEach(e => e.onclick = () => { const v = e.dataset.p; F.path = F.path === v ? "" : v; choose(); toBook(); });
  } else {
    const both = F.sym.length && F.symx.length, list = F[FIELD[swap]], s = !both && symRead(list, swap), { k, n } = s || symRead([]), m = n > 10 ? "11 or more" : n, none = !F.sym.length && !F.symx.length;
    const words = none ? "Choose a letter, a number, or both" : !s ? both ? "One with and one without exchange" : "Chosen in Filter" : k === 0 && n === 1 ? "No symmetry" : k < 0 && n === 1 ? "No symmetry, or one axis" : [k < 0 ? "" : k ? n ? `${m} ${n > 1 ? "axes" : "axis"}` : "Turns and axes" : "Turns only", k === 0 && !n && !swap ? "every body on its own path" : n > 1 ? n > 10 ? "turns by 1/11 or less" : n === 2 ? "half turn" : `turns by 1/${n}` : "", swap ? "with exchange" : ""].filter(Boolean).join(", ");
    box.innerHTML = `<h4>Symmetry</h4><div class="kinds">${b("k", 0, k === 0, "C", "turns only")}${b("k", 1, k === 1, "D", "turns and axes")}${b("x", 1, swap === 1, `<svg class="wide"><use href="#i-swap"/></svg>`, "with exchange", k === 0 && n === 1)}</div><div class="nums">${Array.from({ length: 11 }, (_, i) => b("n", i + 1, n === i + 1, i > 9 ? "11+" : i + 1)).join("")}${b("clear", 1, false, "Any")}</div><p><b>${none ? "Any" : symLabel()}</b><span>${words[0].toUpperCase() + words.slice(1)}</span></p>`;
    box.querySelectorAll("button").forEach(e => e.onclick = () => {
      const t = { k, n, x: swap }, d = e.dataset; if (d.clear) t.k = -1, t.n = 0, t.x = 0; else for (const a of ["k", "n", "x"]) if (d[a] != null) t[a] = t[a] === +d[a] ? a === "k" ? -1 : 0 : +d[a]; if (t.k === 0 && t.n === 1) t.x = 0;
      let set = symSet(t.k, t.n, t.x); if (d.k != null && set.length && set.join() === list.join()) set = [];      // D off in "D1 with exchange": C1 is not offered there, so the number goes too
      swap = t.x; F.sym = swap ? [] : set; F.symx = swap ? set : []; choose(); toBook();
    });
  }
  if (had) box.querySelector(`[data-${had[0]}="${had[1]}"]`)?.focus();
}
function pick(name) { if (name && which) shut(); picked = name; rested = scrollY; $("pick").hidden = !name; $("pick").setAttribute("aria-label", name === "paths" ? "Shared path" : "Symmetry"); for (const d of ["paths", "group"]) $("dock").querySelector(`[data-do=${d}]`).setAttribute("aria-expanded", d === name); if (name) picker(); }

// ---------- panels
let which = "";
function panel(html, name) { pick(""); rested = scrollY; const same = which === name && !$("panel").hidden; $("in").innerHTML = html; $("panel").hidden = false; if (!same) { $("panel").style.animation = "none"; $("panel").offsetWidth; $("panel").style.animation = ""; $("panel").scrollTop = 0; } which = name; beside(); marks(); }
function shut() { $("panel").hidden = true; which = ""; told = () => { }; beside(); marks(); }
function beside() { document.body.classList.toggle("paneled", !$("panel").hidden); $("view").classList.toggle("beside", which === "facts"); $("panel").classList.toggle("low", which === "facts"); P.under = which === "facts" && innerWidth < 800 ? innerHeight * .56 + 6 : 0; if (cur >= 0) P.fit(); }
function marks() { document.querySelectorAll("button[data-do]").forEach(b => { const d = b.dataset.do; if (d !== "paths" && d !== "group") b.classList.toggle("on", d === which || d === "sphere" && P.sphere || d === "axis" && P.lines || d === "lines" && lines); }); }
{ let y0 = null; const g = $("grip"), p = $("panel"); g.onpointerdown = e => { y0 = e.clientY; g.setPointerCapture(e.pointerId); }; g.onpointermove = e => { if (y0 !== null) p.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; };
  g.onpointerup = g.onpointercancel = e => { const d = e.clientY - y0; y0 = null; p.style.transform = ""; if (d > 60 || Math.abs(d) < 5) shut(); }; g.onkeydown = e => { if (e.key === "Enter" || e.key === " ") shut(); }; }
const toast = t => { $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => $("toast").classList.remove("on"), 1800); };
const copy = async (t, what) => { try { await navigator.clipboard.writeText(t); toast(what + " copied"); return true; } catch { toast("Copying is blocked by the browser"); } };

// ---------- one orbit
const P = new Player($("still"), $("live"), { time: f => { if (!P.held) $("time").value = Math.round(1000 * f); } }); P.lines = lines;
// Opening adds one step to the browser's history, going on to other orbits replaces it: one press closes, from anywhere
let leaving = false; const visit = (id, push = true) => { const h = "#" + id; if (push || !location.hash) history.pushState({ in: 1 }, "", h); else history.replaceState(history.state, "", h); route(); }, go = async (i, push) => { await load(volOf(i)); sent = [name(i), i]; visit(sent[0], push); }; let sent = [];
async function route() {
  if (leaving) { leaving = false; if (location.hash) history.replaceState(null, "", location.pathname + location.search); }
  const id = decodeURIComponent(location.hash.slice(1)); let i = -1; if (id) { try { i = sent[0] === id ? sent[1] : await find(id); } catch { lost(); } if (decodeURIComponent(location.hash.slice(1)) !== id) return; } if (i < 0) { if (id) toast(`No orbit is called ${id}`); close(); return; }
  cur = i; pick(""); $("view").hidden = false; document.body.style.overflow = "hidden"; sky.stop(); $("dock").classList.add("away"); document.title = `${id}, Three-Body Catalogue`; $("name").textContent = id;
  $("line").textContent = [`T ${T(i).toFixed(3)}`, `${C.n[i]} syzygies`, `p/q = ${minus(C.p[i] - P0)}/${C.q[i]}`, stable(i) && "stable", path(i) === 2 ? "choreography" : path(i) && "semi-choreography", C.ref[i] ? "published before" : "new"].filter(Boolean).join(", ");
  const at = place(i), nav = (d, k) => $("view").querySelector(`[data-do=${d}]`).disabled = at < 0 || at + k < 0 || at + k >= total(); nav("prev", -1); nav("next", 1);
  if (which === "facts") facts(); else if (which) shut(); try { const o = await orbit(i); if (cur === i) { P.load(trace(o, 8), sym(i), C.n[i], edition); play(P.run); marks(); } } catch { lost(); }
}
function close() { if (cur < 0) return; const i = cur; cur = -1; P.reset(lines); play(P.run); P.stop(); P.wipe(); marks(); $("view").hidden = true; document.body.style.overflow = ""; document.title = "Three-Body Catalogue"; if (which) shut(); enter(0); const at = place(i); if (at >= 0) { const h = cell + CAP(), y = Math.floor(at / cols) * h, v = scrollY - top0() + shift; if (v > y || v + innerHeight < y + h + 150) seekTo(Math.max(0, y - innerHeight * .25)); } scroll(); }
const leave = () => history.state?.in ? (leaving = true, history.back()) : (history.replaceState(null, "", location.pathname + location.search), route());
const step = d => { const at = place(cur); if (at >= 0 && at + d >= 0 && at + d < total()) go(nth(at + d), false).catch(lost); };
// one button goes round: moving, stopped, bodies hidden. It shows what the next press does
function play(on, hide = false) { P.run = on; P.hide = hide; const [i, t] = on ? ["pause", "Pause"] : hide ? ["play", "Play"] : ["hide", "Hide"]; $("pp").setAttribute("href", "#i-" + i); $("view").querySelector("[data-do=play] span").textContent = t; if (P.tr) { P.frame(); P.start(); } }
const PATHWORD = ["None, three separate paths", "Two bodies (semi-choreography)", "All three bodies (choreography)"], STAB = { stable: "Stable", unstable: "Unstable", marginal: "Marginal" };
const inWords = g => { const k = +g.slice(1), t = k === 2 ? "half turn" : `turns by 1/${k}`; return g === "C1" ? "C1 (none)" : `${g} (${g[0] === "C" ? t : `${k} ${k > 1 ? "axes, " + t : "axis"}`})`; };
const START = ["x1", "x2", "vx1", "vy1", "vx2", "vy2"], FORM = {                        // the initial condition as text; everything as strings, so no digit is lost
  txt: o => ["period", "angular_momentum", ...START].map(k => ({ period: "T", angular_momentum: "L" }[k] || k).padEnd(5) + (o[k][0] === "-" ? "" : " ") + o[k]).join("\n"),
  json: o => JSON.stringify(Object.fromEntries(["id", "period", "angular_momentum", ...START].map(k => [k, o[k]])), null, 1),
  csv: o => [["id", "period", "angular_momentum", ...START].join(","), [o.id, o.period, o.angular_momentum, ...START.map(k => o[k])].join(",")].join("\n"),
  py: o => [`# ${o.id}: masses 1, G = 1, energy -1`, "from mpmath import mp, mpf", `mp.dps = ${o.digits + 15}`, `T = mpf("${o.period}")`, `L = mpf("${o.angular_momentum}")`, ...START.map(k => `${k} = mpf("${o[k]}")`), "y1 = y2 = y3 = mpf(0)", "x3, vx3, vy3 = -x1 - x2, -vx1 - vx2, -vy1 - vy2"].join("\n"),
}, FORMNAME = { txt: "Text", json: "JSON", csv: "CSV", py: "Python" };
/** what every part of a name says */
function decode(o) {
  const [, w, p, g, c, n, k] = /^(0|\d+\.\d+)p(\d+)-([CD]\d+)([sc]?)-(\d+)(?:-(\d+))?$/.exec(o.id), [len, no] = w.split("."), m = +g.slice(1), v = +(k || 0) + 1, th = v + (v % 100 > 10 && v % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][v % 10] || "th");
  return [[w, w === "0" ? "Trivial root word" : `Root word with ${len} letter${len === "1" ? "" : "s"}, number ${num(+no)}${o.root_word.length < 25 ? `: ${esc(o.root_word)}` : ""}`], ["p" + p, `Power: the root word ${p === "1" ? "once" : `${p} times`} in one period`],
    [g, g === "C1" ? "No symmetry" : `Symmetry with exchange: ${[m === 2 ? "half turn" : m > 2 ? `turns by 1/${m}` : "", g[0] === "D" ? m === 1 ? "one axis" : `${m} axes` : ""].filter(Boolean).join(", ")}`],
    ...(c ? [[c, c === "c" ? "Choreography: three bodies on one path" : "Semi-choreography: two bodies on one path"]] : []), [n, "Syzygies in one period"], ...(k ? [[k, `The ${th} by period of those that share all this`]] : [])];
}
async function facts() {
  const i = cur; let o; try { o = await full(i); } catch { return lost(); } if (cur !== i) return; const r = index.references[o.reference - 1], f = s => minus(String(+(+s).toPrecision(12)));
  panel(`<h3>Details</h3><dl>${[["Period T", f(o.period)], ["Angular momentum L", f(o.angular_momentum)], ["Syzygies in one period", o.syzygies], ["Rotation p/q", `${minus(o.rotation)}/${o.shape_periods}`], ["Symmetry", inWords(o.symmetry_bodies)], ["Symmetry with exchange", o.symmetry === "C1" ? "None" : inWords(o.symmetry)], ["Shared path", PATHWORD[path(i)]], ["Stability", STAB[o.stability]],
    ["Word", `${o.root_word === "0" ? "trivial" : esc(o.root_word)}, power ${o.power}`], ["Closest approach", o.closest_approach], ["Free fall (all at rest once)", o.free_fall ? "Yes" : "No"], ["Passes an Euler start", o.euler_start ? "Yes" : "No"], ...(r ? [["First published", r[2] ? `<a href="${esc(r[2])}" target="_blank" rel="noopener">${esc(r[0])}</a>` : esc(r[0])]] : [["Found by", esc(o.method)]])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>
    <h4>What the name says</h4><dl class="parts">${decode(o).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>
    <h4>Initial condition</h4><div class="ic"><pre id="ic" tabindex="0" aria-label="Initial condition, ${o.digits} digits"></pre><div class="bar" role="group" aria-label="Format">${Object.keys(FORM).map(k => `<button data-form="${k}" aria-label="${FORMNAME[k]}" title="${FORMNAME[k]}">${icon(k)}<span>${FORMNAME[k]}</span></button>`).join("")}<button id="c-start" aria-label="Copy the initial condition" title="Copy">${icon("copy")}</button></div></div>
    <p class="hint">${o.digits} digits; the box scrolls sideways. Masses 1, G = 1, energy −1. All three bodies start on the x axis, and body 3 follows from the centre of mass at rest. After one period the orbit is back to within ${(+o.closing_error).toExponential(0).replace(/e-(\d+)/, " × 10<sup>−$1</sup>")}.</p>
    <div class="acts"><button id="c-link">Copy link</button></div>`, "facts");
  const fill = () => { $("ic").textContent = FORM[form](o); $("ic").scrollLeft = 0; $("in").querySelectorAll("[data-form]").forEach(b => { b.classList.toggle("on", b.dataset.form === form); b.setAttribute("aria-pressed", b.dataset.form === form); }); }; fill();
  $("in").querySelectorAll("[data-form]").forEach(b => b.onclick = () => { form = b.dataset.form; fill(); });
  $("c-start").onclick = async () => { if (await copy(FORM[form](o) + "\n", FORMNAME[form])) { const u = $("c-start")?.querySelector("use"); u?.setAttribute("href", "#i-done"); setTimeout(() => u?.setAttribute("href", "#i-copy"), 1500); } }; $("c-link").onclick = () => copy(location.href, "Link");
}
$("time").oninput = e => { P.held = true; if (P.hide) play(false); P.seek(e.target.value / 1000); }; $("time").onchange = () => P.held = false;
{ // on the drawing: swipe to the next orbit, or turn the sphere
  let a = null; const c = $("still"); c.onpointerdown = e => { a = [e.clientX, e.clientY, e.clientX, e.clientY]; P.grip = true; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!a) return; if (P.sphere && Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 3) P.turn(e.clientX - a[2], e.clientY - a[3]); a[2] = e.clientX; a[3] = e.clientY; };
  c.onpointerup = e => { if (!a) return; P.grip = false; const x = e.clientX - a[0], y = e.clientY - a[1]; a = null; if (Math.hypot(x, y) < 6) { which ? shut() : play(!P.run); return; } if (P.sphere) return; if (Math.abs(x) > 50 && Math.abs(x) > 1.5 * Math.abs(y)) step(x < 0 ? 1 : -1); else if (y > 90 && y > 1.5 * Math.abs(x)) leave(); }; c.onpointercancel = () => { a = null; P.grip = false; }; }

// ---------- info
function aboutPanel() {
  const row = (i, h, t) => `<div class="how">${icon(i)}<p><b>${h}</b> ${t}</p></div>`;
  panel(`<h3>Info</h3><p class="repo">Paper on arXiv:<br><a href="https://arxiv.org/abs/2612.44942" target="_blank" rel="noopener">arxiv.org/abs/2612.44942</a></p><p class="repo">Data and tools on GitHub:<br><a href="https://github.com/suvakov/three-body-catalogue" target="_blank" rel="noopener">github.com/suvakov/three-body-catalogue</a></p><p>Three equal masses attract each other by gravity and move in a plane. Almost always the motion is chaotic. The orbits collected here are the exceptions: after one period every body is back at its start, and everything repeats.</p>
    <div class="key"><canvas id="k1"></canvas><p style="margin:0">Each body has its own ink. Where paths overlap, the inks mix. When all three bodies share one path, it prints nearly black. A line is thicker where the body is slow.</p></div>
    <h4>The numbers on a picture</h4>
    <div class="key"><div class="plate sample">${face(9, 2, "85.35", "0.41", "name", true)}</div><p style="margin:0">On the left <b>p</b> stands above <b>q</b>, the rotation explained below. On the right are the period <b>T</b> and the angular momentum <b>L</b>, rounded; a plain 0 means exactly zero. The name is at the bottom.</p></div>
    <div class="how star">${icon("new")}<p><b>New</b> orbit, found for this catalogue. Without the star it was published before.</p></div>
    <h4>The bar of the catalogue: view</h4>
    ${row("size", "Size", "changes the size of the pictures.")}${row("sort", "Sort", "puts them in order of period, syzygies, angular momentum or closest approach, or shuffles them.")}${row("axis", "Symmetry", "draws the symmetry of every picture.")}${row("night", "Night", "at the top changes to light on black.")}
    <h4>The bar of the catalogue: filters</h4>
    ${row("filter", "Filter", "chooses orbits by name, shared path, symmetry, angular momentum, rotation p/q, reference, method and more.")}
    ${row("paths", "Paths", "is a shortcut. It opens a selector: all three bodies share one path (choreography), two share one (semi-choreography), or none.")}${row("group", "Symmetry", "is a shortcut too: a letter, a number, and with or without exchange. With exchange, two dots and an arrow join its icon.")}
    <h4>Symmetries</h4><p>A picture is symmetric if a reflection in an axis, or a turn by a part of a full turn, gives the same picture. Sometimes every body then keeps its own path. Sometimes the picture fits only because bodies exchange their paths; this is symmetry with exchange. Every orbit has both: the first is the symmetry where bodies keep their paths, the second also counts exchanges, so it is the same or larger. The second one stands in the name.</p>
    <p><b>C3</b> means turns by 1/3. <b>D3</b> means the same turns and 3 axes. <b>D1</b> is one axis, <b>C1</b> no symmetry. The filter takes the full symmetry of an orbit: one with D3 is found under D3, not also under C3. The letter C alone means turns without axes, so C2 and higher. For one number above 10, type it as a name, such as -D14.</p>
    <p>In the drawings, a <b>dashed</b> axis keeps every body on its own path, and a <b>dotted</b> axis exchanges bodies. The sign in the middle has as many corners as there are turns (a circle for more than 8). It is full if the smallest turn keeps the paths and open if it exchanges bodies. Pictures with turns but no axis have a ring of arrows, one for each turn, dashed or dotted in the same way.</p>
    <h4>Rotation p/q</h4><p>In one period the triangle of the three bodies goes <b>q</b> times through the same shapes. Each time the picture is turned further, by p/q of a full turn. After q times it has made <b>p</b> whole turns, and every body is back at its start. p counts the turns of the line between the red and the blue body; it is negative if this line turns clockwise.</p>
    <h4>One orbit</h4>
    ${row("pause", "Pause, Hide, Play", "is one button. The bodies move, then stop, then disappear so that only the paths stay. A tap on the drawing stops and starts them.")}${row("sphere", "Shape", "shows how the triangle of the three bodies changes its shape, see below.")}${row("axis", "Symmetry", "draws the axes and turns.")}${row("sheet", "Details", "has all numbers and the initial condition.")}
    <p>Swipe sideways for the next orbit, and down to go back.</p>
    <h4>The sphere of shapes</h4><p>Every point of the sphere is one shape of the triangle, whatever its size and direction. On the <b>equator</b> the bodies are in line. At the two <b>poles</b>, marked by small triangles, all sides are equal. The balls in two colours are collisions of these two bodies, which an orbit here never reaches. The rings are Euler points, where the body of that colour is halfway between the others. Each half of a ball looks towards the ring of its own colour.</p><p>The line is the orbit and the large dot the present shape. Below you see the bodies on their orbit in real space, and the three sides of their triangle. Drag to turn the sphere; after a few seconds it turns by itself again. Pause stops it.</p>
    <h4>Initial condition</h4><p>The icons on the left choose text, JSON, CSV or Python; the one on the right copies. Errors grow quickly along most orbits, so calculate with more digits than are given. With ordinary 16-digit numbers most orbits do not close.</p>
    <h4>Names</h4><p>A <b>syzygy</b> is a moment when the three bodies are in line. <b>4.4p1-D2c-6</b> says: word 4.4 to the power 1, symmetry D2, choreography (c; s for semi), 6 syzygies. A last number, if there is one, tells orbits apart that share all this. <b>Details</b> explains the name of every orbit in this way.</p>
    <p>All numbers use masses 1, G = 1 and energy −1.</p><p>First edition, winter 2026: ${N < ALL ? `a sample of ${num(N)} orbits from ${num(ALL)}` : `${num(N)} orbits`}. ${num(N - OLD)} of them are new, and ${num(OLD)} were published before.</p><p style="color:var(--soft)">Style after the Whole Earth Catalog, 1968.</p>`, "about");
  const c = $("k1"), d = dots(); c.width = c.height = 92 * d; draw(c.getContext("2d"), trace(index.key, 5), 46 * d, 46 * d, 42 * d, edition, d);
}

// ---------- buttons
const DO = {
  size() { size = (size + 1) % (phone() ? 4 : 3); const top = Math.max(0, first), inBook = scrollY > 60; lay(true); if (inBook) seekTo(Math.floor(top / cols) * (cell + CAP())); },
  filter: () => which === "filter" ? shut() : filterPanel(), sort: () => which === "sort" ? shut() : sortPanel(), paths: () => pick(picked === "paths" ? "" : "paths"), group: () => pick(picked === "group" ? "" : "group"),
  lines() { lines = !lines; P.lines = lines; marks(); lay(true); toast(lines ? "Symmetry shown" : "Symmetry hidden"); },
  night() { dress(edition === "night" ? "paper" : "night"); lay(true); if (which === "about") aboutPanel(); }, prev: () => step(-1), next: () => step(1), play: () => P.run ? play(false) : P.hide ? play(true) : play(false, true),
  sphere() { P.sphere = !P.sphere; P.rest = 0; marks(); P.fit(); }, axis() { P.lines = !P.lines; marks(); P.fit(); if (P.lines && C.g[cur] === 2) toast("This orbit has no symmetry"); }, facts: () => which === "facts" ? shut() : facts(),
};
document.querySelectorAll("button[data-do]").forEach(b => b.onclick = () => DO[b.dataset.do]());
function dress(e) { edition = e; root.dataset.edition = e; $("night").setAttribute("aria-pressed", e === "night"); marks(); }
$("open").onclick = () => enter(); $("home").onclick = cover; $("about").onclick = () => which === "about" ? shut() : aboutPanel(); $("shut").onclick = leave; $("reset2").onclick = () => { F = fresh(); swap = 0; choose(); };
addEventListener("popstate", route); addEventListener("hashchange", route); addEventListener("resize", () => { if (cur >= 0) P.fit(); sky.fit(); });
addEventListener("keydown", e => { if (/INPUT/.test(e.target.tagName) && e.key !== "Escape") return; if (e.key === "Escape") picked ? pick("") : which ? shut() : cur >= 0 && leave(); if (front && cur < 0 && (["ArrowDown", "PageDown", "End"].includes(e.key) || e.key === " " && e.target.tagName !== "BUTTON")) { e.preventDefault(); enter(); } if (cur < 0 || e.target.id === "ic") return; if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); play(!P.run); } });
history.scrollRestoration = "manual"; dress(edition); choose(); sky.start(); route(); load(volumes[0]).catch(lost);
