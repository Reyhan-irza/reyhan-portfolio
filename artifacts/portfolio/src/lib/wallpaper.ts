import clouds from "../assets/art/wallpaper-awan.webp";
import hills from "../assets/art/wallpaper-bukit.webp";
import sea from "../assets/art/wallpaper-laut.webp";

export interface Wallpaper { id: string; name: string; src: string | null; focus: [x: number, y: number] }
export const WALLPAPERS: Wallpaper[] = [
  { id: "laut", name: "Lumba-lumba", src: sea, focus: [.5, .94] },
  { id: "awan", name: "Awan", src: clouds, focus: [.5, .3] },
  { id: "bukit", name: "Bukit", src: hills, focus: [.5, .6] },
  { id: "polos", name: "(Tidak ada)", src: null, focus: [.5, .5] },
];
const KEY = "vierlyk_wallpaper";

/** The wallpaper this visitor chose last time. */
export function savedWallpaper() { try { return WALLPAPERS.find(({ id }) => id === localStorage.getItem(KEY)) ?? WALLPAPERS[0]; } catch { return WALLPAPERS[0]; } }
export function saveWallpaper({ id }: Wallpaper) { try { localStorage.setItem(KEY, id); } catch { /* A private window forgets it. */ } }
