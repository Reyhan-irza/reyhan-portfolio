import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { supabase } from "@/lib/supabase";
import Icon, { type SmallIcon } from "@/components/Icon";
import { adminName, isAdminLoggedIn, logoutAdmin } from "@/lib/adminAuth";
import { everySecond } from "@/lib/online";
import { tone } from "@/lib/sound";
import WeekChart from "./WeekChart";
import "./admin.css";

interface Comment { id: number; username: string; message: string; pinned: boolean; created_at: string }
interface Reply { id: number; comment_id: number; reply_text: string; admin_name: string; created_at: string }
interface Visitor { id: number; created_at: string }

const TABS = { summary: "Ringkasan", comments: "Komentar", replies: "Balasan" };
type TabId = keyof typeof TABS;

/** Supabase leaves the time zone off; the times are UTC. */
const asDate = (stamp: string) => new Date(/Z$|\+/.test(stamp) ? stamp : `${stamp.replace(" ", "T")}Z`);
const when = (stamp: string) => asDate(stamp).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const isFresh = (stamp: string) => Date.now() - asDate(stamp).getTime() < 300_000;

const Stamp = ({ at }: { at: string }) => <time dateTime={asDate(at).toISOString()}>{when(at)}</time>;

/** Date and time in the status bar, as every billing program had them. */
function Clock() {
  const cell = useRef<HTMLSpanElement>(null);
  useEffect(() => everySecond(() => { if (cell.current) cell.current.textContent = new Date().toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }); }), []);
  return <span ref={cell} className="desk-clock" />;
}

function lastWeek(rows: { created_at: string }[]) {
  const days = rows.map(({ created_at }) => asDate(created_at).toDateString());
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - i));
    return {
      label: day.toLocaleDateString("id-ID", { weekday: "short" }),
      date: day.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }),
      count: days.filter((other) => other === day.toDateString()).length,
    };
  });
}

/** Comments come from strangers: a leading "=" and the like would run as a formula in a spreadsheet. */
function saveCSV(filename: string, rows: object[]) {
  const cell = (value: unknown) => `"${String(value ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const lines = [Object.keys(rows[0]).join(","), ...rows.map((row) => Object.values(row).map(cell).join(","))];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" }));
  Object.assign(document.createElement("a"), { href: url, download: filename }).click();
  URL.revokeObjectURL(url);
}

function announce({ id, username, message }: Comment) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(`Komentar baru dari ${username}`, { body: message.slice(0, 120), icon: "/profile.jpg", tag: `comment-${id}` });
  }
  tone({ from: 880, to: 440, length: .35, type: "sine", volume: .18 });
}

export default function AdminDashboard() {
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<TabId>("summary");
  const [comments, setComments] = useState<Comment[]>([]);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [visits, setVisits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [live, setLive] = useState(false);
  const [hasNew, setHasNew] = useState(false);
  const [notice, setNotice] = useState<{ text: string; tone: "good" | "bad" } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  /** An answer stays with its comment while the operator looks at another one. */
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [sending, setSending] = useState(false);
  const known = useRef<Set<number> | null>(null);

  const tell = (text: string, failed = false) => setNotice({ text, tone: failed ? "bad" : "good" });
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => { if (!isAdminLoggedIn()) navigate("/admin"); }, [navigate]);

  const load = useCallback(async () => {
    setFetchError("");
    const [said, answered, visited] = await Promise.all([
      supabase.from("comments").select("*").order("created_at", { ascending: false }),
      supabase.from("replies").select("*").order("created_at", { ascending: true }),
      supabase.from("visitors").select("id, created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(1000),
    ]);
    const error = said.error ?? answered.error ?? visited.error;
    if (error) setFetchError(error.code === "42501" ? "Akses ditolak. Cek aturan RLS di Supabase." : `Data gagal dimuat: ${error.message}`);
    if (said.data) {
      if (known.current && said.data.some(({ id }) => !known.current?.has(id))) setHasNew(true);
      known.current = new Set(said.data.map(({ id }) => id));
      setComments(said.data);
    }
    if (answered.data) setReplies(answered.data);
    if (visited.data) { setVisitors(visited.data); setVisits(visited.count ?? visited.data.length); }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("admin-realtime-v2")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "comments" }, ({ new: row }) => {
        const comment = row as Comment;
        if (known.current?.has(comment.id)) return;
        known.current = new Set(known.current).add(comment.id);
        setComments((all) => [comment, ...all.filter(({ id }) => id !== comment.id)]);
        setHasNew(true);
        announce(comment);
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "comments" }, ({ old }) => {
        setComments((all) => all.filter(({ id }) => id !== (old as Comment).id));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "comments" }, ({ new: row }) => {
        setComments((all) => all.map((comment) => (comment.id === (row as Comment).id ? (row as Comment) : comment)));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "replies" }, ({ new: row }) => {
        setReplies((all) => (all.some(({ id }) => id === (row as Reply).id) ? all : [...all, row as Reply]));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "replies" }, ({ old }) => {
        setReplies((all) => all.filter(({ id }) => id !== (old as Reply).id));
      })
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => { void supabase.removeChannel(channel); };
  }, []);

  const open = (next: TabId) => { setTab(next); if (next === "comments") setHasNew(false); };
  const logout = () => { logoutAdmin(); navigate("/admin"); };

  const deleteComment = async (id: number) => {
    if (!confirm("Hapus komentar ini?")) return;
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) { tell("Komentar gagal dihapus.", true); return; }
    setComments((all) => all.filter((comment) => comment.id !== id));
    setReplies((all) => all.filter((reply) => reply.comment_id !== id));
    tell("Komentar dihapus.");
  };

  const togglePin = async ({ id, pinned }: Comment) => {
    const { error } = await supabase.from("comments").update({ pinned: !pinned }).eq("id", id);
    if (error) { tell("Sematan gagal diubah.", true); return; }
    setComments((all) => all.map((comment) => (comment.id === id ? { ...comment, pinned: !pinned } : comment)));
    tell(pinned ? "Sematan dilepas." : "Komentar disematkan.");
  };

  const sendAnswer = async (event: FormEvent, id: number) => {
    event.preventDefault();
    const text = drafts[id]?.trim();
    if (!text) return;
    setSending(true);
    const { data, error } = await supabase.from("replies").insert([{ comment_id: id, reply_text: text, admin_name: adminName() }]).select();
    setSending(false);
    if (error || !data) { tell("Balasan gagal dikirim.", true); return; }
    setReplies((all) => (all.some((reply) => reply.id === data[0].id) ? all : [...all, data[0]]));
    setDrafts((all) => ({ ...all, [id]: "" }));
    tell("Balasan terkirim.");
  };

  const deleteReply = async (id: number) => {
    const { error } = await supabase.from("replies").delete().eq("id", id);
    if (error) { tell("Balasan gagal dihapus.", true); return; }
    setReplies((all) => all.filter((reply) => reply.id !== id));
    tell("Balasan dihapus.");
  };

  const visitWeek = lastWeek(visitors), chosen = comments.find(({ id }) => id === picked) ?? comments[0];
  const answersTo = (id: number) => replies.filter((reply) => reply.comment_id === id);
  const sheets = { summary: ["kunjungan.csv", visitors, "Simpan kunjungan (CSV)"], comments: ["komentar.csv", comments, "Simpan komentar (CSV)"], replies: ["balasan.csv", replies, "Simpan balasan (CSV)"] } as const;
  const [file, rows, saveLabel] = sheets[tab];
  const tool = (icon: SmallIcon, text: string) => <><Icon name={icon} /><span>{text}</span></>;

  return (
    <div className="desk window" data-active="">
      <header>
        <div className="window-bar"><Icon name="computer" /><h1>Komputer operator</h1><Link href="/" className="window-key" data-key="close" aria-label="Tutup, balik ke web" /></div>
        <div className="window-menu" aria-hidden="true"><span>File</span><span>Tools</span><span>View</span><span>Help</span></div>
        <div className="desk-tools">
          <button type="button" onClick={() => void load()}>{tool("refresh", "Muat ulang")}</button>
          <button type="button" disabled={!rows.length} aria-label={saveLabel} onClick={() => saveCSV(file, [...rows])}>{tool("disk", "Simpan CSV")}</button>
          <Link href="/">{tool("globe", "Buka web")}</Link>
          <button type="button" onClick={logout}>{tool("door", "Keluar")}</button>
          <p aria-hidden="true">Warnet Vierlyk</p>
        </div>
        <nav className="desk-tabs" aria-label="Bagian dashboard">
          {(Object.keys(TABS) as TabId[]).map((id) => (
            <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => open(id)}>
              {TABS[id]}{id === "comments" && hasNew && <b>Baru</b>}
            </button>
          ))}
        </nav>
      </header>

      <main className="desk-sheet" data-tab={tab}>
        {fetchError && <p className="desk-error" role="alert">{fetchError}</p>}
        {loading ? <p className="desk-empty">Memuat data...</p> : (
          <>
            {tab === "summary" && (
              <>
                <dl className="desk-counts">
                  <div><dt>Kunjungan</dt><dd>{visits.toLocaleString("id-ID")}</dd></div>
                  <div><dt>Hari ini</dt><dd>{visitWeek[6].count.toLocaleString("id-ID")}</dd></div>
                  <div><dt>Komentar</dt><dd>{comments.length.toLocaleString("id-ID")}</dd></div>
                  <div><dt>Balasan</dt><dd>{replies.length.toLocaleString("id-ID")}</dd></div>
                </dl>
                <div className="desk-charts">
                  <WeekChart title="Kunjungan, 7 hari terakhir" unit="kunjungan" hue="#000080" days={visitWeek} />
                  <WeekChart title="Komentar, 7 hari terakhir" unit="komentar" hue="#008000" days={lastWeek(comments)} />
                </div>
                <section>
                  <h2>Komentar terbaru</h2>
                  {comments.length ? (
                    <ol className="desk-log sunken">
                      {comments.slice(0, 5).map((comment) => (
                        <li key={comment.id}><button type="button" onClick={() => { setPicked(comment.id); open("comments"); }}><Stamp at={comment.created_at} /> <b>{comment.username}</b> {comment.message}</button></li>
                      ))}
                    </ol>
                  ) : <p className="desk-empty">Belum ada komentar.</p>}
                </section>
              </>
            )}

            {tab === "comments" && (!chosen ? <p className="desk-empty">Belum ada komentar.</p> : (
              <>
                <div className="desk-grid sunken">
                  <table data-table="comments">
                    <thead><tr><th aria-label="Dipilih" /><th>No.</th><th>Nama</th><th>Status</th><th>Mulai</th><th>Komentar</th></tr></thead>
                    <tbody>
                      {comments.map((comment) => {
                        const answered = answersTo(comment.id).length > 0, status = isFresh(comment.created_at) ? "Baru" : answered ? "Dibalas" : "Belum dibalas";
                        return (
                          <tr key={comment.id} data-chosen={comment.id === chosen.id || undefined} onClick={() => setPicked(comment.id)}>
                            <th aria-hidden="true" />
                            <td data-cell="station">{comment.id}</td>
                            <td data-cell="user"><button type="button" aria-pressed={comment.id === chosen.id}>{comment.username}</button></td>
                            <td data-cell={answered ? "ready" : "active"}>{status}{comment.pinned && <span className="desk-pinned">, disemat</span>}</td>
                            <td data-cell="time"><Stamp at={comment.created_at} /></td>
                            <td>{comment.message}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <section className="desk-detail" aria-label={`Komentar dari ${chosen.username}`}>
                  <div className="desk-read sunken">
                    <p className="desk-meta"><b>{chosen.username}</b><Stamp at={chosen.created_at} /></p>
                    <p className="desk-text">{chosen.message}</p>
                    {answersTo(chosen.id).map((reply) => (
                      <div key={reply.id} className="desk-reply">
                        <p className="desk-meta"><b>{reply.admin_name || "Developer"}</b><Stamp at={reply.created_at} /></p>
                        <p className="desk-text">{reply.reply_text}</p>
                        <button type="button" onClick={() => void deleteReply(reply.id)}>Hapus balasan</button>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={(event) => void sendAnswer(event, chosen.id)}>
                    <textarea className="field" aria-label={`Balasan untuk ${chosen.username}`} placeholder="Tulis balasan" value={drafts[chosen.id] ?? ""} onChange={(event) => setDrafts({ ...drafts, [chosen.id]: event.target.value })} />
                    <div className="desk-keys">
                      <button type="submit" className="btn btn--main" disabled={sending || !drafts[chosen.id]?.trim()}>{sending ? "Mengirim..." : "Kirim balasan"}</button>
                      <button type="button" className="btn" onClick={() => void togglePin(chosen)}>{chosen.pinned ? "Lepas sematan" : "Sematkan"}</button>
                      <button type="button" className="btn" onClick={() => void deleteComment(chosen.id)}>Hapus</button>
                    </div>
                  </form>
                </section>
              </>
            ))}

            {tab === "replies" && (!replies.length ? <p className="desk-empty">Belum ada balasan.</p> : (
              <div className="desk-grid sunken">
                <table data-table="replies">
                  <thead><tr><th aria-label="Hapus" /><th>No.</th><th>Operator</th><th>Untuk</th><th>Mulai</th><th>Balasan</th></tr></thead>
                  <tbody>
                    {replies.map((reply) => (
                      <tr key={reply.id}>
                        <th><button type="button" aria-label={`Hapus balasan nomor ${reply.id}`} onClick={() => void deleteReply(reply.id)}>X</button></th>
                        <td data-cell="station">{reply.id}</td>
                        <td data-cell="user">{reply.admin_name || "Developer"}</td>
                        <td data-cell="ready">{comments.find(({ id }) => id === reply.comment_id)?.username ?? "-"}</td>
                        <td data-cell="time"><Stamp at={reply.created_at} /></td>
                        <td>{reply.reply_text}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </>
        )}
      </main>

      <footer className="desk-status">
        <p role="status" data-tone={notice?.tone}>{notice?.text ?? `Operator: ${adminName()}`}</p>
        <Clock />
        <span>{fetchError ? "Supabase bermasalah" : loading ? "Menghubungi Supabase" : "Supabase terhubung"}</span>
        <span>{live ? "Langsung: ON" : "Langsung: OFF"}</span>
      </footer>
    </div>
  );
}
