// draws plates away from the page's own thread, so scrolling stays smooth
import { trace } from "./orbit.js"; import { draw, symmetry } from "./paint.js";
let cv;
onmessage = ({ data: { key, orbit, w, half, edition, sym, d } }) => {
  cv = cv || new OffscreenCanvas(w, w); if (cv.width !== w) cv.width = cv.height = w;
  const c = cv.getContext("2d"), y = w / 2 - w * .02; c.clearRect(0, 0, w, w); if (sym) symmetry(c, sym, w / 2, y, half, edition, d);
  draw(c, trace(orbit, w > 500 ? 5 : 3), w / 2, y, half, edition, d);
  const map = cv.transferToImageBitmap(); postMessage({ key, map }, [map]);
};
