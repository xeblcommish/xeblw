import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/news_/$postId")({
  component: NewsDetailPage,
  head: ({ params }) => ({
    meta: [
      { title: `Story — XEBL` },
      { name: "description", content: `News story #${params.postId}` },
    ],
  }),
});

type News = { id: string; title: string; body: string; category: string; created_at: string; image_url: string | null; body_html: string | null; image_caption: string | null };

function NewsDetailPage() {
  const { postId } = Route.useParams();
  const [post, setPost] = useState<News | null>(null);
  const [recommended, setRecommended] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    supabase.from("news_posts").select("*").eq("id", postId).maybeSingle().then(({ data }) => {
      if (!data) { setNotFound(true); setLoading(false); return; }
      setPost(data as News);
      // Recommended: same category first, then most recent
      supabase.from("news_posts").select("*").neq("id", postId).order("created_at", { ascending: false }).limit(20).then(({ data: rest }) => {
        const all = (rest as News[] | null) ?? [];
        const sameCat = all.filter((n) => n.category === (data as News).category);
        const others = all.filter((n) => n.category !== (data as News).category);
        setRecommended([...sameCat, ...others].slice(0, 4));
        setLoading(false);
      });
    });
  }, [postId]);

  if (loading) return <PageShell><div className="p-12 text-center text-muted-foreground">Loading…</div></PageShell>;
  if (notFound || !post) {
    return (
      <PageShell>
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <h1 className="font-display font-bold text-3xl mb-3">Story not found</h1>
          <Link to="/news" className="text-gold hover:underline">← Back to all news</Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <Link to="/news" className="text-xs text-muted-foreground hover:text-gold">← All news</Link>
        <div className="mt-4 flex items-center gap-3 mb-3">
          <span className="text-[10px] uppercase tracking-wider text-gold font-bold">{post.category}</span>
          <time className="text-[11px] text-muted-foreground font-mono">
            {new Date(post.created_at).toLocaleString()}
          </time>
        </div>
        <h1 className="font-display font-extrabold text-4xl sm:text-5xl mb-6 leading-tight">{post.title}</h1>
        {post.image_url && (
          <figure className="mb-6">
            <img src={post.image_url} alt={post.title} className="w-full max-h-[480px] object-cover rounded-lg border border-border" />
            {post.image_caption && (
              <figcaption className="mt-2 text-xs text-muted-foreground italic text-center">{post.image_caption}</figcaption>
            )}
          </figure>
        )}
        <div className="prose prose-invert max-w-none">
          {post.body_html ? (
            <div className="text-base leading-relaxed text-foreground/90 text-center mx-auto" dangerouslySetInnerHTML={{ __html: post.body_html }} />
          ) : (
            <p className="text-base leading-relaxed text-foreground/90 whitespace-pre-wrap text-center">{post.body}</p>
          )}
        </div>
      </article>

      {recommended.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
          <div className="border-t border-border pt-8">
            <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">Recommended</div>
            <h2 className="font-display font-bold text-2xl mb-5">Keep reading</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recommended.map((n) => (
                <Link
                  key={n.id}
                  to="/news/$postId"
                  params={{ postId: n.id }}
                  className="panel-gold-border overflow-hidden flex flex-col hover:border-gold transition-colors"
                >
                  {n.image_url && <img src={n.image_url} alt="" className="w-full h-32 object-cover" />}
                  <div className="p-4 flex-1 flex flex-col">
                    <span className="text-[10px] uppercase tracking-wider text-gold font-bold mb-1">{n.category}</span>
                    <h3 className="font-display font-bold text-sm line-clamp-3 flex-1">{n.title}</h3>
                    <time className="mt-2 text-[10px] text-muted-foreground font-mono">{new Date(n.created_at).toLocaleDateString()}</time>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </PageShell>
  );
}
