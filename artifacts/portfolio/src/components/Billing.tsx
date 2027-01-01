import { useEffect, useRef, useState } from "react";
import { clock, everySecond, online } from "../lib/online";
import { popUp } from "../lib/operator";
import { scrollToSection } from "../lib/scroll";
import SectionMarquee from "./SectionMarquee";
import "./billing.css";

interface Key { name: string; under: number; hint?: string; press?: () => void }
const go = (section: string) => () => scrollToSection(section);

/** The login keys of a warnet's billing program. Here each one leads somewhere. */
const KEYS: Key[] = [
  { name: "Personal", under: 0, hint: "kenalan sama saya", press: go("#about") },
  { name: "Group", under: 0, hint: "ngobrol di komentar", press: go("#comments") },
  { name: "Game", under: 1, hint: "main gimbot", press: go("#technology-bands") },
  { name: "Paket", under: 0, hint: "lihat proyek saya", press: go("#projects") },
  { name: "Member", under: 0, hint: "kasih rating", press: go("#portfolio-rating") },
  { name: "Pre-Paid", under: 1 },
  { name: "Admin ##", under: 0, hint: "khusus operator", press: () => popUp("Yang ini khusus operator. Pelanggan cukup pencet Personal.", "LOGIN ADMIN", "stop") },
  { name: "Panduan", under: 2, hint: "cara pakai", press: () => popUp("Personal: tentang saya. Group: komentar. Game: gimbot. Paket: proyek. Member: rating.", "Panduan") },
];
type Warning = "tidak" | "30" | "60" | "sendiri";

/** The client window of a billing program: banner, name of the warnet, login keys and a time warning that really goes off. */
export default function Billing() {
  const time = useRef<HTMLElement>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [warning, setWarning] = useState<Warning>("tidak"), [minutes, setMinutes] = useState(45);

  useEffect(() => everySecond(() => { if (time.current) time.current.textContent = clock(online()); }), []);
  const limit = warning === "tidak" ? 0 : warning === "sendiri" ? minutes : Number(warning);
  useEffect(() => {
    if (!limit) return;
    let rang = online() >= limit * 60;
    return everySecond(() => {
      if (rang || online() < limit * 60) return;
      rang = true;
      popUp(`Udah ${limit} menit online. Istirahatin mata dulu, tagihannya tetap Rp 0.`, "Time Warning", "warning");
    });
  }, [limit]);

  const radio = (value: Warning, label: string) => (
    <label><input type="radio" name="time-warning" checked={warning === value} onChange={() => setWarning(value)} /><i aria-hidden="true" />{label}</label>
  );
  return (
    <div className="billing" role="group" aria-label="Billing warnet">
      <p className="billing-banner"><b>BillingVierlyk</b> <span>DeskPro6 1998</span></p>
      <div className="billing-place">
        <p>Warnet Vierlyk</p>
        <SectionMarquee text="Student Developer · Lubuk Basung, Sumatera Barat" />
        <p className="billing-time">{hint ?? <>Lama online <b ref={time}>00:00:00</b> <span>Rp 0</span></>}</p>
      </div>
      <div className="billing-panel">
        <div className="billing-keys">
          {KEYS.map(({ name, under, hint: about, press }) => (
            <button key={name} type="button" disabled={!press} onClick={press} data-billing-key={name.toLowerCase()} aria-label={about ? `${name}: ${about}` : name}
              onPointerEnter={() => about && setHint(`${name}: ${about}`)} onPointerLeave={() => setHint(null)} onFocus={() => about && setHint(`${name}: ${about}`)} onBlur={() => setHint(null)}>
              <span>{name.slice(0, under)}<u>{name[under]}</u>{name.slice(under + 1)}</span>
            </button>
          ))}
        </div>
        <div className="billing-warning" role="radiogroup" aria-label="Time Warning">
          <p className="billing-station">WS - 07</p>
          <p aria-hidden="true">Time Warning</p>
          {radio("tidak", "Tidak (No)")}{radio("30", "Menit 30")}{radio("60", "Menit 60")}
          <div>{radio("sendiri", "Menit")}<input className="field" type="number" min={1} max={600} value={minutes} aria-label="Menit pilihan sendiri"
            onChange={event => { setMinutes(Math.min(600, Math.max(1, Number(event.target.value) || 1))); setWarning("sendiri"); }} /></div>
        </div>
      </div>
    </div>
  );
}
