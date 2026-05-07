import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { TeamFlag } from "@/components/TeamFlag";
import { playerById, teamById, teamGames, htFmt, GAMES } from "@/lib/league";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/players/$playerId")({
  component: PlayerPage,
  loader: ({ params }) => {
    const p = playerById(Number(params.playerId));
    if (!p) throw notFound();
    return { player: p };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.player.fn} ${loaderData?.player.ln} — XEBL` },
      { name: "description", content: `Player profile and season stats for ${loaderData?.player.fn} ${loaderData?.player.ln}.` },
    ],
  }),
});

function PlayerPage() {
  const { player: p } = Route.useLoaderData();
  const team = teamById(p.tid);
  const games = useMemo(() => (team ? teamGames(team.id) : []), [team]);
  const potgWins = useMemo(() => GAMES.filter((g) => g.potg === p.id).length, [p.id]);
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    supabase.from("player_photos").select("photo_url").eq("player_id", p.id).maybeSingle().then(({ data }) => {
      setPhoto((data as { photo_url: string } | null)?.photo_url ?? null);
    });
  }, [p.id]);

  const stats: Array<[string, number | string]> = [
    ["GP", p.gp], ["GS", p.gs], ["MIN", p.min],
    ["PTS", p.pts], ["REB", p.reb], ["AST", p.ast],
    ["STL", p.stl], ["BLK", p.blk], ["TO", p.to],
    ["FG%", p.fgPct], ["3P%", p.tpPct], ["FT%", p.ftPct],
    ["4P%", p.fpPct], ["5P%", p.vpPct], ["POTG", potgWins],
  ];

  return (
    <PageShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <Link to={team ? "/teams/$teamId" : "/teams"} params={team ? { teamId: String(team.id) } : undefined as never} className="text-xs text-muted-foreground hover:text-gold">
          ← {team ? `${team.city} ${team.name}` : "All teams"}
        </Link>

        <div className="mt-4 panel-gold-border p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            {photo ? (
              <img src={photo} alt={`${p.fn} ${p.ln}`} className="size-24 rounded-full object-cover shrink-0 border-2 border-gold/40" />
            ) : (
              <div className="size-24 rounded-full gold-gradient flex items-center justify-center text-3xl font-display font-extrabold text-[var(--gold-foreground)] shrink-0">
                {p.fn[0]}{p.ln[0]}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">
                {team ? team.city + " " + team.name : "Free Agent"} · #{p.num || "—"}
              </div>
              <h1 className="font-display font-extrabold text-4xl sm:text-5xl leading-none">
                {p.fn} <span className="text-gold">{p.ln}</span>
              </h1>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                <span>Pos: <span className="text-foreground">{p.pos}</span></span>
                <span>Age: <span className="text-foreground">{p.age}</span></span>
                <span>Ht: <span className="text-foreground">{htFmt(p.ht)}</span></span>
                <span>Wt: <span className="text-foreground">{p.wt} lb</span></span>
                <span>Country: <span className="text-foreground">{p.ctry}</span></span>
                <span>Ovr: <span className="text-gold font-bold">{p.rating}</span></span>
              </div>
            </div>
          </div>
        </div>

        {/* Stat grid */}
        <section className="mt-8">
          <h2 className="font-display font-bold text-2xl mb-3">Season Averages</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-5 gap-2">
            {stats.map(([k, v]) => (
              <div key={k} className="panel p-3 text-center">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</div>
                <div className="font-display font-extrabold text-xl mt-0.5">{v}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            4P / 5P stats display when game data captures shots beyond the 3-point arc. Per-game box scores are not available in the current data export.
          </p>
        </section>

        {/* Team game log */}
        {team && (
          <section className="mt-10">
            <h2 className="font-display font-bold text-2xl mb-3">Team Game Log</h2>
            <p className="text-xs text-muted-foreground mb-3">
              Per-game player box scores aren't in the data export — showing the team's full schedule. Click a game to view.
            </p>
            <div className="panel-gold-border divide-y divide-border/40 max-h-[60vh] overflow-y-auto">
              {games.map((g, i) => {
                const isHome = g.home === team.id;
                const oppId = isHome ? g.away : g.home;
                const opp = teamById(oppId);
                const my = isHome ? g.homeScore : g.awayScore;
                const oppScore = isHome ? g.awayScore : g.homeScore;
                const won = g.winner === team.id;
                const wasPOTG = g.potg === p.id;
                return (
                  <Link
                    key={g.gId}
                    to="/games/$gameId"
                    params={{ gameId: String(g.gId) }}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-accent/20"
                  >
                    <span className="font-mono text-[10px] text-muted-foreground w-10 shrink-0">{i + 1}</span>
                    <span className={"font-mono text-xs font-bold w-6 " + (won ? "text-gold" : "text-[oklch(0.78_0.18_25)]")}>{won ? "W" : "L"}</span>
                    <span className="text-xs text-muted-foreground w-6">{isHome ? "vs" : "@"}</span>
                    {opp && <TeamFlag city={opp.city} size={18} />}
                    <span className="text-sm font-display font-semibold flex-1 truncate">{opp ? `${opp.city} ${opp.name}` : "—"}</span>
                    {wasPOTG && (
                      <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-gold/20 text-gold font-bold">POTG</span>
                    )}
                    <span className="font-mono text-sm tabular-nums">
                      <span className={won ? "text-gold font-bold" : ""}>{my}</span>
                      <span className="text-muted-foreground mx-1">-</span>
                      <span>{oppScore}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </PageShell>
  );
}
