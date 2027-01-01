import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import { supabase } from "@/lib/supabase";
import Icon from "../components/Icon";
import { paper } from "../lib/ink";
import { tellVisitor } from "../lib/operator";
import { gsap, ScrollTrigger } from "../lib/motion";
import { pixel, useWideScreen } from "../lib/pixel";
import { tone } from "../lib/sound";
import Smiley, { SMILEYS, withSmileys } from "./Smiley";
import "./chat-room.css";

// Table "comments": id, username, message, pinned, created_at. Table "replies": id, comment_id, reply_text, admin_name, created_at.
interface Comment { id: number; username: string; message: string; pinned: boolean; created_at: string }
interface Reply { id: number; comment_id: number; reply_text: string; admin_name: string; created_at: string }

const PAGE_SIZE = 10, LONG = 200, MOST_NAMES = 40;
const RATE_KEY = "comment_last_sent", RATE_MS = 60_000;
/** Colours 2, 3, 5, 6 and 12 of every chat program. */
const NICKS = ["#00007f", "#007300", "#7f0000", "#9c009c", "#0000fc"];

const sanitize = (text: string) => text.replace(/<[^>]*>/g, "").replace(/javascript:/gi, "").trim();
/** One person keeps one colour. */
const nickColor = (name: string) => NICKS[[...name.toLowerCase()].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7) % NICKS.length];
// Supabase returns timestamps without a zone: they are UTC.
const time = (ts: string) => new Date(/Z|\+/.test(ts) ? ts : `${ts.replace(" ", "T")}Z`).getTime();
function ago(ts: string) {
  const passed = Date.now() - time(ts);
  if (passed < 60_000) return "Baru saja";
  if (passed < 3_600_000) return `${Math.floor(passed / 60_000)} menit lalu`;
  if (passed < 86_400_000) return `${Math.floor(passed / 3_600_000)} jam lalu`;
  return new Date(time(ts)).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}
const waitLeft = () => { try { return RATE_MS - (Date.now() - Number(localStorage.getItem(RATE_KEY) || 0)); } catch { return 0; } };

/** The heading the way people used to paste one into a channel: letters of full blocks, with a shadow of half-tone ones. */
const BLOCKS: Record<string, string[]> = {
  T: ["#####", "..#..", "..#..", "..#..", "..#.."], I: ["###", ".#.", ".#.", ".#.", "###"], N: ["#...#", "##..#", "#.#.#", "#..##", "#...#"], G: [".####", "#....", "#..##", "#...#", ".####"], A: [".###.", "#...#", "#####", "#...#", "#...#"],
  L: ["#...", "#...", "#...", "#...", "####"], K: ["#..#", "#.#.", "##..", "#.#.", "#..#"], P: ["####.", "#...#", "####.", "#....", "#...."], E: ["####", "#...", "###.", "#...", "####"], S: [".####", "#....", ".###.", "....#", "####."], " ": ["...", "...", "...", "...", "..."],
};
const SHADES = ["#fff", "#0ff", "#0ff", "#009393", "#009393"];
function paste(canvas: HTMLCanvasElement, lines: string[]) {
  const room = Math.floor(canvas.parentElement!.clientWidth / pixel()), wide = (line: string) => [...line].reduce((sum, letter) => sum + BLOCKS[letter][0].length + 1, 0);
  const cell = Math.max(2, Math.min(6, Math.floor((room - 8) / (Math.max(...lines.map(wide)) + 1)))), tall = Math.round(cell * 1.75);
  if (room < 40) return;
  const context = paper(canvas, room, lines.length * tall * 6 + tall);
  context.fillStyle = "#000"; context.fillRect(0, 0, canvas.width, canvas.height);
  for (const shadow of [true, false]) lines.forEach((line, row) => {
    let x = 4; const top = Math.round(tall * .75) + row * tall * 6;
    for (const letter of line) {
      BLOCKS[letter].forEach((pixels, y) => [...pixels].forEach((on, i) => {
        if (on !== "#") return;
        const left = x + i * cell, up = top + y * tall;
        if (!shadow) { context.fillStyle = SHADES[y]; context.fillRect(left, up, cell, tall); return; }
        context.fillStyle = "#4a4a8a";
        for (let b = 0; b < tall; b++) for (let a = 0; a < cell; a++) if ((left + a + up + b) % 2 === 0) context.fillRect(left + a + cell - 1, up + b + Math.round(tall / 2), 1, 1);
      }));
      x += (BLOCKS[letter][0].length + 1) * cell;
    }
  });
}

/** The caption flies out of the taskbar to where the window opens. */
function restore(frame: HTMLElement) {
  const task = [...document.querySelectorAll<HTMLElement>(".task")].find(link => link.getAttribute("href") === "#comments")?.getBoundingClientRect(), to = frame.getBoundingClientRect(), from = task?.width ? task : { left: innerWidth * .3, top: innerHeight - 40, width: innerWidth * .3 };
  const caption = Object.assign(document.createElement("div"), { className: "chat-caption", textContent: "vIRC32" });
  document.body.append(caption);
  return caption.animate([{ transform: `translate(${from.left}px, ${from.top}px)`, width: `${from.width}px` }, { transform: `translate(${to.left}px, ${to.top}px)`, width: `${to.width}px` }], { duration: 280, easing: "steps(9)" }).finished.catch(() => {}).then(() => caption.remove());
}

function Line({ name, at, text, operator = false, pinned = false }: { name: string; at: string; text: string; operator?: boolean; pinned?: boolean }) {
  const [open, setOpen] = useState(false), long = text.length > LONG;
  return (
    <>
      <time dateTime={new Date(time(at)).toISOString()}>[{ago(at)}]</time>{" "}
      <b style={{ "--nick": nickColor(name) } as CSSProperties}>&lt;{operator && "@"}{name}&gt;</b>{" "}
      {withSmileys(long && !open ? `${text.slice(0, LONG).trimEnd()}…` : text)}
      {pinned && <i className="chat-pinned"> *disematkan*</i>}
      {long && <>{" "}<button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Sembunyikan" : "Baca selengkapnya"}</button></>}
    </>
  );
}

/** Komentar: the chat program of every internet café. The newest message is always right above the line you type on. */
export default function ChatRoom() {
  const frame = useRef<HTMLDivElement>(null), title = useRef<HTMLCanvasElement>(null), wide = useWideScreen();
  const log = useRef<HTMLOListElement>(null), form = useRef<HTMLFormElement>(null), field = useRef<HTMLTextAreaElement>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [name, setName] = useState(""), [message, setMessage] = useState("");
  const [error, setError] = useState(""), [sent, setSent] = useState<number | null>(null), [sending, setSending] = useState(false);
  const [query, setQuery] = useState(""), [from, setFrom] = useState<"newest" | "oldest">("newest"), [page, setPage] = useState(1);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const [written, answered] = await Promise.all([
        supabase.from("comments").select("*").order("created_at", { ascending: false }),
        supabase.from("replies").select("*").order("created_at", { ascending: true }),
      ]);
      if (!alive) return;
      if (written.error) console.error("Supabase load error:", written.error);
      if (written.data) setComments(written.data as Comment[]);
      if (answered.data) setReplies(answered.data as Reply[]);
      setStatus(written.error ? "failed" : "ready");
    })();
    return () => { alive = false; };
  }, []);

  useLayoutEffect(() => {
    const canvas = title.current!, draw = () => paste(canvas, wide ? ["TINGGALKAN PESAN"] : ["TINGGALKAN", "PESAN"]);
    draw();
    let width = canvas.parentElement!.clientWidth;
    const observer = new ResizeObserver(([{ contentRect }]) => { if (Math.round(contentRect.width) === width) return; width = Math.round(contentRect.width); requestAnimationFrame(draw); });
    observer.observe(canvas.parentElement!);
    return () => observer.disconnect();
  }, [wide]);
  // The window opens once the scroll gets to it.
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const opening = frame.current!;
      opening.style.clipPath = "inset(0 100% 100% 0)";
      ScrollTrigger.create({ id: "chat", trigger: opening, start: "top 72%", once: true, // Whoever jumped past it finds it open.
        onEnter: () => { const passed = opening.getBoundingClientRect().bottom < innerHeight * .2; void (passed ? Promise.resolve() : restore(opening)).then(() => { opening.style.clipPath = ""; }); } });
      return () => { opening.style.clipPath = ""; };
    });
    return () => media.revert();
  }, []);
  // Messages come in as they enter the screen, one after the other, like on a slow line.
  useLayoutEffect(() => {
    const list = log.current;
    if (status !== "ready" || !list) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lines = list.querySelectorAll("li");
      if (!lines.length) return;
      gsap.set(lines, { clipPath: "inset(0 100% 0 0)" });
      ScrollTrigger.batch(lines, { start: "top 90%", once: true, onEnter: arrived => gsap.to(arrived, { clipPath: "inset(0 0% 0 0)", duration: .36, delay: .3, ease: "steps(16)", stagger: .13, clearProps: "clipPath" }) });
    }, list);
    return () => media.revert();
  }, [status]);
  useLayoutEffect(() => {
    if (sent === null || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    log.current?.querySelector(`[data-comment="${sent}"]`)?.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], { duration: 420, easing: "steps(18)" });
  }, [sent]);

  const wanted = query.trim().toLowerCase();
  const found = comments.filter(({ username, message: text }) => !wanted || username.toLowerCase().includes(wanted) || text.toLowerCase().includes(wanted)).sort((a, b) => time(a.created_at) - time(b.created_at));
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  // Read like a chat, old to new: "newest" counts its pages from the end of the log, "oldest" from the start.
  const end = from === "newest" ? found.length - (page - 1) * PAGE_SIZE : Math.min(found.length, page * PAGE_SIZE);
  const shown = found.slice(from === "newest" ? Math.max(0, end - PAGE_SIZE) : (page - 1) * PAGE_SIZE, end);
  const older = from === "newest" ? page + 1 : page - 1, newer = from === "newest" ? page - 1 : page + 1;
  const names = [...new Map(comments.map(({ username }) => [username.toLowerCase(), username])).values()].sort((a, b) => a.localeCompare(b, "id"));
  const topic = comments.find(({ pinned }) => pinned);
  const search = (text: string) => { setQuery(text); setPage(1); };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setError("");
    const username = sanitize(name), text = sanitize(message), left = waitLeft();
    if (!username) return setError("Nama tidak boleh kosong.");
    if (!text) return setError("Pesan tidak boleh kosong.");
    if (username.length > 50) return setError("Nama maksimal 50 karakter.");
    if (text.length > 500) return setError("Pesan maksimal 500 karakter.");
    if (left > 0) return setError(`Tunggu ${Math.ceil(left / 1000)} detik lagi sebelum kirim komentar baru.`);

    setSending(true);
    const { data, error: refused } = await supabase.from("comments").insert([{ username, message: text }]).select("id, username, message, pinned, created_at").single();
    setSending(false);
    if (refused || !data) {
      console.error("Insert error:", refused);
      return setError("Gagal kirim komentar. Cek koneksi internet, lalu coba lagi.");
    }
    try { localStorage.setItem(RATE_KEY, String(Date.now())); } catch { /* Storage is optional. */ }
    const mine = data as Comment;
    setComments(all => [mine, ...all.filter(({ id }) => id !== mine.id)]);
    setMessage(""); search(""); setFrom("newest"); setSent(mine.id);
    tone({ from: 660, to: 520, length: .11, type: "triangle", volume: .09 }); tone({ from: 440, to: 350, length: .16, type: "triangle", volume: .09, after: .15 });
    tellVisitor("Makasih komentarnya, sudah masuk ke obrolan.");
  };
  const enterSends = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || !matchMedia("(hover: hover)").matches) return;
    event.preventDefault();
    form.current?.requestSubmit();
  };
  const addSmiley = (code: string) => {
    const area = field.current!, at = document.activeElement === area ? area.selectionStart : message.length, before = message.slice(0, at);
    const next = `${before}${before && !/\s$/.test(before) ? " " : ""}${code} ${message.slice(at)}`;
    if (next.length <= 500) setMessage(next);
    area.focus({ preventScroll: true });
  };

  return (
    <section id="comments" className="chat">
      <div ref={frame} className="window chat-window" data-active>
        <div className="window-bar"><Icon name="chat" /><span>vIRC32</span><i className="window-key" data-key="minimize" /><i className="window-key" data-key="maximize" /><i className="window-key" data-key="close" /></div>
        <div className="window-menu" aria-hidden="true"><span>File</span><span>Tools</span><span>DCC</span><span>Commands</span><span>Window</span><span>Help</span></div>
        <div className="chat-tools">
          <span className="chat-channel" aria-hidden="true"><Icon name="chat" />#komentar</span>
          {comments.length > 0 && (
            <div role="search">
              <input className="field" type="search" value={query} onChange={event => search(event.target.value)} aria-label="Cari nama atau isi pesan" placeholder="Cari nama atau isi pesan" />
              <select className="field" value={from} aria-label="Mulai dari" onChange={event => { setFrom(event.target.value as typeof from); setPage(1); }}>
                <option value="newest">Dari yang terbaru</option>
                <option value="oldest">Dari yang pertama</option>
              </select>
            </div>
          )}
        </div>

        <div className="chat-desk">
          <div className="window chat-child" data-active>
            <div className="window-bar"><Icon name="chat" /><span>#komentar [{names.length + 1}] [+nt]{topic && `: ${topic.message}`}</span></div>
            <div className="chat-room">
              <div className="chat-log" aria-busy={status === "loading"}>
                <h2><span className="sr-only">Tinggalkan pesan</span><canvas ref={title} aria-hidden="true" /></h2>
                <p className="chat-system">*** Sekarang ngobrol di #komentar</p>
                {topic && <p className="chat-system">*** Topik: {withSmileys(topic.message)}</p>}
                {status === "loading" && <p role="status" className="chat-system">*** Mengambil pesan…</p>}
                {status === "failed" && <p role="status" className="chat-system chat-wrong">*** Gagal memuat komentar. Cek koneksi internet, lalu muat ulang halaman ini.</p>}
                {status === "ready" && !shown.length && <p role="status" className="chat-system">*** {wanted ? "Tidak ada komentar yang cocok." : "Belum ada komentar. Jadilah yang pertama!"}</p>}
                {older >= 1 && older <= pages && <button type="button" className="btn chat-page" onClick={() => setPage(older)}>Pesan lebih lama</button>}
                <ol ref={log}>
                  {shown.map(({ id, username, message: text, pinned, created_at }) => (
                    <li key={id} data-comment={id}>
                      <div><Line name={username} at={created_at} text={text} pinned={pinned} /></div>
                      {replies.filter(({ comment_id }) => comment_id === id).map(reply => (
                        <div key={reply.id}><Line operator name={reply.admin_name || "Reyhan"} at={reply.created_at} text={`${username}: ${reply.reply_text}`} /></div>
                      ))}
                    </li>
                  ))}
                </ol>
                {newer >= 1 && newer <= pages && <button type="button" className="btn chat-page" onClick={() => setPage(newer)}>Pesan lebih baru</button>}
                {(error || sent !== null) && <p role="status" className={`chat-system${error ? " chat-wrong" : ""}`}>*** {error || "Komentar berhasil dikirim."}</p>}
              </div>
              {names.length > 0 && (
                <ul className="chat-names" aria-label="Yang pernah ngobrol di sini">
                  <li><b>@Reyhan</b></li>
                  {names.slice(0, MOST_NAMES).map(nick => (
                    <li key={nick}><button type="button" aria-pressed={query === nick} title={`Tampilkan pesan ${nick}`} onClick={() => search(query === nick ? "" : nick)}>{nick}</button></li>
                  ))}
                  {names.length > MOST_NAMES && <li>+{names.length - MOST_NAMES} lainnya</li>}
                </ul>
              )}
            </div>
            <form ref={form} className="chat-form" onSubmit={send}>
              <label htmlFor="comment-name">Nama</label>
              <input id="comment-name" className="field" value={name} maxLength={50} autoComplete="nickname" placeholder="Nama kamu" disabled={sending} onChange={event => { setName(event.target.value); setError(""); }} />
              <div className="chat-smileys" role="group" aria-label="Sisipkan emotikon">
                {SMILEYS.map(code => <button key={code} type="button" disabled={sending} onClick={() => addSmiley(code)}><Smiley code={code} /></button>)}
              </div>
              <label htmlFor="comment-message">Pesan</label>
              <textarea ref={field} id="comment-message" className="field" value={message} rows={3} maxLength={500} placeholder="Tulis pesan untuk Reyhan" disabled={sending} onKeyDown={enterSends} onChange={event => { setMessage(event.target.value); setError(""); setSent(null); }} />
              <button type="submit" className="btn btn--main" disabled={sending}>{sending ? "Mengirim…" : "Kirim"}</button>
              <span className="chat-count">{message.length}/500</span>
            </form>
          </div>
        </div>
        <p className="chat-status" role="status">
          <span>{status === "loading" ? "Menyambung…" : status === "failed" ? "Terputus" : wanted ? `${found.length} dari ${comments.length} pesan` : `${comments.length} pesan dari ${names.length} orang`}</span>
          {pages > 1 && <span>Halaman {page} dari {pages}</span>}
        </p>
      </div>
    </section>
  );
}
