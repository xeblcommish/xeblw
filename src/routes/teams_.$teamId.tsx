import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { TeamFlag } from "@/components/TeamFlag";
import {
  teamById,
  teamRoster,
  teamGames,
  teamRecord,
  teamSeasonAverages,
  htFmt,
  GAMES,
  type LeaguePlayer,
} from "@/lib/league";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/teams_/$teamId")({
  component: TeamDetailPage,
  loader: ({ params }) => {
    const t = teamById(Number(params.teamId));
    if (!t) throw notFound();
    return { team: t };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.team.city} ${loaderData?.team.name} — XEBL` },
      { name: "description", content: `Roster, schedule and stats for the ${loaderData?.team.city} ${loaderData?.team.name}.` },
    ],
  }),
});

type SortKey = keyof Pick<LeaguePlayer, "num" | "pos" | "age" | "gp" | "min" | "pts" | "reb" | "ast" | "stl" | "blk" | "fgPct" | "tpPct" | "fpPct" | "vpPct" | "ftPct" | "rating">;
const COLS: { key: SortKey | "name"; label: string }[] = [
  { key: "num", label: "#" },
  { key: "name", label: "Player" },
  { key: "pos", label: "Pos" },
  { key: "age", label: "Age" },
  { key: "gp", label: "GP" },
  { key: "min", label: "MIN" },
  { key: "pts", label: "PTS" },
  { key: "reb", label: "REB" },
  { key: "ast", label: "AST" },
  { key: "stl", label: "STL" },
  { key: "blk", label: "BLK" },
  { key: "fgPct", label: "FG%" },
  { key: "tpPct", label: "3P%" },
  { key: "fpPct", label: "4P%" },
  { key: "vpPct", label: "5P%" },
  { key: "ftPct", label: "FT%" },
];

type AvgOverride = {
  team_id: number;
  pts: number | null; reb: number | null; ast: number | null; stl: number | null; blk: number | null; to: number | null;
  fg_pct: number | null; tp_pct: number | null; fp_pct: number | null; vp_pct: number | null; ft_pct: number | null;
};

function TeamDetailPage() {
  const { team } = Route.useLoaderData();
  const { isMod } = useAuth();
  const roster = useMemo(() => teamRoster(team.id), [team.id]);
  const games = useMemo(() => teamGames(team.id).slice(0, 100), [team.id]);
  const record = useMemo(() => teamRecord(team.id), [team.id]);
  const computedAvgs = useMemo(() => teamSeasonAverages(team.id), [team.id]);
  const [sort, setSort] = useState<{ key: SortKey | "name"; dir: "asc" | "desc" }>({ key: "pts", dir: "desc" });
  const [override, setOverride] = useState<AvgOverride | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("team_avg_overrides").select("*").eq("team_id", team.id).maybeSingle().then(({ data }) => {
      setOverride((data as AvgOverride | null) ?? null);
    });
  }, [team.id]);

  // Merge override into displayed averages
  const avgs = useMemo(() => ({
    pts: override?.pts ?? computedAvgs.pts,
    reb: override?.reb ?? computedAvgs.reb,
    ast: override?.ast ?? computedAvgs.ast,
    stl: override?.stl ?? computedAvgs.stl,
    blk: override?.blk ?? computedAvgs.blk,
    to: override?.to ?? computedAvgs.to,
    fgPct: override?.fg_pct ?? computedAvgs.fgPct,
    tpPct: override?.tp_pct ?? computedAvgs.tpPct,
    fpPct: override?.fp_pct ?? null,
    vpPct: override?.vp_pct ?? null,
    ftPct: override?.ft_pct ?? computedAvgs.ftPct,
  }), [override, computedAvgs]);

  const lastGame = useMemo(() => {
    const played = games.filter((g) => g.winner !== -1);
    return played[played.length - 1] ?? null;
  }, [games]);
  const nextGame = useMemo(() => {
    return games.find((g) => g.winner === -1) ?? null;
  }, [games]);

  const sortedRoster = useMemo(() => {
    const arr = [...roster];
    arr.sort((a, b) => {
      let av: number | string;
      let bv: number | string;
      if (sort.key === "name") { av = `${a.ln} ${a.fn}`; bv = `${b.ln} ${b.fn}`; }
      else { av = a[sort.key]; bv = b[sort.key]; }
      if (typeof av === "string" && typeof bv === "string") return sort.dir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      return sort.dir === "asc" ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return arr;
  }, [roster, sort]);

  const toggleSort = (k: SortKey | "name") =>
    setSort((s) => (s.key === k ? { key: k, dir: s.dir === "asc" ? "desc" : "asc" } : { key: k, dir: k === "name" ? "asc" : "desc" }));

  const saveOverride = async (patch: Partial<AvgOverride>) => {
    setSaving(true);
    const next = { team_id: team.id, ...override, ...patch };
    const { error } = await supabase.from("team_avg_overrides").upsert(next as never);
    if (!error) setOverride(next as AvgOverride);
    setSaving(false);
  };

  return (
    <PageShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <Link to="/teams" className="text-xs text-muted-foreground hover:text-gold">← All teams</Link>

        {/* Header */}
        <div className="mt-4 panel-gold-border p-6 sm:p-10">
          <div className="flex flex-col lg:flex-row gap-8 items-start lg:items-center">
            <TeamFlag city={team.city} size={120} className="shadow-2xl" />
            <div className="flex-1 min-w-0">
              <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">
                {team.shortName} · {team.arena || "—"}
              </div>
              <h1 className="font-display font-extrabold text-5xl sm:text-6xl leading-none">
                {team.city} <span className="text-gold">{team.name}</span>
              </h1>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                <span>Conference: <span className="text-foreground">{team.conference === 0 ? "American" : "International"}</span></span>
                <span>Division: <span className="text-foreground">{["North America", "South America", "Eurasia", "Africa"][team.division]}</span></span>
                <span>Roster: <span className="text-foreground">{roster.length}</span></span>
              </div>
            </div>
          </div>

          {/* BIG record + diff */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <BigStat label="Record" value={`${record.w}-${record.l}`} accent />
            <BigStat label="Win %" value={record.gp ? (record.w / record.gp).toFixed(3).replace(/^0/, "") : ".000"} />
            <BigStat label="Pts For" value={record.gp ? (record.pf / record.gp).toFixed(1) : "0"} />
            <BigStat label="Pts Diff" value={(record.pf - record.pa > 0 ? "+" : "") + (record.pf - record.pa)} />
          </div>
        </div>

        {/* Last/Next game */}
        <div className="mt-6 grid md:grid-cols-2 gap-4">
          <GameStrip title="Last Game" game={lastGame} teamId={team.id} empty="No games played yet." />
          <GameStrip title="Next Game" game={nextGame} teamId={team.id} empty="No upcoming games scheduled." upcoming />
        </div>

        {/* Team avg stats */}
        <section className="mt-10">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-2xl">Team Averages</h2>
            {isMod && (
              <button
                onClick={() => setEditing((v) => !v)}
                className="text-xs px-3 py-1.5 rounded border border-gold text-gold hover:bg-gold hover:text-[var(--gold-foreground)] transition-colors"
              >
                {editing ? "Done" : "Edit averages"}
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-11 gap-2">
            <EditableStat label="PTS" v={avgs.pts} edit={editing} onSave={(v) => saveOverride({ pts: v })} />
            <EditableStat label="REB" v={avgs.reb} edit={editing} onSave={(v) => saveOverride({ reb: v })} />
            <EditableStat label="AST" v={avgs.ast} edit={editing} onSave={(v) => saveOverride({ ast: v })} />
            <EditableStat label="STL" v={avgs.stl} edit={editing} onSave={(v) => saveOverride({ stl: v })} />
            <EditableStat label="BLK" v={avgs.blk} edit={editing} onSave={(v) => saveOverride({ blk: v })} />
            <EditableStat label="TO" v={avgs.to} edit={editing} onSave={(v) => saveOverride({ to: v })} />
            <EditableStat label="FG%" v={avgs.fgPct} edit={editing} onSave={(v) => saveOverride({ fg_pct: v })} />
            <EditableStat label="3P%" v={avgs.tpPct} edit={editing} onSave={(v) => saveOverride({ tp_pct: v })} />
            <EditableStat label="4P%" v={avgs.fpPct} edit={editing} onSave={(v) => saveOverride({ fp_pct: v })} />
            <EditableStat label="5P%" v={avgs.vpPct} edit={editing} onSave={(v) => saveOverride({ vp_pct: v })} />
            <EditableStat label="FT%" v={avgs.ftPct} edit={editing} onSave={(v) => saveOverride({ ft_pct: v })} />
          </div>
          {saving && <div className="text-xs text-gold mt-2">Saving…</div>}
        </section>

        {/* Roster table */}
        <section className="mt-10">
          <h2 className="font-display font-bold text-2xl mb-3">Roster · Season Stats</h2>
          <p className="text-xs text-muted-foreground mb-3">Click a column header to sort. Click a player for full stats.</p>
          <div className="panel-gold-border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  {COLS.map((c) => (
                    <th
                      key={c.key as string}
                      onClick={() => toggleSort(c.key)}
                      className={
                        "px-2 py-2 cursor-pointer select-none hover:text-gold whitespace-nowrap " +
                        (c.key === "name" ? "text-left" : "text-right") +
                        (sort.key === c.key ? " text-gold" : "")
                      }
                    >
                      {c.label}
                      {sort.key === c.key && (sort.dir === "asc" ? " ▲" : " ▼")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedRoster.map((p) => (
                  <tr key={p.id} className="border-b border-border/40 hover:bg-accent/20">
                    <td className="px-2 py-1.5 text-right font-mono text-xs text-muted-foreground">{p.num || "—"}</td>
                    <td className="px-2 py-1.5">
                      <Link to="/players/$playerId" params={{ playerId: String(p.id) }} className="font-display font-semibold hover:text-gold">
                        {p.fn} {p.ln}
                      </Link>
                      <span className="text-[10px] text-muted-foreground ml-2">{htFmt(p.ht)}</span>
                    </td>
                    <td className="px-2 py-1.5 text-right text-xs">{p.pos}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.age}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.gp}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.min}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{p.pts}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{p.reb}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{p.ast}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.stl}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.blk}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.fgPct || "—"}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.tpPct || "—"}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.fpPct || "—"}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.vpPct || "—"}</td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs">{p.ftPct || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Game log */}
        <section className="mt-10">
          <h2 className="font-display font-bold text-2xl mb-3">Game Log · {games.length} games</h2>
          <div className="panel-gold-border divide-y divide-border/40 max-h-[70vh] overflow-y-auto">
            {games.map((g, i) => {
              const isHome = g.home === team.id;
              const oppId = isHome ? g.away : g.home;
              const opp = teamById(oppId);
              const my = isHome ? g.homeScore : g.awayScore;
              const oppScore = isHome ? g.awayScore : g.homeScore;
              const won = g.winner === team.id;
              const played = g.winner !== -1;
              return (
                <Link
                  key={g.gId}
                  to="/games/$gameId"
                  params={{ gameId: String(g.gId) }}
                  className="flex items-center gap-3 px-3 py-2 hover:bg-accent/20"
                >
                  <span className="font-mono text-[10px] text-muted-foreground w-10 shrink-0">{i + 1}</span>
                  <span className={"font-mono text-xs font-bold w-6 " + (!played ? "text-muted-foreground" : won ? "text-gold" : "text-[oklch(0.78_0.18_25)]")}>
                    {!played ? "—" : won ? "W" : "L"}
                  </span>
                  <span className="text-xs text-muted-foreground w-6">{isHome ? "vs" : "@"}</span>
                  {opp && <TeamFlag city={opp.city} size={18} />}
                  <span className="text-sm font-display font-semibold flex-1 truncate">
                    {opp ? `${opp.city} ${opp.name}` : "—"}
                  </span>
                  <span className="font-mono text-sm tabular-nums">
                    {played ? (
                      <>
                        <span className={won ? "text-gold font-bold" : ""}>{my}</span>
                        <span className="text-muted-foreground mx-1">-</span>
                        <span className={!won ? "text-foreground" : "text-muted-foreground"}>{oppScore}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Upcoming</span>
                    )}
                  </span>
                </Link>
              );
            })}
            {games.length === 0 && <div className="px-4 py-6 text-sm text-muted-foreground text-center">No games yet.</div>}
          </div>
        </section>
      </div>
    </PageShell>
  );
}

function BigStat({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div>
      <div className={"font-display font-extrabold text-4xl sm:text-5xl tabular-nums " + (accent ? "text-gold" : "")}>{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1">{label}</div>
    </div>
  );
}
function EditableStat({ label, v, edit, onSave }: { label: string; v: number | null; edit: boolean; onSave: (v: number | null) => void }) {
  const [val, setVal] = useState<string>(v == null ? "" : String(v));
  useEffect(() => { setVal(v == null ? "" : String(v)); }, [v]);
  return (
    <div className="panel p-2 text-center">
      <div className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</div>
      {edit ? (
        <input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onBlur={() => { const n = val === "" ? null : Number(val); if (!Number.isNaN(n)) onSave(n); }}
          className="w-full mt-1 bg-input border border-gold/40 rounded px-1 py-0.5 text-sm font-mono text-center"
        />
      ) : (
        <div className="font-display font-bold text-sm">{v == null ? "—" : v}</div>
      )}
    </div>
  );
}
function GameStrip({ title, game, teamId, empty, upcoming }: { title: string; game: ReturnType<typeof teamById> extends infer _T ? typeof GAMES[number] | null : never; teamId: number; empty: string; upcoming?: boolean }) {
  if (!game) {
    return (
      <div className="panel p-4">
        <div className="text-[10px] uppercase tracking-wider text-gold font-bold mb-1">{title}</div>
        <div className="text-sm text-muted-foreground">{empty}</div>
      </div>
    );
  }
  const isHome = game.home === teamId;
  const opp = teamById(isHome ? game.away : game.home);
  if (!opp) return null;
  const my = isHome ? game.homeScore : game.awayScore;
  const op = isHome ? game.awayScore : game.homeScore;
  const won = game.winner === teamId;
  return (
    <Link to="/games/$gameId" params={{ gameId: String(game.gId) }} className="panel-gold-border p-4 hover:bg-accent/20 block">
      <div className="text-[10px] uppercase tracking-wider text-gold font-bold mb-2">{title}</div>
      <div className="flex items-center gap-3">
        <TeamFlag city={opp.city} size={36} />
        <div className="flex-1 min-w-0">
          <div className="text-xs text-muted-foreground">{isHome ? "vs" : "@"}</div>
          <div className="font-display font-bold truncate">{opp.city} {opp.name}</div>
        </div>
        {upcoming ? (
          <div className="text-xs text-muted-foreground font-display font-bold">Upcoming</div>
        ) : (
          <div className="text-right">
            <div className={"font-display font-extrabold text-2xl tabular-nums " + (won ? "text-gold" : "")}>
              {my}-{op}
            </div>
            <div className={"text-[10px] font-bold " + (won ? "text-gold" : "text-[oklch(0.78_0.18_25)]")}>{won ? "WIN" : "LOSS"}</div>
          </div>
        )}
      </div>
    </Link>
  );
}
