import { dither } from "/src/lib/pixel.ts";
import { PAGE, writeDate } from "/src/room/calendar.ts";
import { credit } from "./credits.js";
import { picture, sheet } from "./kit.js";

/** The link preview: the room with the station's title on, and the name over it. Chat apps show it as small as a stamp. */
async function preview() {
  const W = 600, H = 315, [small, c] = sheet(W, H), [room, backdrop, title] = await Promise.all(["/room/wide.webp", "/brand/cinematic/ident.webp", "/brand/cinematic/full.webp"].map(picture));
  const height = 352, top = -16, tube = [W / 2 - height * .3957 / 2, top + height * (.5 + .0344 - .2953 / 2), height * .3957, height * .2953];
  c.imageSmoothingQuality = "high"; c.drawImage(room, (W - height * 2) / 2, top, height * 2, height);
  c.save(); c.translate((W - height * 2) / 2, top); c.scale(height / 540, height / 540); c.transform(...PAGE); writeDate(c, new Date(1998, 7, 17)); c.restore();
  c.drawImage(backdrop, ...tube); c.drawImage(title, ...tube);
  const { canvas: name } = credit(["VIERLYKIRK"], 1100, 150, 156)(), width = 540; c.drawImage(name, (W - width) / 2, H - 98, width, width * name.height / name.width);
  dither(c, [9, 9, 8]);
  const [canvas, large] = sheet(W * 2, H * 2); large.imageSmoothingEnabled = false; large.drawImage(small, 0, 0, W * 2, H * 2);
  return { canvas, type: "image/jpeg", quality: .84 };
}
export default { "/opengraph": preview };
