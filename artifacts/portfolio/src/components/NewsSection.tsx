import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { SkeletonRow } from "./SkeletonCard";
import Reveal from "./Reveal";

// Real Supabase schema: id, title, category, thumbnail, content, published, created_at
interface News {
  id: number;
  title: string;
  thumbnail: string;
  category: string;
  content: string;
  published: boolean;
  created_at: string;
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function NewsRow({ item }: { item: News }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = item.content.length > 180;

  return (
    <li className="archive-row">
      <time className="archive-row-index" dateTime={item.created_at}>{fmtDate(item.created_at)}</time>
      <div className="grid gap-2 min-w-0">
        <h3 className="archive-row-title">{item.title}</h3>
        <p className="archive-row-text">
          {isLong && !expanded ? item.content.slice(0, 180) + "…" : item.content}
        </p>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="comment-read-more archive-row-more"
            aria-expanded={expanded}
          >
            {expanded ? "Sembunyikan" : "Baca selengkapnya"}
          </button>
        )}
      </div>
      <div className="archive-row-side">
        <span className="archive-row-meta">{item.category}</span>
        {item.thumbnail && (
          <img
            src={item.thumbnail}
            alt=""
            loading="lazy"
            className="archive-row-thumb"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        )}
      </div>
    </li>
  );
}

export default function NewsSection() {
  const [news,    setNews]    = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("news")
          .select("*")
          .eq("published", true)
          .order("created_at", { ascending: false });
        if (error) throw error;
        if (alive && data) setNews(data);
      } catch {
        if (alive) setLoadError(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  return (
    <section id="news" className="relative py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <Reveal as="header" className="archive-heading">
          <div>
            <p className="section-kicker">Latest news</p>
            <h2 className="portfolio-section-heading">News &amp; <span className="project-heading-accent">updates</span></h2>
          </div>
          <p className="archive-heading-description">Updates from projects and things I’m working on.</p>
        </Reveal>

        <div aria-busy={loading}>
          {loading ? (
            <ol className="archive-list">
              {Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)}
            </ol>
          ) : loadError ? (
            <p role="status" className="archive-empty">News could not be loaded right now.</p>
          ) : news.length === 0 ? (
            <p role="status" className="archive-empty">No news has been published yet.</p>
          ) : (
            <Reveal as="ol" className="archive-list" tall>
              {news.map((item) => <NewsRow key={item.id} item={item} />)}
            </Reveal>
          )}
        </div>

        {loading && <p role="status" className="sr-only">Loading news.</p>}
        {!loading && !loadError && news.length > 0 && (
          <p role="status" className="sr-only">
            {news.length} news articles loaded.
          </p>
        )}
      </div>
    </section>
  );
}
