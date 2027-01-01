import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import Icon from "@/components/Icon";
import PixelArt from "@/components/PixelArt";
import { isAdminLoggedIn, loginAdmin } from "@/lib/adminAuth";
import { savedWallpaper } from "@/lib/wallpaper";
import "./admin.css";

export default function AdminLogin() {
  const [, navigate] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [wallpaper] = useState(savedWallpaper);

  useEffect(() => {
    if (isAdminLoggedIn()) navigate("/admin/dashboard");
  }, [navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) { setError("Nama dan kata sandi harus diisi."); return; }
    setLoading(true);
    if (await loginAdmin(username.trim(), password)) navigate("/admin/dashboard");
    else setError("Login gagal. Cek lagi nama dan kata sandinya.");
    setLoading(false);
  };

  return (
    <main className="login">
      {wallpaper.src && <PixelArt className="login-wallpaper" src={wallpaper.src} width={1366} height={768} cover={wallpaper.focus} eager />}
      <div className="window login-window" data-active="" data-wrong={error ? "" : undefined}>
        <div className="window-bar"><h1>Login operator</h1></div>
        <form className="login-form" onSubmit={submit}>
          <label htmlFor="operator-name">Nama</label>
          <input id="operator-name" className="field" autoComplete="username" value={username} disabled={loading} onChange={(event) => { setUsername(event.target.value); setError(""); }} />
          <label htmlFor="operator-password">Kata sandi</label>
          <input id="operator-password" className="field" type={visible ? "text" : "password"} autoComplete="current-password" value={password} disabled={loading} onChange={(event) => { setPassword(event.target.value); setError(""); }} />
          <label className="login-show"><input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} /><Icon name={visible ? "checkOn" : "check"} />Tampilkan kata sandi</label>
          {error && <p className="login-error" role="alert">{error}</p>}
          <div className="login-keys">
            <button type="submit" className="btn btn--main" disabled={loading}>{loading ? "Memeriksa..." : "Masuk"}</button>
            <Link href="/" className="btn">Kembali ke web</Link>
          </div>
        </form>
      </div>
    </main>
  );
}
