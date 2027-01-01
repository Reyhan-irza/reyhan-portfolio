export type RoomTier = "live" | "still";

/**
 * Which version of the room this device gets. "live" is the three.js room; phones,
 * software renderers, data savers and small windows keep the pre-rendered picture and
 * never download three.js. Override for testing with ?room=live or ?room=still.
 */
export function pickRoomTier(): RoomTier {
  if (typeof window === "undefined") return "still";
  const forced = new URLSearchParams(location.search).get("room");
  if (forced === "live" || forced === "still") return forced;
  const query = (value: string) => matchMedia(value).matches;
  if (query("(prefers-reduced-motion: reduce)")) return "still";
  if (!query("(min-width: 1024px) and (min-aspect-ratio: 5/4) and (hover: hover) and (pointer: fine)")) return "still";
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  // Not "3g": a fast line is called that too when the servers are slow to answer, as they are for the first visitor in a while.
  if (device.connection?.saveData || /2g/.test(device.connection?.effectiveType ?? "")) return "still";
  if ((device.deviceMemory ?? 8) < 4 || (device.hardwareConcurrency ?? 8) < 4) return "still";
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) return "still";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software|basic render/i.test(renderer) ? "still" : "live";
  } catch { return "still"; }
}
