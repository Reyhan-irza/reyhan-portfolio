const file = (name: string) => `${import.meta.env.BASE_URL}${name}`;

export interface Award {
  /** Suffix of the test ids. The first certificate has none. */
  slug: string;
  short: string;
  title: string;
  result: string;
  place: string;
  date: string;
  text: string;
  href: string;
  download: string;
  format: string;
  image: string;
  srcSet?: string;
  alt: string;
}

export const awards: Award[] = [
  {
    slug: "", short: "LKS", title: "LKS IT Software Solution for Business", result: "Juara I", place: "Kabupaten Agam", date: "2025",
    text: "Saya satu-satunya perwakilan sekolah di LKS IT Software Solution for Business 2025, dan pulang dengan Juara I tingkat Kabupaten Agam.",
    href: file("sertifikat-lks-it-software-solution-2025.pdf"), download: "sertifikat-lks-it-software-solution-2025.pdf", format: "PDF",
    image: file("lks-certificate-preview.webp"), srcSet: `${file("lks-mobile.webp")} 864w, ${file("lks-1180.webp")} 1180w, ${file("lks-certificate-preview.webp")} 1680w`,
    alt: "Sertifikat Juara I Reyhan Irza Alvano di IT Software Solution For Business tingkat Kabupaten Agam tahun 2025.",
  },
  {
    slug: "cadiak-", short: "CADIAK CTF", title: "CADIAK CTF 2026", result: "Juara II", place: "Padang, Sumatera Barat", date: "30 September 2026",
    text: "Lomba keamanan siber dari Dinas Komunikasi, Informatika, dan Statistik Provinsi Sumatera Barat. Saya ikut mewakili SMKN 2 Lubuk Basung.",
    href: file("sertifikat-cadiak-ctf-2026.pdf"), download: "sertifikat-cadiak-ctf-2026.pdf", format: "PDF",
    image: file("cadiak-certificate-preview.webp"), srcSet: `${file("cadiak-mobile.webp")} 864w, ${file("cadiak-1180.webp")} 1180w, ${file("cadiak-certificate-preview.webp")} 1800w`,
    alt: "Sertifikat Juara 2 CADIAK CTF Competition 2026 untuk Reyhan Irza Alvano dari SMKN 2 Lubuk Basung, Padang, 30 September 2026.",
  },
  {
    slug: "pustaka-", short: "Pustaka Digital", title: "Aplikasi Pustaka Digital", result: "Apresiasi inovasi", place: "SMK Negeri 2 Lubuk Basung", date: "Agustus 2026",
    text: "Penghargaan dari sekolah atas pengembangan Aplikasi Pustaka Digital.",
    href: file("sertifikat-apresiasi-inovasi-digital-2026.webp"), download: "sertifikat-apresiasi-inovasi-digital-2026.webp", format: "WebP",
    image: file("pustaka-certificate-preview.webp"), srcSet: `${file("pustaka-mobile.webp")} 864w, ${file("pustaka-1180.webp")} 1180w, ${file("pustaka-certificate-preview.webp")} 1491w`,
    alt: "Sertifikat penghargaan SMK Negeri 2 Lubuk Basung kepada Reyhan Irza Alvano atas pengembangan Aplikasi Pustaka Digital, Agustus 2026.",
  },
  {
    slug: "dicoding-", short: "Dicoding", title: "Data Science dengan Microsoft Fabric", result: "Lulus kelas", place: "Dicoding Indonesia", date: "28 September 2026",
    text: "Menyelesaikan kelas Belajar Penerapan Data Science dengan Microsoft Fabric.",
    href: file("sertifikat-dicoding-microsoft-fabric-2026.jpeg"), download: "sertifikat-dicoding-microsoft-fabric-2026.jpeg", format: "JPEG",
    image: file("sertifikat-dicoding-microsoft-fabric-2026.jpeg"),
    alt: "Sertifikat Dicoding untuk Reyhan Irza Alvano atas kelulusan kelas Belajar Penerapan Data Science dengan Microsoft Fabric, 28 September 2026.",
  },
];
