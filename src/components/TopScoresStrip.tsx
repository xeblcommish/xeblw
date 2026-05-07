import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TeamFlag } from "./TeamFlag";
import { gamesOnDay, dayOfDate, dayOfGame, teamById, dateOfDay, scheduleMaxDay, fmtDayShort, fmtTime12, GAMES } from "@/lib/league";

type LiveScore = {
  id: string;
  home_team: string; home_short: string;
  away_team: string; away_short: string;
  home_score: number; away_score: number;
  status: string; period: string | null;
};

type Override = {
  g_id: number; home_score: number | null; away_score: number | null;
  day_index: number | null; deleted: boolean | null; game_time: string | null;
  playoff_round: string | null; playoff_label: string | null; hide_from_strip: boolean | null;
  tv_network: string | null; series_text: string | null;
  home_seed: number | null; away_seed: number | null;
};
type AddedGame = {
  id: string; g_id: number;
  day_index: number;
  home_team_id: number; away_team_id: number;
  home_score: number | null; away_score: number | null;
  game_time: string | null;
  playoff_round: string | null; playoff_label: string | null;
  hide_from_strip: boolean | null;
  tv_network: string | null; series_text: string | null;
  home_seed: number | null; away_seed: number | null;
};

export type TickerItem =
  | { kind: "schedule"; g_id: number }
  | { kind: "added"; added_id: string }
  | { kind: "live"; live_id: string };

type Cell = {
  key: string;
  gId?: number;
  homeName: string; homeShort: string;
  awayName: string; awayShort: string;
  homeSeed?: number | null;
  awaySeed?: number | null;
  homeScore: number; awayScore: number;
  status: "live" | "final" | "scheduled";
  finalLabel?: string;
  period: string | null;
  dateLabel?: string;
  timeLabel?: string;
  playoffTag?: string;
  tvNetwork?: string | null;
  seriesText?: string | null;
};

function finalLabelFor(rawStatus?: string | null): string {
  const s = (rawStatus ?? "").toLowerCase();
  if (s === "final/ot" || s === "final ot" || (s.startsWith("final") && s.includes("ot"))) return "FINAL/OT";
  if (s === "final/3h" || s === "final 3h" || (s.startsWith("final") && s.includes("3h"))) return "FINAL/3H";
  return "FINAL";
}

export function TopScoresStrip() {
  const [live, setLive] = useState<LiveScore[]>([]);
  const [overrides, setOverrides] = useState<Record<number, Override>>({});
  const [addedGames, setAddedGames] = useState<AddedGame[]>([]);
  const [tickerItems, setTickerItems] = useState<TickerItem[] | null>(null);

  useEffect(() => {
    const loadLive = async () => {
      const { data } = await supabase.from("live_scores").select("*").order("game_time", { ascending: true });
      setLive((data as LiveScore[] | null) ?? []);
    };
    const loadCfg = async () => {
      const { data } = await supabase
        .from("ticker_config" as never)
        .select("data")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      const d = (data as { data?: { items?: TickerItem[] } } | null)?.data;
      setTickerItems(Array.isArray(d?.items) ? (d!.items as TickerItem[]) : []);
    };
    loadLive();
    loadCfg();
    supabase.from("game_overrides").select("*").then(({ data }) => {
      const map: Record<number, Override> = {};
      ((data as Override[] | null) ?? []).forEach((o) => { map[o.g_id] = o; });
      setOverrides(map);
    });
    supabase.from("schedule_added_games").select("*").order("day_index").then(({ data }) => {
      setAddedGames((data as AddedGame[] | null) ?? []);
    });
    const ch1 = supabase.channel("top_strip").on("postgres_changes", { event: "*", schema: "public", table: "live_scores" }, loadLive).subscribe();
    const ch2 = supabase.channel("top_strip_cfg").on("postgres_changes", { event: "*", schema: "public", table: "ticker_config" }, loadCfg).subscribe();
    return () => { supabase.removeChannel(ch1); supabase.removeChannel(ch2); };
  }, []);

  const cells: Cell[] = useMemo(() => {
    if (tickerItems === null) return [];

    const liveForTeams = (homeShort?: string, awayShort?: string) => {
      if (!homeShort || !awayShort) return undefined;
      return live.find((l) => l.home_short === homeShort && l.away_short === awayShort);
    };

    const dayLabelFor = (day: number, today: number): string => {
      if (day === today) return "TODAY";
      if (day === today - 1) return "YESTERDAY";
      if (day === today + 1) return "TOMORROW";
      const dateObj = dateOfDay(day);
      const { dow, mon, day: dnum } = fmtDayShort(dateObj);
      return `${dow} ${mon} ${dnum}`;
    };

    const buildScheduleCell = (gId: number): Cell | null => {
      const baseGame = GAMES.find((g) => g.gId === gId);
      if (!baseGame) return null;
      const ov = overrides[gId];
      const day = ov?.day_index ?? dayOfGame(gId);
      const today = dayOfDate(new Date());
      const dateLabel = dayLabelFor(day, today);
      const home = teamById(baseGame.home);
      const away = teamById(baseGame.away);
      const hs = ov?.home_score ?? baseGame.homeScore;
      const as = ov?.away_score ?? baseGame.awayScore;
      const liveMatch = liveForTeams(home?.shortName, away?.shortName);
      const liveStatusLower = (liveMatch?.status ?? "").toLowerCase();
      const isLiveLive = liveStatusLower === "live";
      const isLiveFinal = liveStatusLower.startsWith("final");
      const isFutureDay = day > today;
      const hasOvScore = ov?.home_score != null && ov?.away_score != null;
      const hasFinalScore = hasOvScore || (!isFutureDay && (hs > 0 || as > 0));
      const status: Cell["status"] = isLiveLive
        ? "live"
        : isLiveFinal
          ? "final"
          : isFutureDay
            ? (hasOvScore ? "final" : "scheduled")
            : (hasFinalScore ? "final" : "scheduled");
      const playoffTag = ov?.playoff_label || ov?.playoff_round || undefined;
      return {
        key: `g${gId}`,
        gId,
        homeName: home?.city ?? "Home",
        homeShort: home?.shortName ?? "HOM",
        awayName: away?.city ?? "Away",
        awayShort: away?.shortName ?? "AWY",
        homeSeed: ov?.home_seed ?? null,
        awaySeed: ov?.away_seed ?? null,
        homeScore: (isLiveLive || isLiveFinal) ? liveMatch!.home_score : hs,
        awayScore: (isLiveLive || isLiveFinal) ? liveMatch!.away_score : as,
        status,
        finalLabel: status === "final" ? finalLabelFor(liveMatch?.status) : undefined,
        period: liveMatch?.period ?? (status === "scheduled" ? fmtTime12(ov?.game_time) || null : null),
        dateLabel,
        timeLabel: status === "scheduled" ? (fmtTime12(ov?.game_time) || undefined) : undefined,
        playoffTag,
        tvNetwork: ov?.tv_network ?? null,
        seriesText: ov?.series_text ?? null,
      };
    };

    const buildAddedCell = (id: string): Cell | null => {
      const g = addedGames.find((x) => x.id === id);
      if (!g) return null;
      const today = dayOfDate(new Date());
      const dateLabel = dayLabelFor(g.day_index, today);
      const home = teamById(g.home_team_id);
      const away = teamById(g.away_team_id);
      const hasScore = g.home_score != null && g.away_score != null;
      const liveMatch = liveForTeams(home?.shortName, away?.shortName);
      const liveStatusLower = (liveMatch?.status ?? "").toLowerCase();
      const isLiveLive = liveStatusLower === "live";
      const isLiveFinal = liveStatusLower.startsWith("final");
      const status: Cell["status"] = isLiveLive ? "live" : isLiveFinal ? "final" : (hasScore ? "final" : "scheduled");
      const playoffTag = g.playoff_label || g.playoff_round || undefined;
      return {
        key: `a${id}`,
        gId: g.g_id,
        homeName: home?.city ?? "Home", homeShort: home?.shortName ?? "HOM",
        awayName: away?.city ?? "Away", awayShort: away?.shortName ?? "AWY",
        homeSeed: g.home_seed ?? null,
        awaySeed: g.away_seed ?? null,
        homeScore: (isLiveLive || isLiveFinal) ? liveMatch!.home_score : (g.home_score ?? 0),
        awayScore: (isLiveLive || isLiveFinal) ? liveMatch!.away_score : (g.away_score ?? 0),
        status,
        finalLabel: status === "final" ? finalLabelFor(liveMatch?.status) : undefined,
        period: liveMatch?.period ?? (status === "scheduled" ? (fmtTime12(g.game_time) || null) : null),
        dateLabel,
        timeLabel: status === "scheduled" ? (fmtTime12(g.game_time) || undefined) : undefined,
        playoffTag,
        tvNetwork: g.tv_network ?? null,
        seriesText: g.series_text ?? null,
      };
    };

    const buildLiveCell = (id: string): Cell | null => {
      const l = live.find((x) => x.id === id);
      if (!l) return null;
      const sLower = (l.status ?? "").toLowerCase();
      const status: Cell["status"] = sLower === "live" ? "live" : sLower.startsWith("final") ? "final" : "scheduled";
      return {
        key: `l${id}`,
        homeName: l.home_team, homeShort: l.home_short,
        awayName: l.away_team, awayShort: l.away_short,
        homeScore: l.home_score, awayScore: l.away_score,
        status,
        finalLabel: status === "final" ? finalLabelFor(l.status) : undefined,
        period: l.period,
      };
    };

    if (tickerItems.length > 0) {
      const out: Cell[] = [];
      for (const it of tickerItems) {
        let c: Cell | null = null;
        if (it.kind === "schedule") c = buildScheduleCell(it.g_id);
        else if (it.kind === "added") c = buildAddedCell(it.added_id);
        else if (it.kind === "live") c = buildLiveCell(it.live_id);
        if (c) out.push(c);
      }
      return out;
    }

    const today = dayOfDate(new Date());
    const horizon = Math.min(today + 7, scheduleMaxDay(today));
    const out: Cell[] = [];

    for (let day = today; day <= horizon; day++) {
      const dayList = [
        ...gamesOnDay(day).filter((g) => {
          const ov = overrides[g.gId];
          if (!ov) return true;
          if (ov.deleted) return false;
          if (ov.hide_from_strip) return false;
          return ov.day_index == null || ov.day_index === day;
        }),
        ...Object.values(overrides).flatMap((ov) => {
          if (ov.day_index !== day || ov.deleted || ov.hide_from_strip || dayOfGame(ov.g_id) === day) return [];
          return gamesOnDay(dayOfGame(ov.g_id)).filter((g) => g.gId === ov.g_id);
        }),
      ];
      for (const g of dayList) {
        const c = buildScheduleCell(g.gId);
        if (c) out.push(c);
      }
      for (const ag of addedGames.filter((x) => x.day_index === day && !x.hide_from_strip)) {
        const c = buildAddedCell(ag.id);
        if (c) out.push(c);
      }
    }
    return out;
  }, [live, overrides, addedGames, tickerItems]);

  if (cells.length === 0) return null;

  const scroll = (dir: 1 | -1) => {
    const el = document.getElementById("top-strip-scroll");
    if (el) el.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  return (
    <div className="bg-[oklch(0.10_0.005_260)] border-b border-border">
      <div className="max-w-[1600px] mx-auto flex items-stretch">
        <div className="hidden sm:flex items-center px-3 border-r border-border">
          <span className="text-[10px] uppercase tracking-[0.18em] text-gold font-display font-bold">
            XEBL · <span className="text-muted-foreground ml-1">Schedule</span>
          </span>
        </div>
        <button onClick={() => scroll(-1)} className="px-1 hover:bg-accent/40 text-muted-foreground hidden sm:block" aria-label="Scroll left">
          <ChevronLeft size={16} />
        </button>
        <div id="top-strip-scroll" className="flex-1 flex overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {cells.map((s) => (
            <Link
              key={s.key}
              to={s.gId ? "/games/$gameId" : "/scores"}
              params={s.gId ? { gameId: String(s.gId) } : undefined as never}
              className="shrink-0 flex items-stretch border-r border-border hover:bg-accent/30 transition-colors min-w-[260px]"
            >
              <StripCell s={s} />
            </Link>
          ))}
        </div>
        <button onClick={() => scroll(1)} className="px-1 hover:bg-accent/40 text-muted-foreground hidden sm:block border-l border-border" aria-label="Scroll right">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function StripCell({ s }: { s: Cell }) {
  const isLive = s.status === "live";
  const isFinal = s.status === "final";
  const homeWin = isFinal && s.homeScore > s.awayScore;
  const awayWin = isFinal && s.awayScore > s.homeScore;
  return (
    <div className="flex items-stretch w-full">
      <div className="flex-1 px-2.5 py-1 flex flex-col justify-center text-[11px] gap-0.5 min-w-0">
        {s.seriesText && (
          <div className="text-[9px] font-display font-semibold text-muted-foreground/90 truncate">{s.seriesText}</div>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 min-w-0">
            <TeamFlag city={s.awayName} size={18} />
            {s.awaySeed != null && <span className="font-mono text-[9px] text-muted-foreground">{s.awaySeed}</span>}
            <span className={"font-mono font-bold " + (awayWin ? "text-foreground" : "text-muted-foreground")}>{s.awayShort}</span>
          </span>
          <span className={"font-display font-bold tabular-nums " + (awayWin ? "text-gold" : isLive ? "text-foreground" : "text-muted-foreground")}>
            {isFinal || isLive ? s.awayScore : ""}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 min-w-0">
            <TeamFlag city={s.homeName} size={18} />
            {s.homeSeed != null && <span className="font-mono text-[9px] text-muted-foreground">{s.homeSeed}</span>}
            <span className={"font-mono font-bold " + (homeWin ? "text-foreground" : "text-muted-foreground")}>{s.homeShort}</span>
          </span>
          <span className={"font-display font-bold tabular-nums " + (homeWin ? "text-gold" : isLive ? "text-foreground" : "text-muted-foreground")}>
            {isFinal || isLive ? s.homeScore : ""}
          </span>
        </div>
      </div>
      <div className="flex flex-col justify-center px-2.5 py-1.5 border-l border-border min-w-[80px] text-right gap-0.5">
        {s.tvNetwork && (
          <div className="text-[8px] font-display font-bold uppercase tracking-wider text-muted-foreground truncate">TV NETWORK</div>
        )}
        {s.tvNetwork && (
          <div className="text-[9px] font-display font-bold uppercase tracking-wider text-foreground truncate">{s.tvNetwork}</div>
        )}
        {s.playoffTag && (
          <div className="text-[9px] font-display font-bold uppercase tracking-wider text-gold truncate">{s.playoffTag}</div>
        )}
        {s.dateLabel && (
          <div className="text-[9px] font-mono uppercase tracking-wider text-muted-foreground/70">{s.dateLabel}</div>
        )}
        <div className={"text-[10px] font-display font-bold " + (isLive ? "text-[var(--live)]" : isFinal ? "text-gold" : "text-muted-foreground")}>
          {isLive ? (
            <span className="inline-flex items-center gap-1 justify-end">
              <span className="size-1.5 rounded-full bg-[var(--live)] live-pulse" />
              {s.period?.replace("Half ", "H") ?? "LIVE"}
            </span>
          ) : isFinal ? (s.finalLabel ?? "FINAL") : (s.timeLabel ?? s.period ?? "TBD")}
        </div>
      </div>
    </div>
  );
}
