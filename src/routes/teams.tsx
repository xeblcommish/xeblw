import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { TeamFlag } from "@/components/TeamFlag";
import { TEAMS, CONFERENCES, DIVISIONS, teamRecord } from "@/lib/league";

export const Route = createFileRoute("/teams")({
  component: TeamsPage,
  head: () => ({
    meta: [
      { title: "Teams — XEBL" },
      { name: "description", content: "Browse all 24 XEBL franchises with rosters, season records and stats." },
      { property: "og:title", content: "Teams — XEBL" },
      { property: "og:description", content: "All XEBL teams across the American and International conferences." },
    ],
  }),
});

function TeamsPage() {
  return (
    <PageShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">
          {TEAMS.length} Franchises · One Planet
        </div>
        <h1 className="font-display font-extrabold text-5xl mb-10">Teams</h1>

        {[0, 1].map((conf) => (
          <div key={conf} className="mb-12">
            <div className="flex items-baseline gap-3 mb-6">
              <h2 className="font-display font-bold text-2xl text-gold">{CONFERENCES[conf]} Conference</h2>
              <span className="text-xs text-muted-foreground font-mono">
                {TEAMS.filter((t) => t.conference === conf).length} teams
              </span>
            </div>

            {[0, 1, 2, 3]
              .filter((d) => (conf === 0 ? d < 2 : d >= 2))
              .map((div) => (
                <div key={div} className="mb-8">
                  <h3 className="font-display font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3">
                    {DIVISIONS[div]} Division
                  </h3>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {TEAMS.filter((t) => t.division === div).map((t) => {
                      const r = teamRecord(t.id);
                      return (
                        <Link
                          key={t.id}
                          to="/teams/$teamId"
                          params={{ teamId: String(t.id) }}
                          className="panel p-4 hover:border-gold/60 hover:bg-accent/20 transition-colors block"
                        >
                          <div className="flex items-center gap-3">
                            <TeamFlag city={t.city} size={48} className="shadow-md" />
                            <div className="min-w-0 flex-1">
                              <div className="font-display font-bold text-sm leading-tight truncate">
                                {t.city}
                              </div>
                              <div className="text-foreground/90 text-sm font-semibold truncate">
                                {t.name}
                              </div>
                              <div className="text-[10px] text-muted-foreground truncate">
                                {t.arena || "—"}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono text-[10px] font-bold text-gold">
                                {t.shortName}
                              </div>
                              <div className="font-mono text-[11px] text-muted-foreground mt-1">
                                {r.w}-{r.l}
                              </div>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>
        ))}
      </div>
    </PageShell>
  );
}
