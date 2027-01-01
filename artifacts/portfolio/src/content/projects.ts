/** Every project on the site: the projects section, the tapes in the 3D room and the static fallback read from here. */
export interface Project {
  id: "vireon" | "tjkt" | "nmart" | "kopi" | "porto";
  title: string;
  /** Short name on the spine of the tape. */
  tape: string;
  kind: string;
  description: string;
  /** Set on concepts that are not the official site of the business they show. */
  demo?: string;
  live: string;
  code?: string;
  tech: string[];
  color: string;
  ink: string;
}

export const projects: Project[] = [
  {
    id: "vireon", title: "VIREON Library", tape: "VIREON", kind: "Perpustakaan digital",
    description: "Sistem perpustakaan untuk mengelola buku, anggota, peminjaman, dan laporan. Pembaca bisa mencari koleksi, mengajukan pinjaman, dan memantau statusnya tanpa kartu kertas.",
    live: "https://vireon-lib.vercel.app", code: "https://github.com/Reyhan-irza/Library",
    tech: ["React", "TypeScript", "Supabase", "GSAP"], color: "#ffd02b", ink: "#16133d",
  },
  {
    id: "tjkt", title: "TJKT", tape: "TJKT", kind: "Website jurusan",
    description: "Pengenalan jurusan Teknik Jaringan Komputer dan Telekomunikasi di SMKN 2 Lubuk Basung: bidang yang dipelajari, fasilitas, kegiatan, dan arah kariernya.",
    live: "https://tjkt-tech.vercel.app", code: "https://github.com/Reyhan-irza/TJKT",
    tech: ["React", "TypeScript", "GSAP", "Lenis"], color: "#2f49e8", ink: "#ffffff",
  },
  {
    id: "nmart", title: "N'Mart Swalayan", tape: "N'MART", kind: "Website swalayan",
    description: "Rancangan untuk swalayan dengan cabang di Lubuk Basung dan Painan: promo mingguan, pesan antar lewat WhatsApp, info cabang, dan lowongan.",
    demo: "Contoh rancangan, belum menjadi website resmi N'Mart.",
    live: "https://nmart-demo.vercel.app", tech: ["HTML", "CSS", "JavaScript", "GSAP"], color: "#ff5a40", ink: "#16133d",
  },
  {
    id: "kopi", title: "Kopi 4 Mata", tape: "KOPI 4 MATA", kind: "Website kafe",
    description: "Pilih menu dan langsung jadi pesan WhatsApp, cek cabang yang sedang buka, hitung paket hemat, sampai booking meja.",
    demo: "Konsep demo, bukan situs resmi Kopi 4 Mata.",
    live: "https://kopi-4-mata-demo.vercel.app", tech: ["HTML", "CSS", "JavaScript", "GSAP"], color: "#f3f2fc", ink: "#16133d",
  },
  {
    id: "porto", title: "Vierlykirk", tape: "VIERLYKIRK", kind: "Portofolio ini",
    description: "Situs yang sedang kamu buka: ruang keluarga 90-an dengan TV yang bisa dimasuki, gimbot yang bisa dimainkan, dan buku tamu di ujungnya.",
    live: "https://www.vierlykirk.my.id/", code: "https://github.com/Reyhan-irza/reyhan-portfolio",
    tech: ["React", "TypeScript", "GSAP", "Three.js", "Supabase"], color: "#12805a", ink: "#ffffff",
  },
];

const preview = (id: Project["id"], name: string) => `${import.meta.env.BASE_URL}project-previews/${id}-${name}.webp`;
export const previewOf = (id: Project["id"], kind: "desktop" | "hp" | "tv") => preview(id, kind);
/** The long strips come in two widths: on most screens the small one is sharp enough, and there is far less of it to unpack. */
export const previewSet = (id: Project["id"], kind: "desktop" | "hp") => {
  const [small, large] = kind === "desktop" ? [720, 1200] : [220, 440];
  return `${preview(id, `${kind}-${small}`)} ${small}w, ${preview(id, kind)} ${large}w`;
};
