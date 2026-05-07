import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Bell, X, Zap } from "lucide-react";
import { TeamFlag } from "./TeamFlag";

type Score = {
  id: string;
  home_team: string; home_short: string;
  away_team: string; away_short: string;
  home_score: number; away_score: number;
  status: string; period: string | null;
};

type Alert = {
  id: string;
  kind: "close" | "final" | "blowout";
  title: string;
  body: string;
  awayCity: string; homeCity: string;
  ts: number;
};

const CLOSE_THRESHOLD = 5;
const BLOWOUT_THRESHOLD = 25;

export function CloseGameAlerts({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const seenRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    // Ask permission once
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    const evaluate = (rows: Score[]) => {
      const next: Alert[] = [];
      for (const s of rows) {
        const diff = Math.abs(s.home_score - s.away_score);
        let key: string | null = null;
        let alert: Alert | null = null;
        if (s.status === "live" && diff <= CLOSE_THRESHOLD && (s.home_score + s.away_score) >= 30) {
          key = `${s.id}:close`;
          alert = {
            id: key,
            kind: "close",
            title: `Close game: ${s.away_short} ${s.away_score} – ${s.home_score} ${s.home_short}`,
            body: `${s.period ?? "Live"} · within ${diff} pts`,
            awayCity: s.away_team, homeCity: s.home_team, ts: Date.now(),
          };
        } else if (s.status === "final" && diff <= 3) {
          key = `${s.id}:final-thriller`;
          alert = {
            id: key,
            kind: "final",
            title: `Thriller final: ${s.away_short} ${s.away_score} – ${s.home_score} ${s.home_short}`,
            body: `Decided by ${diff}. What a finish.`,
            awayCity: s.away_team, homeCity: s.home_team, ts: Date.now(),
          };
        } else if (s.status === "live" && diff >= BLOWOUT_THRESHOLD) {
          key = `${s.id}:blowout`;
          alert = {
            id: key,
            kind: "blowout",
            title: `Blowout alert: ${s.away_short} ${s.away_score} – ${s.home_score} ${s.home_short}`,
            body: `${diff}-pt margin · ${s.period ?? ""}`,
            awayCity: s.away_team, homeCity: s.home_team, ts: Date.now(),
          };
        }
        if (key && alert) {
          const fingerprint = `${s.home_score}-${s.away_score}-${s.status}`;
          const prev = seenRef.current.get(key);
          if (prev !== fingerprint) {
            seenRef.current.set(key, fingerprint);
            next.push(alert);
          }
        }
      }
      if (next.length) {
        setAlerts((prev) => [...next, ...prev].slice(0, 12));
        // Browser notifications
        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          for (const a of next) {
            try { new Notification(`XEBL · ${a.title}`, { body: a.body, icon: "/favicon.ico" }); } catch {}
          }
        }
      }
    };

    const load = async () => {
      const { data } = await supabase.from("live_scores").select("*");
      if (data) evaluate(data as Score[]);
    };
    load();
    const ch = supabase
      .channel("close_game_alerts")
      .on("postgres_changes", { event: "*", schema: "public", table: "live_scores" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  if (!open) return null;

  return (
    <div className="absolute right-4 top-full mt-2 w-[360px] panel-gold-border p-4 shadow-2xl z-50">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Bell size={14} className="text-gold" />
          <span className="font-display font-bold text-sm uppercase tracking-wider">Game Alerts</span>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground" aria-label="Close">
          <X size={16} />
        </button>
      </div>
      {alerts.length === 0 ? (
        <div className="text-xs text-muted-foreground py-6 text-center">
          No alerts yet. We'll ping you when a game gets close (within {CLOSE_THRESHOLD} pts) or ends in a thriller.
        </div>
      ) : (
        <div className="space-y-2 max-h-[60vh] overflow-y-auto">
          {alerts.map((a) => (
            <div key={a.id + a.ts} className="panel p-2.5 flex gap-2 items-start">
              <div className={"mt-0.5 size-7 rounded grid place-items-center shrink-0 " + (a.kind === "close" ? "bg-[var(--live)]/20 text-[oklch(0.78_0.18_25)]" : a.kind === "final" ? "bg-gold/20 text-gold" : "bg-accent/40 text-muted-foreground")}>
                <Zap size={14} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 mb-0.5">
                  <TeamFlag city={a.awayCity} size={14} />
                  <TeamFlag city={a.homeCity} size={14} />
                </div>
                <div className="text-xs font-semibold leading-snug">{a.title}</div>
                <div className="text-[11px] text-muted-foreground">{a.body}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
