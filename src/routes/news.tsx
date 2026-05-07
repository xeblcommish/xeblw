import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/news")({
  component: NewsPage,
  head: () => ({
    meta: [
      { title: "News — XEBL" },
      { name: "description", content: "Breaking news, recaps, trades, and analysis from across the Xtreme Earth Basketball League." },
      { property: "og:title", content: "News — XEBL" },
      { property: "og:description", content: "Breaking news from the XEBL." },
    ],
  }),
});

type News = { id: string; title: string; body: string; category: string; created_at: string; image_url: string | null };

function NewsPage() {
  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("news_posts")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setNews((data as News[] | null) ?? []);
        setLoading(false);
      });
  }, []);

  return (
    <PageShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">
          The Wire
        </div>
        <h1 className="font-display font-extrabold text-5xl mb-8">News & Updates</h1>

        {loading ? (
          <div className="text-muted-foreground">Loading…</div>
        ) : news.length === 0 ? (
          <div className="panel p-12 text-center">
            <p className="text-muted-foreground">No news posted yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {news.map((n) => (
              <Link
                key={n.id}
                to="/news/$postId"
                params={{ postId: n.id }}
                className="panel-gold-border overflow-hidden block hover:border-gold transition-colors"
              >
                {n.image_url && (
                  <img
                    src={n.image_url}
                    alt={n.title}
                    loading="lazy"
                    className="w-full max-h-[420px] object-cover"
                  />
                )}
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-[10px] uppercase tracking-wider text-gold font-bold">
                      {n.category}
                    </span>
                    <time className="text-[11px] text-muted-foreground font-mono">
                      {new Date(n.created_at).toLocaleString()}
                    </time>
                  </div>
                  <h2 className="font-display font-bold text-2xl mb-3">{n.title}</h2>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap line-clamp-4">{n.body}</p>
                  <div className="mt-3 text-xs text-gold font-bold">Read more →</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
