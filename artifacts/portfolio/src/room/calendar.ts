const MONTHS = ["JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI", "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER"];

/** Where its page lies in public/room/wide.webp, 1080 by 540, as scripts/render-room-stills.mjs prints it. The tall picture ends before it. */
export const PAGE = [.2346, .006, -.0122, .236, 830.54, 88.54] as const;

/**
 * Writes a date on the calendar of the living room, a page of 288 by 400. The 3D room and the picture that stands in
 * for it both use this, so the day does not change when one takes over from the other.
 */
export function writeDate(page: CanvasRenderingContext2D, date = new Date()) {
  page.save();
  // Ink, not paint: the lamplight on the paper shows through it.
  page.globalCompositeOperation = "multiply"; page.textAlign = "center";
  page.fillStyle = "rgb(192 47 41)"; page.font = "bold 270px 'Times New Roman', serif"; page.fillText(String(date.getDate()), 144, 292, 272);
  page.fillStyle = "rgb(26 24 93)"; page.font = "bold 46px 'Times New Roman', serif"; page.fillText(MONTHS[date.getMonth()], 144, 366, 264);
  page.restore();
}
