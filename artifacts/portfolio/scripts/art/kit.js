/** Tools the drawings share. */
export const sheet = (width, height) => { const canvas = Object.assign(document.createElement("canvas"), { width, height }); return [canvas, canvas.getContext("2d", { willReadFrequently: true })]; };
export const random = (seed = 1) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const clamp = (low, high, value) => Math.min(high, Math.max(low, value));
export const smooth = (low, high, value) => { const t = clamp(0, 1, (value - low) / (high - low)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const rgb = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
/** A colour along a list of [place, colour] stops. */
export const ramp = stops => { const list = stops.map(([at, hex]) => [at, rgb(hex)]); return t => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, from] = list[i], [b, to] = list[i + 1], k = clamp(0, 1, (t - a) / (b - a)); return from.map((value, c) => mix(value, to[c], k)); }; };
const hash = (x, y, seed) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y, seed = 1) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return mix(mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), u), mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), u), v); };
export const cloud = (x, y, seed = 1, octaves = 5) => { let sum = 0, size = .5, total = 0; for (let i = 0; i < octaves; i++) { sum += noise(x, y, seed + i * 7) * size; total += size; size *= .5; x *= 2.03; y *= 2.03; } return sum / total; };
/** Paints every pixel with a function that returns [red, green, blue]. */
export const shade = (context, colour, top = 0, bottom = context.canvas.height) => { const { width } = context.canvas, image = context.createImageData(width, bottom - top); for (let y = top, i = 0; y < bottom; y++) for (let x = 0; x < width; x++, i += 4) { const c = colour(x, y); image.data[i] = c[0]; image.data[i + 1] = c[1]; image.data[i + 2] = c[2]; image.data[i + 3] = 255; } context.putImageData(image, 0, top); };
export const picture = async source => { const image = new Image(); image.src = source; await image.decode(); return image; };
export const gradient = (context, x0, y0, x1, y1, stops) => { const fill = context.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, colour]) => fill.addColorStop(at, colour)); return fill; };
/** A closed smooth line through points. */
export const smoothPath = (points, closed = true) => { const path = new Path2D(), n = points.length, at = i => (closed ? points[(i + n) % n] : points[clamp(0, n - 1, i)]); path.moveTo(...points[0]); for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; path.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } if (closed) path.closePath(); return path; };
