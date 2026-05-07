import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { supabase } from "@/integrations/supabase/client";
import teams from "@/data/teams.json";

export const Route = createFileRoute("/")({
  component: Home,
  head: () => ({
    meta: [
      { title: "XEBL — Live Scores, News & Standings" },
      { name: "description", content: "Home of the Xtreme Earth Basketball League. Live scores, breaking news, 28 teams across 4 divisions on every continent." },
      { property: "og:title", content: "XEBL — Live Scores, News & Standings" },
      { property: "og:description", content: "Live scores, breaking news, and 28 teams from every continent." },
    ],
  }),
});

type News = { id: string; title: string; body: string; category: string; created_at: string };

function Home() {
  const [news, setNews] = useState<News[]>([]);

  useEffect(() => {
    supabase
      .from("news_posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(4)
      .then(({ data }) => setNews((data as News[] | null) ?? []));
  }, []);

  return (
    <PageShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-gold mb-5">
              <span className="size-1.5 rounded-full bg-gold" />
              Season 2026 · Now Underway
            </div>
            <h1 className="font-display font-extrabold text-5xl sm:text-6xl lg:text-7xl leading-[1.02] tracking-tight">
              Basketball,{" "}
              <span className="gold-text">re-engineered</span>
              <br />
              for planet Earth.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-xl leading-relaxed">
              28 teams. 4 divisions across every continent. 5-point arcs from 40 feet.
              No shot clock. Score-based halves. This isn't basketball as you knew it —
              this is the <span className="text-foreground font-semibold">Xtreme Earth Basketball League</span>.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/scores"
                className="px-5 py-3 rounded-md gold-gradient text-[var(--gold-foreground)] font-display font-bold tracking-wide text-sm"
              >
                Live Scoreboard →
              </Link>
              <Link
                to="/rules"
                className="px-5 py-3 rounded-md border border-gold text-gold font-display font-bold tracking-wide text-sm hover:bg-gold hover:text-[var(--gold-foreground)] transition-colors"
              >
                Read the Rulebook
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 max-w-lg">
              <Stat n="28" l="Teams" />
              <Stat n="100" l="Games / season" />
              <Stat n="$100M" l="Salary cap" />
            </div>
          </div>

          <div className="lg:col-span-5 panel-gold-border p-6 sm:p-8">
            <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-3">
              Signature Rule
            </div>
            <h3 className="font-display font-bold text-2xl mb-4">The 5-Point Arc</h3>
            <ScoreArcGraphic />
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              Three permanently marked scoring zones: <span className="text-foreground">3-pt</span> at 19 ft,
              {" "}<span className="text-foreground">4-pt</span> at 30 ft,{" "}
              <span className="text-gold font-semibold">5-pt</span> at 40 ft.
              Take the deep shot. Change the game.
            </p>
          </div>
        </div>
      </section>

      {/* News */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-end justify-between mb-6">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">
              Latest
            </div>
            <h2 className="font-display font-bold text-3xl">From around the league</h2>
          </div>
          <Link to="/news" className="text-sm text-muted-foreground hover:text-gold">
            All news →
          </Link>
        </div>

        {news.length === 0 ? (
          <div className="panel p-10 text-center">
            <p className="text-muted-foreground">
              No stories yet. Sign in as a moderator to publish the first one.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {news.map((n) => (
              <article key={n.id} className="panel-gold-border p-5 flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-gold font-bold mb-2">
                  {n.category}
                </span>
                <h3 className="font-display font-bold text-lg mb-2 line-clamp-2">{n.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-3 flex-1">{n.body}</p>
                <time className="mt-3 text-[11px] text-muted-foreground font-mono">
                  {new Date(n.created_at).toLocaleDateString()}
                </time>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Conferences preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">
          Two Conferences · Four Divisions
        </div>
        <h2 className="font-display font-bold text-3xl mb-6">Every continent. One court.</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {[0, 1].map((conf) => (
            <div key={conf} className="panel p-6">
              <div className="font-display font-bold text-xl mb-1 text-gold">
                {conf === 0 ? "American" : "International"} Conference
              </div>
              <div className="text-xs text-muted-foreground mb-4">
                {conf === 0 ? "North America · South America" : "Eurasia · Africa"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {teams
                  .filter((t) => t.conference === conf)
                  .map((t) => (
                    <span
                      key={t.id}
                      className="text-xs font-mono font-bold px-2 py-1 rounded bg-accent/40 text-foreground"
                      title={`${t.city} ${t.name}`}
                    >
                      {t.shortName}
                    </span>
                  ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 text-center">
          <Link to="/teams" className="text-gold hover:underline text-sm font-semibold">
            Explore all 28 teams →
          </Link>
        </div>
      </section>
    </PageShell>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div>
      <div className="font-display font-extrabold text-3xl gold-text">{n}</div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{l}</div>
    </div>
  );
}

function ScoreArcGraphic() {
  return (
    <svg viewBox="0 0 320 180" className="w-full">
      <defs>
        <linearGradient id="court" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="oklch(0.3 0.05 265)" />
          <stop offset="1" stopColor="oklch(0.22 0.05 265)" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="320" height="180" rx="8" fill="url(#court)" />
      {/* Arcs */}
      <path d="M 160 180 A 50 50 0 0 1 60 180" fill="none" stroke="oklch(0.7 0.03 255)" strokeWidth="1.5" />
      <path d="M 160 180 A 90 90 0 0 1 20 180" fill="none" stroke="oklch(0.75 0.05 255)" strokeWidth="1.5" />
      <path d="M 160 180 A 130 130 0 0 1 -10 180" fill="none" stroke="var(--gold)" strokeWidth="2" />
      {/* Mirror */}
      <path d="M 160 180 A 50 50 0 0 0 260 180" fill="none" stroke="oklch(0.7 0.03 255)" strokeWidth="1.5" />
      <path d="M 160 180 A 90 90 0 0 0 300 180" fill="none" stroke="oklch(0.75 0.05 255)" strokeWidth="1.5" />
      <path d="M 160 180 A 130 130 0 0 0 330 180" fill="none" stroke="var(--gold)" strokeWidth="2" />
      {/* Hoop */}
      <circle cx="160" cy="180" r="5" fill="var(--gold)" />
      {/* Labels */}
      <text x="160" y="155" textAnchor="middle" fill="oklch(0.85 0.02 250)" fontSize="10" fontFamily="JetBrains Mono">3PT · 19ft</text>
      <text x="160" y="115" textAnchor="middle" fill="oklch(0.85 0.02 250)" fontSize="10" fontFamily="JetBrains Mono">4PT · 30ft</text>
      <text x="160" y="60" textAnchor="middle" fill="var(--gold)" fontSize="11" fontWeight="bold" fontFamily="JetBrains Mono">5PT · 40ft</text>
    </svg>
  );
}
