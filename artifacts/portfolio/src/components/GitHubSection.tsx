import { useState, useEffect } from "react";
import { Github, Star, GitFork, ArrowUpRight } from "lucide-react";
import { SkeletonRow } from "./SkeletonCard";
import Reveal from "./Reveal";

const GITHUB_USERNAME = "Reyhan-irza";

interface Repo {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  topics: string[];
  updated_at: string;
  homepage: string | null;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  if (days < 365) {
    const months = Math.floor(days / 30);
    return `${months} months ago`;
  }
  const years = Math.floor(days / 365);
  return `${years} years ago`;
}

function RepoRow({ repo, index }: { repo: Repo; index: number }) {
  const meta = [repo.language, ...repo.topics.slice(0, 2)].filter(Boolean);

  return (
    <li>
      <a href={repo.html_url} target="_blank" rel="noopener noreferrer" className="repo-row">
        <span className="repo-row-index">{String(index + 1).padStart(2, "0")}</span>
        <span className="repo-row-main">
          <span className="repo-row-name">{repo.name}</span>
          {repo.description && <span className="repo-row-description">{repo.description}</span>}
          {meta.length > 0 && <span className="repo-row-meta">{meta.join("  ·  ")}</span>}
        </span>
        <span className="repo-row-side">
          {repo.stargazers_count > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3 w-3" aria-hidden="true" />{repo.stargazers_count}</span>}
          {repo.forks_count > 0 && <span className="inline-flex items-center gap-1"><GitFork className="h-3 w-3" aria-hidden="true" />{repo.forks_count}</span>}
          <span>{formatDate(repo.updated_at)}</span>
          <ArrowUpRight className="repo-row-arrow h-4 w-4" aria-hidden="true" />
        </span>
      </a>
    </li>
  );
}

export default function GitHubSection() {
  const [repos,   setRepos]   = useState<Repo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(false);
  const [stats,   setStats]   = useState<{ public_repos: number; followers: number; following: number } | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [repoRes, userRes] = await Promise.all([
          fetch(`https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=6&type=public`),
          fetch(`https://api.github.com/users/${GITHUB_USERNAME}`),
        ]);
        if (!repoRes.ok || !userRes.ok) throw new Error("GitHub API error");
        const [repoData, userData] = await Promise.all([repoRes.json(), userRes.json()]);
        if (alive) {
          setRepos(repoData.filter((r: Repo) => !r.name.includes(".github")));
          setStats({ public_repos: userData.public_repos, followers: userData.followers, following: userData.following });
          setLoading(false);
        }
      } catch {
        if (alive) { setError(true); setLoading(false); }
      }
    })();
    return () => { alive = false; };
  }, []);

  return (
    <section id="github" className="relative py-24 px-6">
      <div className="max-w-6xl mx-auto">

        <Reveal as="header" className="github-heading">
          <div>
            <p className="section-kicker">Code / projects</p>
            <h2 className="portfolio-section-heading">GitHub</h2>
          </div>
          <p className="github-description">A few repositories and experiments I’m working on.</p>
        </Reveal>

        {/* Stats bar */}
        {stats && (
          <Reveal className="github-stats">
            {[
              { label: "Repositori", value: stats.public_repos },
              { label: "Pengikut",    value: stats.followers    },
              { label: "Mengikuti",    value: stats.following    },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-2xl font-black text-[#a43f2d] tabular-nums">{value}</p>
                <p className="text-[#6d6a62] text-sm mt-0.5">{label}</p>
              </div>
            ))}
          </Reveal>
        )}

        {/* Repo grid */}
        <div aria-busy={loading}>
        {loading ? (
          <ol className="repo-list">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}
          </ol>
        ) : error ? (
          <p role="status" className="border border-white/10 px-5 py-6 text-sm text-neutral-400">
            Data GitHub belum bisa dimuat. Tautan profil tetap tersedia di bawah.
          </p>
        ) : repos.length === 0 ? (
          <p role="status" className="border border-white/10 px-5 py-6 text-sm text-neutral-400">
            No public repositories to show.
          </p>
        ) : (
          <Reveal as="ol" className="repo-list" tall>
            {repos.map((r, i) => <RepoRow key={r.id} repo={r} index={i} />)}
          </Reveal>
        )}
        </div>
        {loading && <p role="status" className="sr-only">Loading public GitHub repositories.</p>}
        {!loading && !error && repos.length > 0 && (
          <p role="status" className="sr-only">
            {repos.length} repositori publik berhasil dimuat.
          </p>
        )}

        <div className="github-profile-link">
          <a
            href={`https://github.com/${GITHUB_USERNAME}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"
          >
            <Github className="w-4 h-4" /> View all on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
