import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { TeamFlag } from "@/components/TeamFlag";
import { TEAMS, DIVISIONS, CONFERENCES, teamRecord } from "@/lib/league";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/standings")({
  component: StandingsPage,
  head: () => ({
    meta: [
      { title: "Standings — XEBL" },
      { name: "description", content: "Live standings for all XEBL franchises by division and conference." },
      { property: "og:title", content: "Standings — XEBL" },
      { property: "og:description", content: "Current XEBL standings by division and conference." },
    ],
  }),
});

type RecRow = { team_id: number; wins: number; losses: number; points_for: number; points_against: number; clinch: string | null };

const CLINCH_LABELS: Record<string, { label: string; color: string }> = {
  e: { label: "e", color: "text-[oklch(0.65_0.18_25)]" },
  x: { label: "x", color: "text-gold" },
  y: { label: "y", color: "text-gold" },
  p: { label: "p", color: "text-[oklch(0.7_0.15_200)]" },
};

function StandingsPage() {
  const [view, setView] = useState<"conference" | "division">("division");
  const [rec, setRec] = useState<Record<number, RecRow>>({});

  useEffect(() => {
    const load = () => supabase.from("team_records").select("*").then(({ data }) => {
      const map: Record<number, RecRow> = {};
      ((data as RecRow[] | null) ?? []).forEach((r) => { map[r.team_id] = r; });
      setRec(map);
    });
    load();
    const ch = supabase.channel("standings_pg").on("postgres_changes", { event: "*", schema: "public", table: "team_records" }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const rows = useMemo(() => {
    return TEAMS.map((t) => {
      const computed = teamRecord(t.id);
      const ov = rec[t.id];
      const w = ov?.wins ?? computed.w;
      const l = ov?.losses ?? computed.l;
      const pf = ov?.points_for ?? computed.pf;
      const pa = ov?.points_against ?? computed.pa;
      const gp = w + l;
      return { ...t, w, l, pf, pa, gp, pct: gp ? w / gp : 0, diff: pf - pa, clinch: ov?.clinch ?? null };
    });
  }, [rec]);

  const groups = useMemo(() => {
    if (view === "conference") {
      return [0, 1].map((conf) => ({
        title: `${CONFERENCES[conf]} Conference`,
        sub: conf === 0 ? "North & South America" : "Eurasia & Africa",
        rows: rows.filter((t) => t.conference === conf).sort((a, b) => b.pct - a.pct || b.diff - a.diff),
      }));
    }
    return [0, 1, 2, 3].map((div) => ({
      title: DIVISIONS[div],
      sub: div < 2 ? "American Conference" : "International Conference",
      rows: rows.filter((t) => t.division === div).sort((a, b) => b.pct - a.pct || b.diff - a.diff),
    }));
  }, [view, rows]);

  return (
    <PageShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">
          Season 2026
        </div>
        <h1 className="font-display font-extrabold text-5xl mb-3">Standings</h1>
        <p className="text-muted-foreground mb-6 max-w-2xl">
          Sorted by win %, with point-differential tiebreaker. Mod-edited records take precedence over the schedule.
        </p>

        <div className="flex items-center gap-1 mb-6 panel inline-flex p-1 rounded-md">
          <button
            onClick={() => setView("division")}
            className={"px-4 py-1.5 text-xs font-display font-bold uppercase tracking-wider rounded " + (view === "division" ? "gold-gradient text-[var(--gold-foreground)]" : "text-muted-foreground hover:text-foreground")}
          >
            Division
          </button>
          <button
            onClick={() => setView("conference")}
            className={"px-4 py-1.5 text-xs font-display font-bold uppercase tracking-wider rounded " + (view === "conference" ? "gold-gradient text-[var(--gold-foreground)]" : "text-muted-foreground hover:text-foreground")}
          >
            Conference
          </button>
        </div>

        <div className={view === "conference" ? "grid lg:grid-cols-2 gap-6" : "grid md:grid-cols-2 gap-6"}>
          {groups.map((g, i) => (
            <div key={i} className="panel-gold-border p-5">
              <h2 className="font-display font-bold text-lg mb-1">{g.title}</h2>
              <div className="text-[10px] uppercase tracking-wider text-gold mb-4">{g.sub}</div>
              <div className="space-y-1">
                <div className="grid grid-cols-12 gap-2 text-[10px] uppercase tracking-wider text-muted-foreground font-bold pb-2 border-b border-border">
                  <span className="col-span-1">#</span>
                  <span className="col-span-6">Team</span>
                  <span className="col-span-1 text-right">W</span>
                  <span className="col-span-1 text-right">L</span>
                  <span className="col-span-1 text-right">PCT</span>
                  <span className="col-span-2 text-right">DIFF</span>
                </div>
                {g.rows.map((t, idx) => {
                  const c = t.clinch ? CLINCH_LABELS[t.clinch] : null;
                  return (
                    <Link
                      key={t.id}
                      to="/teams/$teamId"
                      params={{ teamId: String(t.id) }}
                      className="grid grid-cols-12 gap-2 text-sm py-1.5 hover:bg-accent/30 rounded px-1 -mx-1"
                    >
                      <span className="col-span-1 font-mono text-muted-foreground">{idx + 1}</span>
                      <span className="col-span-6 flex items-center gap-2 min-w-0">
                        <TeamFlag city={t.city} size={20} />
                        <span className="truncate">{t.city} {t.name}</span>
                        {c && <span className={"text-[10px] font-mono font-bold " + c.color}>-{c.label}</span>}
                      </span>
                      <span className="col-span-1 text-right font-mono">{t.w}</span>
                      <span className="col-span-1 text-right font-mono">{t.l}</span>
                      <span className="col-span-1 text-right font-mono text-muted-foreground">
                        {t.pct.toFixed(3).replace(/^0/, "")}
                      </span>
                      <span className={"col-span-2 text-right font-mono " + (t.diff > 0 ? "text-gold" : t.diff < 0 ? "text-[oklch(0.78_0.18_25)]" : "text-muted-foreground")}>
                        {t.diff > 0 ? "+" : ""}{t.diff}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 text-[11px] text-muted-foreground flex flex-wrap gap-x-5 gap-y-1">
          <span><span className="text-gold font-bold">x</span> — clinched playoff berth</span>
          <span><span className="text-gold font-bold">y</span> — clinched division</span>
          <span><span className="text-[oklch(0.7_0.15_200)] font-bold">p</span> — clinched play-in</span>
          <span><span className="text-[oklch(0.65_0.18_25)] font-bold">e</span> — eliminated</span>
        </div>
      </div>
    </PageShell>
  );
}
