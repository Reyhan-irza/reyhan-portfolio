import { clamp, cloud, gradient, mix, noise, ramp, random, shade, sheet, smooth, smoothPath } from "./kit.js";

const W = 1366, H = 768, SEA = Math.round(H * .335);

/** The lock screen of the billing program: a dolphin resting in the shallows, hills in the haze behind it. */
function sea() {
  const [canvas, c] = sheet(W, H);
  const sky = ramp([[0, "#17326f"], [.45, "#3d6cab"], [.8, "#86a2cd"], [1, "#c2bfd6"]]);
  const water = ramp([[0, "#2a5f95"], [.035, "#2f7bab"], [.12, "#3f9fc3"], [.3, "#66c3d6"], [.55, "#9adfe3"], [.8, "#c3efe9"], [1, "#a5e0e2"]]);
  shade(c, (x, y) => {
    if (y < SEA) {
      const base = sky(y / SEA), hill = 10 + 13 * cloud(x / 210, 3, 4) + 9 * cloud(x / 60, 8, 9), into = SEA - y;
      if (into < hill) { const t = smooth(0, 1, into / hill) * .5 + .26 * noise(x / 26, y / 5, 5); return [mix(138, 186, t), mix(132, 172, t), mix(176, 200, t)]; }
      return base;
    }
    const d = (y - SEA) / (H - SEA), depth = .06 + d, u = (x - W / 2) / depth, v = 34 / depth;
    const colour = water(d), swell = cloud(u / 210 + 9, v * 1.1, 21, 3) - .5, chop = cloud(u / 62 + v * .4, v * 3.2, 33, 3) - .5;
    // Light through the ripples draws a net on the sand.
    const web = 1 - Math.abs(cloud(u / 74 + swell * 1.8, v * 2.4 + swell, 51, 2) * 2 - 1), net = web ** 9 * smooth(.16, .5, d) * (.35 + .65 * noise(x / 160, y / 90, 61));
    const glint = Math.max(0, chop - .16) * 2.4 * (1 - d * .6), dark = swell * 46 * (1 - d * .45) + chop * 34;
    return colour.map((value, i) => clamp(0, 255, value + dark * [.7, .9, .8][i] + net * [74, 52, 40][i] + glint * 120));
  });
  dolphin(c);
  return { canvas };
}

/** Measured on a bottlenose dolphin lying at the surface, snout to the right. */
function dolphin(c) {
  const k = W / 446, at = list => list.map(([x, y]) => [(x + 8) * k, (y - 82) * k]);
  const body = at([[328, 299], [317, 294.6], [309, 291.6], [301, 286.6], [288, 282.4], [268, 279.8], [244, 278.8], [212, 280], [180, 283.4], [150, 288.4], [122, 295.4], [98, 303.4], [76, 311.8], [96, 310.6], [124, 306.6], [156, 304.6], [190, 306], [224, 308.4], [256, 308.6], [282, 306.4], [302, 303.4], [318, 302.8]]);
  const fin = at([[208, 280.6], [199, 275], [187, 266.4], [174.4, 262.8], [178, 270.6], [181, 277.6], [177.6, 284.4], [192, 283.6]]), flipper = at([[268, 303], [261, 310.4], [250, 320.4], [240.6, 323.4], [244, 314], [251, 304.6]]);
  const outline = smoothPath(body), blur = (radius, paint) => { c.save(); c.filter = `blur(${radius}px)`; paint(); c.restore(); };
  const soft = (points, colour, width, radius, closed = false) => blur(radius, () => { c.strokeStyle = colour; c.lineWidth = width; c.lineCap = "round"; c.stroke(smoothPath(at(points), closed)); });
  // Shadow on the sand, and the flipper below the surface.
  c.save(); c.translate(-16 * k, 17 * k); blur(15, () => { c.fillStyle = "rgba(38, 96, 122, .5)"; c.fill(outline); }); c.restore();
  blur(3.2, () => { c.fillStyle = "rgba(52, 84, 108, .82)"; c.fill(smoothPath(flipper)); });
  blur(1.1, () => { c.fillStyle = "#3d4d5f"; c.fill(outline); });
  c.save(); c.clip(outline);
  const y = value => (value - 82) * k;
  c.fillStyle = gradient(c, 0, y(279), 0, y(309), [[0, "#5a6b7d"], [.2, "#3a4858"], [.52, "#4c5b6c"], [.74, "#8695a2"], [1, "#b9c2c6"]]); c.fillRect(0, 0, W, H);
  soft([[318, 300.6], [298, 301], [276, 304.4], [240, 306.4], [200, 304]], "rgba(214, 212, 208, .8)", 11, 7);
  soft([[300, 288.6], [282, 284.4], [256, 282.4], [222, 283.4], [186, 288], [150, 293]], "rgba(168, 188, 206, .75)", 6, 5);
  soft([[322, 299.6], [306, 298.8], [294, 294.4]], "rgba(28, 38, 50, .75)", 3, 2);
  soft([[290, 283.8], [276, 281.8]], "rgba(236, 244, 250, .9)", 3.4, 2); soft([[246, 280.8], [224, 281.4]], "rgba(226, 238, 246, .7)", 2.6, 2);
  // The tail sinks away under the ripples.
  c.fillStyle = gradient(c, 68 * k + 8 * k, 0, 178 * k + 8 * k, 0, [[0, "rgba(112, 198, 212, .96)"], [.5, "rgba(98, 178, 196, .6)"], [1, "rgba(98, 178, 196, 0)"]]); c.fillRect(0, 0, W, H);
  c.restore();
  // Mouth, eye, blowhole.
  c.strokeStyle = "rgba(20, 28, 38, .85)"; c.lineWidth = 1.7; c.stroke(smoothPath(at([[327.6, 299.8], [316, 299.4], [305, 300.4], [299, 299]]), false));
  c.fillStyle = "#0e141b"; c.beginPath(); c.ellipse((293.4 + 8) * k, y(296.4), 4.2, 3.1, .2, 0, 7); c.fill(); c.fillStyle = "#e8f0f4"; c.fillRect((292.8 + 8) * k, y(295.8), 1.7, 1.7);
  c.fillStyle = gradient(c, 0, y(263), 0, y(284), [[0, "#2c3846"], [.7, "#3d4b5b"], [1, "#4a596a"]]); c.fill(smoothPath(fin));
  soft([[205, 279.4], [195, 273.6], [184, 267.4]], "rgba(170, 188, 204, .7)", 3, 2);
  // Rings where the water touches him.
  const rand = random(9);
  for (const [points, alpha] of [[[[334, 302], [312, 306], [282, 310.6], [246, 312.4], [206, 311], [168, 308], [132, 309], [98, 313.6]], .5], [[[342, 305], [312, 311], [276, 316.6], [236, 318], [192, 316], [150, 313.6]], .34], [[[346, 311], [316, 319], [272, 324.6], [226, 326], [178, 322]], .32], [[[150, 285.4], [120, 291.6], [92, 300]], .45], [[[134, 281], [104, 289], [80, 298]], .28]]) {
    c.setLineDash([rand() * 60 + 90, 12, 40, 26]); c.strokeStyle = `rgba(248, 254, 252, ${alpha})`; c.lineWidth = 3; blur(1, () => c.stroke(smoothPath(at(points), false))); c.setLineDash([]);
  }
}

/** A blue sky with clouds, as it came with every Windows 95. */
function clouds() {
  const [canvas, c] = sheet(W, H), blue = ramp([[0, "#2a6fc4"], [.6, "#5b9be0"], [1, "#8fc0ee"]]);
  shade(c, (x, y) => {
    const base = blue(y / H), wide = cloud(x / 330, y / 190, 3, 6), fine = cloud(x / 120 + 4, y / 74, 12, 5), body = smooth(.5, .68, wide * .72 + fine * .3), lit = cloud(x / 330 - .05, y / 190 - .09, 3, 6);
    const white = clamp(0, 1, .9 + (wide - lit) * 2.6);
    return base.map((value, i) => mix(value, [250, 252, 255][i] * white + [120, 150, 200][i] * (1 - white), body));
  });
  return { canvas };
}

/** Green hills under a summer sky. */
function hills() {
  const [canvas, c] = sheet(W, H), blue = ramp([[0, "#2f6fd0"], [.55, "#6ba4e8"], [1, "#cfe4f6"]]);
  const back = x => H * .66 - 46 * Math.sin(x / 420 + .4) - 18 * Math.sin(x / 170), front = x => H * .74 - 120 * Math.sin(x / 520 - .5) - 12 * Math.sin(x / 210 + 2);
  shade(c, (x, y) => {
    const near = y - front(x), far = y - back(x);
    if (near > 0 || far > 0) {
      const over = near > 0, into = over ? near : far, light = cloud(x / 240, y / 120, 8, 4), blade = noise(x / 2.2, y / 5 + into * .02, 14), slope = smooth(0, 260, into);
      const k = .78 + light * .5 + (blade - .5) * .16 - slope * .26;
      return over ? [108 * k, 172 * k, 44 * k] : [92 * k, 156 * k, 62 * k];
    }
    const base = blue(y / (H * .66)), wide = cloud(x / 300 + 2, y / 110, 24, 6), body = smooth(.54, .7, wide) * smooth(0, 90, y);
    return base.map((value, i) => mix(value, [255, 255, 255][i], body * .92));
  });
  return { canvas };
}

export default { "wallpaper-laut": sea, "wallpaper-awan": clouds, "wallpaper-bukit": hills };
