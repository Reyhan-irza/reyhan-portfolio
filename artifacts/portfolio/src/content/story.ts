/** School years and what happened in them. The journey scene and the static fallback read from here. */
export interface Stage {
  id: "tk" | "sd" | "mts" | "smk" | "next";
  level: string;
  name: string;
  period: string;
  text: string;
  /** Facts inside the question blocks of the game. */
  extras: string[];
}

export const stages: Stage[] = [
  { id: "tk", level: "TK", name: "Taman Kanak-kanak", period: "2014–2015", text: "Pertama kali penasaran sama komputer, gara-gara warnet.", extras: [] },
  { id: "sd", level: "SD", name: "Sekolah Dasar", period: "2015–2021", text: "Makin sering mampir ke warnet, dan makin betah di depan layar.", extras: ["Waktu itu saya belum punya komputer sendiri."] },
  { id: "mts", level: "MTs", name: "Madrasah Tsanawiyah", period: "2021–2024", text: "Masa pandemi. Mulai ngoprek Python dan bikin bot WhatsApp.", extras: ["Awalnya buat cari penghasilan tambahan dari kegiatan online."] },
  {
    id: "smk", level: "SMK", name: "SMK Negeri 2 Lubuk Basung", period: "2024–sekarang",
    text: "Jurusan TJKT. Juara I LKS IT Software Solution for Business tingkat Kabupaten Agam, lalu juara II CADIAK CTF.",
    extras: ["LKS itu saya ikuti tanpa pernah belajar C# sebelumnya.", "Saya satu-satunya perwakilan sekolah di lomba itu."],
  },
  { id: "next", level: "Berikutnya", name: "Full-stack dan AI", period: "Masih jalan", text: "Tujuan saya: jadi pengembang web full-stack yang benar-benar paham AI.", extras: [] },
];
