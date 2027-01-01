import type { SmallIcon } from "../components/Icon";

/** The sections of the page from top to bottom. Theme, taskbar, start menu and footer read from here. */
export const sections = [
  { id: "home", name: "Beranda", icon: "computer" },
  { id: "technology-bands", name: "Teknologi", icon: "game" },
  { id: "projects", name: "Proyek", icon: "folder" },
  { id: "about", name: "Tentang", icon: "mic" },
  { id: "journey", name: "Perjalanan", icon: "trail" },
  { id: "achievement", name: "Penghargaan", icon: "printer" },
  { id: "contact", name: "Kontak", icon: "phone" },
  { id: "portfolio-rating", name: "Rating", icon: "exam" },
  { id: "comments", name: "Komentar", icon: "chat" },
  { id: "music", name: "Lagu", icon: "cassette" },
] as const satisfies readonly { id: string; name: string; icon: SmallIcon }[];
