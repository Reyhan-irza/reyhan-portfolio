import { Link, useLocation } from "wouter";
import "./not-found.css";

/** The blue screen, minus the lost homework. */
export default function NotFound() {
  const [path] = useLocation();
  return (
    <main className="lost">
      <h1>Halaman tidak ada</h1>
      <p>Kesalahan fatal 404 terjadi waktu buka alamat <b>{path}</b> di komputer ini. Alamat itu nggak ketemu.</p>
      <ul><li>Mungkin salah ketik. Coba cek lagi alamatnya.</li><li>Mungkin halamannya udah dipindah.</li></ul>
      <p>Pencet ini buat lanjut: <Link href="/">Balik ke beranda</Link> <i aria-hidden="true">_</i></p>
    </main>
  );
}
