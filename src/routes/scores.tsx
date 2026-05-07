import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Calendar, Pencil, Save, X } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { TeamFlag } from "@/components/TeamFlag";
import {
  teamById,
  teamRecord,
  playerById,
  dayOfDate,
  dayOfDateInput,
  formatDateInput,
  dateOfDay,
  dayOfGame,
  gamesOnDay,
  fmtDayShort,
  fmtTime12,
  fmtDayLong,
  scheduleMaxDay,
} from "@/lib/league";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/scores")({
  component: ScoresPage,
  head: () => ({
    meta: [
      { title: "Scores & Schedule — XEBL" },
      { name: "description", content: "Daily scoreboard with past, live, and upcoming XEBL games." },
      { property: "og:title", content: "Scores & Schedule — XEBL" },
      { property: "og:description", content: "Daily XEBL scoreboard." },
    ],
  }),
});

type Override = {
  g_id: number;
  home_score: number | null;
  away_score: number | null;
  day_index: number | null;
  game_time: string | null;
  deleted: boolean | null;
  playoff_round: string | null;
  playoff_label: string | null;
  hide_from_strip: boolean | null;
};
type LiveScore = {
  id: string;
  home_team: string; home_short: string;
  away_team: string; away_short: string;
  home_score: number; away_score: number;
  status: string; period: string | null;
};
type AddedGame = {
  id: string;
  g_id: number | null;
  day_index: number;
  home_team_id: number;
  away_team_id: number;
  home_score: number | null;
  away_score: number | null;
  game_time: string | null;
  playoff_round: string | null;
  playoff_label: string | null;
  hide_from_strip: boolean | null;
};

function ScoresPage() {
  const today = dayOfDate(new Date());
  const max = scheduleMaxDay(today);
  const { isMod } = useAuth();
  const [day, setDay] = useState<number>(today);
  const [overrides, setOverrides] = useState<Record<number, Override>>({});
  const [addedGames, setAddedGames] = useState<AddedGame[]>([]);
  const [live, setLive] = useState<LiveScore[]>([]);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    supabase.from("game_overrides").select("*").then(({ data }) => {
      const map: Record<number, Override> = {};
      ((data as Override[] | null) ?? []).forEach((o) => { map[o.g_id] = o; });
      setOverrides(map);
    });
    const loadLive = async () => {
      const { data } = await supabase.from("live_scores").select("*").order("game_time", { ascending: true });
      setLive((data as LiveScore[] | null) ?? []);
    };
    loadLive();
    const ch = supabase.channel("scores_live").on("postgres_changes", { event: "*", schema: "public", table: "live_scores" }, loadLive).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [refresh]);

  useEffect(() => {
    supabase.from("schedule_added_games").select("*").eq("day_index", day).order("created_at").then(({ data }) => {
      setAddedGames((data as AddedGame[] | null) ?? []);
    });
  }, [day, refresh]);

  // Compute games visible on this day: base games scheduled here (minus those moved away or deleted),
  // plus games moved here from other days via overrides.
  const games = useMemo(() => {
    const base = gamesOnDay(day).filter((g) => {
      const ov = overrides[g.gId];
      if (!ov) return true;
      if (ov.deleted) return false;
      if (ov.day_index != null && ov.day_index !== day) return false;
      return true;
    });
    const movedIn: ReturnType<typeof gamesOnDay> = [];
    Object.values(overrides).forEach((ov) => {
      if (ov.day_index === day && !ov.deleted) {
        const origDay = dayOfGame(ov.g_id);
        if (origDay !== day) {
          const orig = gamesOnDay(origDay).find((g) => g.gId === ov.g_id);
          if (orig) movedIn.push(orig);
        }
      }
    });
    return [...base, ...movedIn];
  }, [day, overrides]);

  const date = useMemo(() => dateOfDay(day), [day]);
  const isToday = day === today;
  const isPast = day < today;
  const isFuture = day > today;

  // Day strip showing 7 days centered on selected
  const stripDays = useMemo(() => {
    const arr: number[] = [];
    for (let i = -3; i <= 3; i++) {
      const d = day + i;
      if (d >= 0 && d <= max) arr.push(d);
    }
    return arr;
  }, [day, max]);

  return (
    <PageShell>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">Scoreboard</div>
        <h1 className="font-display font-extrabold text-4xl sm:text-5xl mb-6">Scores & Schedule</h1>

        {/* Day strip */}
        <div className="panel-gold-border mb-4">
          <div className="flex items-stretch">
            <button
              onClick={() => setDay((d) => Math.max(0, d - 1))}
              disabled={day === 0}
              className="px-3 hover:bg-accent/30 disabled:opacity-30 border-r border-border"
              aria-label="Previous day"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="flex-1 flex overflow-x-auto" style={{ scrollbarWidth: "none" }}>
              {stripDays.map((d) => {
                const dt = dateOfDay(d);
                const fmt = fmtDayShort(dt);
                const active = d === day;
                const isTodayCell = d === today;
                return (
                  <button
                    key={d}
                    onClick={() => setDay(d)}
                    className={
                      "flex-1 min-w-[88px] flex flex-col items-center justify-center py-3 px-2 border-r border-border transition-colors " +
                      (active
                        ? "bg-accent/40"
                        : "hover:bg-accent/20")
                    }
                  >
                    <span className={"text-[10px] uppercase tracking-wider font-bold " + (active ? "text-gold" : "text-muted-foreground")}>
                      {fmt.dow} {isTodayCell && <span className="ml-1 text-[8px] text-[var(--live)]">●</span>}
                    </span>
                    <span className={"font-display text-sm mt-0.5 " + (active ? "font-extrabold text-foreground" : "text-muted-foreground")}>
                      {fmt.mon} {fmt.day}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setDay((d) => Math.min(max, d + 1))}
              disabled={day === max}
              className="px-3 hover:bg-accent/30 disabled:opacity-30 border-l border-border"
              aria-label="Next day"
            >
              <ChevronRight size={20} />
            </button>
            <button
              onClick={() => setDay(today)}
              className="px-3 hover:bg-accent/30 border-l border-border flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-bold text-gold"
              title="Jump to today"
            >
              <Calendar size={16} /> Today
            </button>
          </div>
        </div>

        {/* Day header */}
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-display font-bold text-xl">
            {fmtDayLong(date)}
            {isToday && <span className="ml-3 text-[10px] uppercase tracking-wider text-[var(--live)] font-bold">Today</span>}
            {isFuture && <span className="ml-3 text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Upcoming</span>}
            {isPast && <span className="ml-3 text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Final</span>}
          </h2>
          <span className="text-xs text-muted-foreground">{games.length + addedGames.length} games</span>
        </div>

        {/* Game cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {games.map((g) => {
            const home = teamById(g.home);
            const away = teamById(g.away);
            if (!home || !away) return null;
            const ov = overrides[g.gId];
            const hs = ov?.home_score ?? g.homeScore;
            const as = ov?.away_score ?? g.awayScore;
            // overlay live data if matched by team names
            const liveMatch = live.find(
              (l) => (l.home_team === home.city || l.home_short === home.shortName) &&
                     (l.away_team === away.city || l.away_short === away.shortName)
            );
            const hasOvScore = ov?.home_score != null && ov?.away_score != null;
            const status: "final" | "live" | "scheduled" = liveMatch?.status === "live"
              ? "live"
              : isFuture
                ? (hasOvScore ? "final" : "scheduled")
                : "final";
            return (
              <GameCard
                key={g.gId}
                gId={g.gId}
                home={home}
                away={away}
                homeScore={status === "live" ? liveMatch!.home_score : hs}
                awayScore={status === "live" ? liveMatch!.away_score : as}
                status={status}
                period={liveMatch?.period ?? null}
                potgId={g.potg}
                gameTime={ov?.game_time ?? null}
                playoffRound={ov?.playoff_round ?? null}
                playoffLabel={ov?.playoff_label ?? null}
                currentDay={day}
                maxDay={max}
                isMod={isMod}
                onChanged={() => setRefresh((r) => r + 1)}
              />
            );
          })}
          {addedGames.map((g) => (
            <AddedGameCard key={g.id} game={g} />
          ))}
        </div>
      </div>
    </PageShell>
  );
}

function AddedGameCard({ game }: { game: AddedGame }) {
  const home = teamById(game.home_team_id);
  const away = teamById(game.away_team_id);
  if (!home || !away) return null;
  const hasScore = game.home_score != null && game.away_score != null;
  const hs = game.home_score ?? 0;
  const as = game.away_score ?? 0;
  const homeWin = hasScore && hs > as;
  const awayWin = hasScore && as > hs;

  return (
    <div className="panel-gold-border p-0 overflow-hidden block relative">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-[oklch(0.10_0.005_260)]">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-bold flex-wrap">
          {hasScore ? <span className="text-gold">Final</span> : <span className="text-muted-foreground">Scheduled</span>}
          {game.game_time && <span className="text-muted-foreground normal-case tracking-normal">· {fmtTime12(game.game_time)}</span>}
          {game.playoff_round && (
            <span className="text-gold border border-gold/50 rounded px-1.5 py-0.5 text-[9px]">
              {game.playoff_round}{game.playoff_label ? ` · ${game.playoff_label}` : ""}
            </span>
          )}
        </div>
        <span className="text-[10px] font-mono text-gold">{game.g_id ? `#${game.g_id}` : "NEW"}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-4 px-4 py-3">
        <div className="space-y-2 min-w-0">
          <TeamRow team={away} record={teamRecord(away.id)} score={as} win={awayWin} show={hasScore} />
          <TeamRow team={home} record={teamRecord(home.id)} score={hs} win={homeWin} show={hasScore} />
        </div>
        {!hasScore && (
          <div className="flex items-center text-xs text-muted-foreground border-l border-border pl-4">
            {fmtTime12(game.game_time) || "TBD"}
          </div>
        )}
      </div>
    </div>
  );
}

function GameCard({
  gId, home, away, homeScore, awayScore, status, period, potgId,
  gameTime, playoffRound, playoffLabel, currentDay, maxDay, isMod, onChanged,
}: {
  gId: number;
  home: NonNullable<ReturnType<typeof teamById>>;
  away: NonNullable<ReturnType<typeof teamById>>;
  homeScore: number; awayScore: number;
  status: "final" | "live" | "scheduled";
  period: string | null;
  potgId: number;
  gameTime: string | null;
  playoffRound: string | null;
  playoffLabel: string | null;
  currentDay: number;
  maxDay: number;
  isMod: boolean;
  onChanged: () => void;
}) {
  const isFinal = status === "final";
  const isLive = status === "live";
  const isFuture = status === "scheduled";
  const homeWin = isFinal && homeScore > awayScore;
  const awayWin = isFinal && awayScore > homeScore;
  const homeRec = teamRecord(home.id);
  const awayRec = teamRecord(away.id);
  const potg = potgId !== -1 ? playerById(potgId) : null;

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dateStr, setDateStr] = useState(() => formatDateInput(dateOfDay(currentDay)));
  const [timeStr, setTimeStr] = useState(gameTime ?? "");

  const saveSchedule = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSaving(true);
    const newDay = dayOfDateInput(dateStr);
    if (newDay == null) {
      setSaving(false);
      toast.error("Enter a valid date");
      return;
    }
    const { error } = await supabase
      .from("game_overrides")
      .upsert(
        { g_id: gId, day_index: newDay, game_time: timeStr || null },
        { onConflict: "g_id" }
      );
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Schedule updated");
    setEditing(false);
    onChanged();
  };

  return (
    <div className="panel-gold-border p-0 overflow-hidden hover:border-gold/60 transition-colors block relative">
      <Link
        to="/games/$gameId"
        params={{ gameId: String(gId) }}
        className="block"
      >
        {/* Status header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-[oklch(0.10_0.005_260)]">
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-bold flex-wrap">
            {isLive && (
              <span className="flex items-center gap-1.5 text-[var(--live)]">
                <span className="size-1.5 rounded-full bg-[var(--live)] live-pulse" />
                {period ?? "Live"}
              </span>
            )}
            {isFinal && <span className="text-gold">Final</span>}
            {isFuture && <span className="text-muted-foreground">Scheduled</span>}
            {gameTime && <span className="text-muted-foreground normal-case tracking-normal">· {fmtTime12(gameTime)}</span>}
            {playoffRound && (
              <span className="text-gold border border-gold/50 rounded px-1.5 py-0.5 text-[9px]">
                {playoffRound}{playoffLabel ? ` · ${playoffLabel}` : ""}
              </span>
            )}
          </div>
          <span className="text-[10px] font-mono text-muted-foreground">#{gId}</span>
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-4 px-4 py-3">
          <div className="space-y-2 min-w-0">
            <TeamRow team={away} record={awayRec} score={awayScore} win={awayWin} show={!isFuture} />
            <TeamRow team={home} record={homeRec} score={homeScore} win={homeWin} show={!isFuture} />
          </div>
          {isFuture && (
            <div className="flex items-center text-xs text-muted-foreground border-l border-border pl-4">
              {fmtTime12(gameTime) || "TBD"}
            </div>
          )}
        </div>

        {potg && isFinal && (
          <div className="px-4 py-2 border-t border-border bg-accent/10 flex items-center gap-2 text-[11px]">
            <span className="text-[9px] uppercase tracking-wider text-gold font-bold shrink-0">POTG</span>
            <span className="font-display font-semibold truncate">{potg.fn} {potg.ln}</span>
            <span className="text-muted-foreground shrink-0">{potg.pts} PPG</span>
          </div>
        )}
      </Link>

      {isMod && (
        <>
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditing((v) => !v); }}
            className="absolute top-1.5 right-12 p-1 rounded hover:bg-accent/40 text-muted-foreground hover:text-gold transition-colors"
            title="Edit date/time"
          >
            {editing ? <X size={14} /> : <Pencil size={14} />}
          </button>
          {editing && (
            <div
              className="border-t border-border bg-[oklch(0.08_0.005_260)] px-4 py-3 flex flex-wrap items-end gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <label className="flex flex-col gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                Date
                <input
                  type="date"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="bg-background border border-border rounded px-2 py-1 text-xs text-foreground"
                />
              </label>
              <label className="flex flex-col gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                Time
                <input
                  type="time"
                  value={timeStr}
                  onChange={(e) => setTimeStr(e.target.value)}
                  className="bg-background border border-border rounded px-2 py-1 text-xs text-foreground"
                />
              </label>
              <button
                onClick={saveSchedule}
                disabled={saving}
                className="ml-auto inline-flex items-center gap-1.5 bg-gold text-[oklch(0.15_0.02_60)] px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
              >
                <Save size={12} /> {saving ? "Saving..." : "Save"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TeamRow({
  team, record, score, win, show,
}: {
  team: NonNullable<ReturnType<typeof teamById>>;
  record: { w: number; l: number };
  score: number;
  win: boolean;
  show: boolean;
}) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <TeamFlag city={team.city} size={32} />
      <div className="flex-1 min-w-0">
        <div className={"font-display font-bold text-sm truncate " + (win ? "text-foreground" : show ? "text-muted-foreground" : "text-foreground")}>
          {team.city} <span className="text-foreground/80">{team.name}</span>
        </div>
        <div className="text-[10px] text-muted-foreground font-mono">{record.w}-{record.l}</div>
      </div>
      {show && (
        <div className={"font-display font-extrabold text-2xl tabular-nums shrink-0 " + (win ? "text-gold" : "text-muted-foreground")}>
          {score}
        </div>
      )}
    </div>
  );
}
