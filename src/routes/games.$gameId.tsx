import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { TeamFlag } from "@/components/TeamFlag";
import { GAMES, teamById, playerById, teamRoster, dayOfGame, dateOfDay, fmtDayLong, fmtTime12, type LeaguePlayer } from "@/lib/league";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/games/$gameId")({
  component: GamePage,
  head: ({ params }) => ({
    meta: [
      { title: `Game #${params.gameId} — XEBL` },
      { name: "description", content: `XEBL game #${params.gameId}` },
    ],
  }),
});

type Override = {
  g_id: number;
  home_score: number | null; away_score: number | null;
  day_index: number | null; game_time: string | null;
  home_team_id: number | null; away_team_id: number | null;
  playoff_round: string | null; playoff_label: string | null;
  tv_network: string | null;
};
type AddedGame = {
  id: string; g_id: number; day_index: number;
  home_team_id: number; away_team_id: number;
  home_score: number | null; away_score: number | null;
  game_time: string | null;
  playoff_round: string | null; playoff_label: string | null;
  tv_network: string | null;
};
type ResolvedGame = {
  gId: number;
  homeId: number; awayId: number;
  homeScore: number | null; awayScore: number | null;
  day: number;
  gameTime: string | null;
  playoffRound: string | null; playoffLabel: string | null;
  tvNetwork: string | null;
  potg: number;
  hasFinalScore: boolean;
};

function GamePage() {
  const { gameId } = Route.useParams();
  const gId = Number(gameId);
  const { isMod } = useAuth();
  const [resolved, setResolved] = useState<ResolvedGame | null>(null);
  const [loading, setLoading] = useState(true);
  const [boxOverrides, setBoxOverrides] = useState<Record<number, BoxOv>>({});
  const [photos, setPhotos] = useState<Record<number, string>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const base = GAMES.find((x) => x.gId === gId);
      const [ovRes, addedRes] = await Promise.all([
        supabase.from("game_overrides").select("*").eq("g_id", gId).maybeSingle(),
        supabase.from("schedule_added_games").select("*").eq("g_id", gId).maybeSingle(),
      ]);
      if (cancelled) return;
      const ov = ovRes.data as Override | null;
      const added = addedRes.data as AddedGame | null;
      let r: ResolvedGame | null = null;
      if (base) {
        const hs = ov?.home_score ?? base.homeScore;
        const as = ov?.away_score ?? base.awayScore;
        const day = ov?.day_index ?? dayOfGame(gId);
        const hasFinal = (ov?.home_score != null && ov?.away_score != null) || (hs > 0 || as > 0);
        r = {
          gId,
          homeId: ov?.home_team_id ?? base.home,
          awayId: ov?.away_team_id ?? base.away,
          homeScore: hasFinal ? hs : null,
          awayScore: hasFinal ? as : null,
          day,
          gameTime: ov?.game_time ?? null,
          playoffRound: ov?.playoff_round ?? null,
          playoffLabel: ov?.playoff_label ?? null,
          tvNetwork: ov?.tv_network ?? null,
          potg: base.potg,
          hasFinalScore: hasFinal,
        };
      } else if (added) {
        const hasFinal = added.home_score != null && added.away_score != null;
        r = {
          gId,
          homeId: added.home_team_id, awayId: added.away_team_id,
          homeScore: hasFinal ? added.home_score : null,
          awayScore: hasFinal ? added.away_score : null,
          day: added.day_index,
          gameTime: added.game_time,
          playoffRound: added.playoff_round,
          playoffLabel: added.playoff_label,
          tvNetwork: added.tv_network,
          potg: -1,
          hasFinalScore: hasFinal,
        };
      }
      setResolved(r);
      setLoading(false);
      if (r) {
        supabase.from("box_score_overrides").select("*").eq("g_id", gId).then(({ data }) => {
          const m: Record<number, BoxOv> = {};
          ((data as BoxOv[] | null) ?? []).forEach((b) => { m[b.player_id] = b; });
          setBoxOverrides(m);
        });
        supabase.from("player_photos").select("player_id, photo_url").then(({ data }) => {
          const m: Record<number, string> = {};
          ((data as { player_id: number; photo_url: string }[] | null) ?? []).forEach((p) => { m[p.player_id] = p.photo_url; });
          setPhotos(m);
        });
      }
    })();
    return () => { cancelled = true; };
  }, [gId]);

  const homeRoster = useMemo(() => resolved ? teamRoster(resolved.homeId) : [], [resolved]);
  const awayRoster = useMemo(() => resolved ? teamRoster(resolved.awayId) : [], [resolved]);

  const saveBoxRow = async (row: BoxRow) => {
    if (!resolved) return;
    const payload = {
      g_id: resolved.gId, player_id: row.id,
      min: row.boxMin, pts: row.boxPts, reb: row.boxReb, ast: row.boxAst,
      stl: row.boxStl, blk: row.boxBlk, to_: row.boxTo,
      fgm: row.boxFgm, fga: row.boxFga, tpm: row.boxTpm, tpa: row.boxTpa,
      ftm: row.boxFtm, fta: row.boxFta, fpm: row.boxFpm, fpa: row.boxFpa,
      vpm: row.boxVpm, vpa: row.boxVpa,
    };
    const { error } = await supabase.from("box_score_overrides").upsert(payload as never, { onConflict: "g_id,player_id" });
    if (!error) setBoxOverrides((prev) => ({ ...prev, [row.id]: payload as BoxOv }));
  };

  if (loading) return <PageShell><div className="p-12 text-center text-muted-foreground">Loading…</div></PageShell>;
  if (!resolved) {
    return (
      <PageShell>
        <div className="max-w-md mx-auto px-4 py-20 text-center">
          <h1 className="font-display font-bold text-3xl mb-3">Game not found</h1>
          <Link to="/scores" className="text-gold hover:underline">← Back to scores</Link>
        </div>
      </PageShell>
    );
  }

  const home = teamById(resolved.homeId);
  const away = teamById(resolved.awayId);
  if (!home || !away) {
    return <PageShell><div className="p-12 text-center text-muted-foreground">Team data missing.</div></PageShell>;
  }

  const hasFinal = resolved.hasFinalScore;
  const homeScore = resolved.homeScore ?? 0;
  const awayScore = resolved.awayScore ?? 0;
  const homeWin = hasFinal && homeScore > awayScore;
  const potg = hasFinal && resolved.potg !== -1 ? playerById(resolved.potg) : null;

  const homeRosterStats = homeRoster.map((p) => mapPlayerStats(p, boxOverrides[p.id], resolved.potg));
  const awayRosterStats = awayRoster.map((p) => mapPlayerStats(p, boxOverrides[p.id], resolved.potg));

  const dateStr = fmtDayLong(dateOfDay(resolved.day));

  return (
    <PageShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <Link to="/scores" className="text-xs text-muted-foreground hover:text-gold">← All scores</Link>

        <div className="mt-4 panel-gold-border p-6 sm:p-8">
          <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-2 text-center">
            Game #{resolved.gId} · {hasFinal ? "Final" : dateStr}
            {resolved.playoffRound && (
              <span className="ml-2 normal-case tracking-normal">· {resolved.playoffRound}{resolved.playoffLabel ? ` · ${resolved.playoffLabel}` : ""}</span>
            )}
            {resolved.tvNetwork && (
              <span className="ml-2 normal-case tracking-normal text-muted-foreground">· {resolved.tvNetwork}</span>
            )}
          </div>
          {!hasFinal && (
            <div className="text-center text-xs text-muted-foreground mb-3">
              {fmtTime12(resolved.gameTime) || "Time TBD"}
            </div>
          )}
          <div className="grid grid-cols-3 items-center gap-4">
            <Side team={away} score={hasFinal ? awayScore : null} winner={hasFinal && !homeWin} side="Away" />
            <div className="text-center">
              <div className="font-display font-extrabold text-2xl text-muted-foreground">vs</div>
            </div>
            <Side team={home} score={hasFinal ? homeScore : null} winner={homeWin} side="Home" />
          </div>
        </div>

        {potg && (
          <div className="mt-6 panel p-5 flex items-center gap-4">
            <PlayerAvatar player={potg} photo={photos[potg.id]} size={56} />
            <div className="flex-1">
              <div className="text-[10px] uppercase tracking-wider text-gold font-bold">Player of the Game</div>
              <Link to="/players/$playerId" params={{ playerId: String(potg.id) }} className="font-display font-bold text-lg hover:text-gold">
                {potg.fn} {potg.ln}
              </Link>
              <div className="text-xs text-muted-foreground">
                {potg.pos} · Season Avg {potg.pts} PPG · {potg.reb} RPG · {potg.ast} APG
              </div>
            </div>
          </div>
        )}

        {/* Player stats (season averages) */}
        <PlayerStatsTable team={away} rows={awayRosterStats} photos={photos} isMod={isMod} onSave={saveBoxRow} />
        <PlayerStatsTable team={home} rows={homeRosterStats} photos={photos} isMod={isMod} onSave={saveBoxRow} />
      </div>
    </PageShell>
  );
}

type BoxOv = {
  g_id: number; player_id: number;
  min: number | null; pts: number | null; reb: number | null; ast: number | null;
  stl: number | null; blk: number | null; to_: number | null;
  fgm: number | null; fga: number | null; tpm: number | null; tpa: number | null;
  ftm: number | null; fta: number | null; fpm: number | null; fpa: number | null;
  vpm: number | null; vpa: number | null;
};

type BoxRow = LeaguePlayer & {
  boxPts: number; boxReb: number; boxAst: number; boxStl: number; boxBlk: number; boxMin: number; boxTo: number;
  boxFgm: number; boxFga: number; boxTpm: number; boxTpa: number; boxFtm: number; boxFta: number;
  boxFpm: number; boxFpa: number; boxVpm: number; boxVpa: number;
  potg: boolean; confirmed: boolean;
};

function mapPlayerStats(p: LeaguePlayer, ov: BoxOv | undefined, potgId: number): BoxRow {
  const c = !!ov;
  return {
    ...p,
    boxMin: ov?.min ?? Math.round(p.min),
    boxPts: ov?.pts ?? Math.round(p.pts),
    boxReb: ov?.reb ?? Math.round(p.reb),
    boxAst: ov?.ast ?? Math.round(p.ast),
    boxStl: ov?.stl ?? Math.round(p.stl),
    boxBlk: ov?.blk ?? Math.round(p.blk),
    boxTo: ov?.to_ ?? Math.round(p.to),
    boxFgm: ov?.fgm ?? Math.round(p.fgm),
    boxFga: ov?.fga ?? Math.round(p.fga),
    boxTpm: ov?.tpm ?? Math.round(p.tpm),
    boxTpa: ov?.tpa ?? Math.round(p.tpa),
    boxFtm: ov?.ftm ?? Math.round(p.ftm),
    boxFta: ov?.fta ?? Math.round(p.fta),
    boxFpm: ov?.fpm ?? Math.round(p.fpm),
    boxFpa: ov?.fpa ?? Math.round(p.fpa),
    boxVpm: ov?.vpm ?? Math.round(p.vpm),
    boxVpa: ov?.vpa ?? Math.round(p.vpa),
    potg: p.id === potgId,
    confirmed: c,
  };
}

function PlayerStatsTable({
  team, rows, photos, isMod, onSave,
}: {
  team: NonNullable<ReturnType<typeof teamById>>;
  rows: BoxRow[];
  photos: Record<number, string>;
  isMod: boolean;
  onSave: (r: BoxRow) => Promise<void>;
}) {
  return (
    <section className="mt-8">
      <div className="flex items-center gap-3 mb-3">
        <TeamFlag city={team.city} size={28} />
        <h2 className="font-display font-bold text-xl">{team.city} {team.name}</h2>
        <span className="text-xs text-muted-foreground">· Player Stats (season avgs)</span>
      </div>
      <div className="panel-gold-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
              <th className="px-2 py-2 text-left">Player</th>
              <th className="px-2 py-2 text-right">PTS</th>
              <th className="px-2 py-2 text-right">REB</th>
              <th className="px-2 py-2 text-right">AST</th>
              <th className="px-2 py-2 text-right">STL</th>
              <th className="px-2 py-2 text-right">BLK</th>
              <th className="px-2 py-2 text-right">TO</th>
              <th className="px-2 py-2 text-right">FG%</th>
              <th className="px-2 py-2 text-right">3P%</th>
              <th className="px-2 py-2 text-right">FT%</th>
              {isMod && <th className="px-2 py-2 text-right"></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-border/40 hover:bg-accent/20">
                <td className="px-2 py-1.5">
                  <div className="flex items-center gap-2">
                    <PlayerAvatar player={p} photo={photos[p.id]} size={24} />
                    <Link to="/players/$playerId" params={{ playerId: String(p.id) }} className="font-display font-semibold hover:text-gold">
                      {p.fn} {p.ln}
                    </Link>
                    {p.potg && <span className="ml-1 text-[9px] uppercase tracking-wider text-gold font-bold">POTG</span>}
                    <span className="text-[10px] text-muted-foreground ml-1">{p.pos}</span>
                  </div>
                </td>
                <td className={"px-2 py-1.5 text-right font-mono font-bold " + (p.potg ? "text-gold" : "")}>{p.pts}</td>
                <td className="px-2 py-1.5 text-right font-mono">{p.reb}</td>
                <td className="px-2 py-1.5 text-right font-mono">{p.ast}</td>
                <td className="px-2 py-1.5 text-right font-mono text-xs">{p.stl}</td>
                <td className="px-2 py-1.5 text-right font-mono text-xs">{p.blk}</td>
                <td className="px-2 py-1.5 text-right font-mono text-xs">{p.to}</td>
                <td className="px-2 py-1.5 text-right font-mono text-xs">{p.fgPct}</td>
                <td className="px-2 py-1.5 text-right font-mono text-xs">{p.tpPct}</td>
                <td className="px-2 py-1.5 text-right font-mono text-xs">{p.ftPct}</td>
                {isMod && (
                  <td className="px-2 py-1.5 text-right">
                    <button onClick={() => onSave(p)} className="text-[10px] text-gold hover:underline">Save row</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PlayerAvatar({ player, photo, size }: { player: LeaguePlayer; photo?: string; size: number }) {
  if (photo) {
    return (
      <img src={photo} alt={`${player.fn} ${player.ln}`} className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />
    );
  }
  return (
    <div className="rounded-full gold-gradient flex items-center justify-center font-display font-extrabold text-[var(--gold-foreground)] shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {player.fn[0]}{player.ln[0]}
    </div>
  );
}

function Side({ team, score, winner, side }: { team: NonNullable<ReturnType<typeof teamById>>; score: number | null; winner: boolean; side: string }) {
  return (
    <Link to="/teams/$teamId" params={{ teamId: String(team.id) }}
      className={"flex flex-col items-center gap-2 hover:opacity-80 " + (winner ? "" : score == null ? "" : "opacity-70")}>
      <TeamFlag city={team.city} size={56} />
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{side}</div>
      <div className="font-display font-bold text-sm sm:text-base text-center">{team.city} {team.name}</div>
      <div className={"font-display font-extrabold text-5xl tabular-nums " + (winner ? "text-gold" : "text-muted-foreground")}>
        {score == null ? "—" : score}
      </div>
    </Link>
  );
}
