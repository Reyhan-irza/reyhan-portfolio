import type { CSSProperties } from "react";
import { awards } from "../content/awards";
import { projects } from "../content/projects";
import { stages } from "../content/story";
import { contacts } from "../lib/socialLinks";

const link: CSSProperties = { display: "inline-block", paddingBlock: ".45rem", color: "#0000ee", textDecoration: "underline" };
const section: CSSProperties = { paddingBlock: "1rem", borderTop: "2px ridge #fff" };
const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: ".25rem 1.25rem", margin: 0, padding: 0 };
const heading: CSSProperties = { margin: "0 0 .75rem", font: "700 1.75rem/1.2 'Times New Roman', Times, serif" };
const external = (href: string) => (href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" });

/** Everything that matters as a home page of 1998, in the browser's own type and colours, for when the page itself
    fails to start. Inline styles: the sheets may be missing too. */
export default function MotionFallback() {
  return (
    <div style={{ minHeight: "100vh", padding: "clamp(1rem, 4vw, 3rem)", background: "#c0c0c0", color: "#000", font: "400 18px/1.45 'Times New Roman', Times, serif" }}>
      <div style={{ width: "min(100%, 760px)", marginInline: "auto", overflowWrap: "anywhere" }}>
        <header id="home" style={{ paddingBottom: "1rem", textAlign: "center" }}>
          <p role="status" style={{ margin: 0, padding: ".5rem", border: "2px inset #fff", background: "#ffffcc" }}>Halaman animasinya gagal dimuat. Versi sederhana ini isinya tetap lengkap.</p>
          <h1 style={{ ...heading, margin: "1.25rem 0 .5rem", fontSize: "2.6rem" }}>Reyhan Irza Alvano</h1>
          <p>Pelajar TJKT di SMKN 2 Lubuk Basung dan pengembang web.</p>
          <nav aria-label="Bagian halaman" style={{ ...row, justifyContent: "center" }}>
            {[["#projects", "Proyek"], ["#journey", "Perjalanan"], ["#achievement", "Penghargaan"], ["#contact", "Kontak"]].map(([href, name]) => <a key={href} href={href} style={link}>{name}</a>)}
          </nav>
        </header>
        <main>
          <section id="projects" style={section}>
            <h2 style={heading}>Proyek</h2>
            {projects.map(({ id, title, description, demo, live, code }) => (
              <article key={id} style={{ paddingBlock: ".75rem" }}>
                <h3 style={{ margin: 0, fontWeight: 700 }}>{title}</h3>
                <p style={{ margin: ".25rem 0" }}>{description} {demo}</p>
                <p style={row}>
                  <a href={live} {...external(live)} style={link}>Buka {title}</a>
                  {code && <a href={code} {...external(code)} style={link}>Lihat kodenya</a>}
                </p>
              </article>
            ))}
          </section>
          <section id="journey" style={section}>
            <h2 style={heading}>Perjalanan</h2>
            <dl style={{ margin: 0 }}>
              {stages.map(({ id, period, name, text }) => <div key={id} style={{ paddingBlock: ".5rem" }}><dt style={{ fontWeight: 700 }}>{period}, {name}</dt><dd style={{ margin: 0 }}>{text}</dd></div>)}
            </dl>
          </section>
          <section id="achievement" style={section}>
            <h2 style={heading}>Penghargaan</h2>
            {awards.map(({ short, title, result, place, date, href, format }) => (
              <article key={short} style={{ paddingBlock: ".5rem" }}>
                <h3 style={{ margin: 0, fontWeight: 700 }}>{result}, {title}</h3>
                <p style={{ margin: 0 }}>{place}, {date}</p>
                <a href={href} {...external(href)} style={link}>Lihat sertifikat {short} ({format})</a>
              </article>
            ))}
          </section>
          <section id="contact" style={section}>
            <h2 style={heading}>Kontak</h2>
            <ul style={{ ...row, listStyle: "none" }}>
              {contacts.map(({ id, label, handle, href }) => <li key={id}><a href={href} {...external(href)} style={link}>{label}: {handle}</a></li>)}
            </ul>
          </section>
        </main>
      </div>
    </div>
  );
}
