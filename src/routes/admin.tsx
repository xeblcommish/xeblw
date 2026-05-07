import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { TeamFlag } from "@/components/TeamFlag";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { TEAMS, teamById, PLAYERS, GAMES, gamesOnDay, dateOfDay, dayOfDate, fmtDayLong, GAMES_PER_DAY, scheduleMaxDay } from "@/lib/league";
import { fetchSheetGames } from "@/lib/sheets.functions";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () => ({
    meta: [{ title: "Mod Panel — XEBL" }, { name: "robots", content: "noindex" }],
  }),
});

type News = { id: string; title: string; body: string; category: string; created_at: string; image_url: string | null; body_html: string | null; image_caption: string | null };
type LiveScore = {
  id: string;
  home_team: string; home_short: string;
  away_team: string; away_short: string;
  home_score: number; away_score: number;
  status: string; period: string | null;
  game_time: string;
};

type Tab = "news" | "scores" | "oldscores" | "sheets" | "records" | "players" | "schedule" | "bracket" | "ticker" | "tv";

function AdminPage() {
  const { user, isMod, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("scores");

  useEffect(() => { if (!loading && !user) navigate({ to: "/login" }); }, [user, loading, navigate]);

  if (loading) return <PageShell><div className="p-12 text-center text-muted-foreground">Loading…</div></PageShell>;
  if (user && !isMod) {
    return (
      <PageShell>
        <div className="max-w-md mx-auto px-4 py-20 text-center">
          <h1 className="font-display font-bold text-3xl mb-3">Access denied</h1>
          <p className="text-muted-foreground">Only the league moderator can access this panel.</p>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">Moderator</div>
        <h1 className="font-display font-extrabold text-4xl mb-6">Control Panel</h1>

        <div className="flex flex-wrap gap-2 border-b border-border mb-6">
          <TabBtn active={tab === "scores"} onClick={() => setTab("scores")}>Live Scores</TabBtn>
          <TabBtn active={tab === "oldscores"} onClick={() => setTab("oldscores")}>Old Scores</TabBtn>
          <TabBtn active={tab === "ticker"} onClick={() => setTab("ticker")}>Top Ticker</TabBtn>
          <TabBtn active={tab === "schedule"} onClick={() => setTab("schedule")}>Schedule</TabBtn>
          <TabBtn active={tab === "bracket"} onClick={() => setTab("bracket")}>Bracket</TabBtn>
          <TabBtn active={tab === "records"} onClick={() => setTab("records")}>Team Records</TabBtn>
          <TabBtn active={tab === "players"} onClick={() => setTab("players")}>Player Photos</TabBtn>
          <TabBtn active={tab === "sheets"} onClick={() => setTab("sheets")}>Sheets Sync</TabBtn>
          <TabBtn active={tab === "tv"} onClick={() => setTab("tv")}>TV Networks</TabBtn>
          <TabBtn active={tab === "news"} onClick={() => setTab("news")}>News</TabBtn>
        </div>

        <TvNetworksDatalist />

        {tab === "news" && <NewsAdmin />}
        {tab === "scores" && <ScoresAdmin />}
        {tab === "oldscores" && <OldScoresAdmin />}
        {tab === "ticker" && <TickerAdmin />}
        {tab === "schedule" && <ScheduleAdmin />}
        {tab === "bracket" && <BracketAdmin />}
        {tab === "sheets" && <SheetsAdmin />}
        {tab === "records" && <RecordsAdmin />}
        {tab === "players" && <PlayersAdmin />}
        {tab === "tv" && <TvNetworksAdmin />}
      </div>
    </PageShell>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={"px-4 py-2.5 text-sm font-display font-semibold border-b-2 -mb-px transition-colors " + (active ? "text-gold border-gold" : "text-muted-foreground border-transparent hover:text-foreground")}>
      {children}
    </button>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

/* ---------------- News ---------------- */
function NewsAdmin() {
  const [items, setItems] = useState<News[]>([]);
  const [editing, setEditing] = useState<News | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [category, setCategory] = useState("News");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageCaption, setImageCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const { data } = await supabase.from("news_posts").select("*").order("created_at", { ascending: false });
    setItems((data as News[] | null) ?? []);
  };
  useEffect(() => { load(); }, []);

  const startEdit = (n: News) => {
    setEditing(n);
    setTitle(n.title); setBody(n.body); setBodyHtml(n.body_html ?? ""); setCategory(n.category);
    setImageUrl(n.image_url); setImageCaption(n.image_caption ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const reset = () => {
    setEditing(null); setTitle(""); setBody(""); setBodyHtml(""); setCategory("News");
    setImageUrl(null); setImageCaption("");
  };

  const uploadImage = async (file: File) => {
    setBusy(true); setMsg(null);
    const path = `${Date.now()}-${file.name.replace(/[^a-z0-9.-]/gi, "_")}`;
    const { error } = await supabase.storage.from("news-images").upload(path, file, { upsert: false });
    if (error) { setMsg(error.message); setBusy(false); return; }
    const { data } = supabase.storage.from("news-images").getPublicUrl(path);
    setImageUrl(data.publicUrl);
    setBusy(false); setMsg("Image uploaded.");
  };

  const uploadHtml = async (file: File) => {
    setBusy(true); setMsg(null);
    try {
      const text = await file.text();
      setBodyHtml(text);
      setMsg("HTML loaded into editor.");
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const payload = {
      title, body, category,
      image_url: imageUrl,
      body_html: bodyHtml.trim() || null,
      image_caption: imageCaption.trim() || null,
    };
    const { error } = editing
      ? await supabase.from("news_posts").update(payload).eq("id", editing.id)
      : await supabase.from("news_posts").insert(payload);
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setMsg(editing ? "Updated." : "Published."); reset(); load();
  };
  const del = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    await supabase.from("news_posts").delete().eq("id", id);
    if (editing?.id === id) reset();
    load();
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <form onSubmit={submit} className="panel-gold-border p-6 space-y-4 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-xl">{editing ? "Edit post" : "New post"}</h2>
          {editing && <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-gold">Cancel edit</button>}
        </div>
        <Field label="Category">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm">
            {["News", "Trades", "Injuries", "Recap", "Analysis", "League"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Title">
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm" />
        </Field>
        <Field label="Image (optional)">
          <div className="flex items-center gap-3">
            <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0])}
              className="text-xs file:bg-gold file:border-0 file:px-3 file:py-1.5 file:rounded file:text-[var(--gold-foreground)] file:font-bold file:mr-3 file:cursor-pointer" />
            {imageUrl && <button type="button" onClick={() => { setImageUrl(null); setImageCaption(""); }} className="text-xs text-[oklch(0.78_0.18_25)]">Remove</button>}
          </div>
          {imageUrl && <img src={imageUrl} alt="preview" className="mt-2 max-h-40 rounded border border-border" />}
        </Field>
        {imageUrl && (
          <Field label="Image caption">
            <input value={imageCaption} onChange={(e) => setImageCaption(e.target.value)} maxLength={300}
              placeholder="Caption shown under the image"
              className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm" />
          </Field>
        )}
        <Field label="Body (plain text — used if no HTML provided)">
          <textarea value={body} onChange={(e) => setBody(e.target.value)} required rows={6} className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm" />
        </Field>
        <Field label="HTML body (optional — overrides plain text on the story page)">
          <div className="flex items-center gap-3 mb-2">
            <input type="file" accept=".html,.htm,text/html" onChange={(e) => e.target.files?.[0] && uploadHtml(e.target.files[0])}
              className="text-xs file:bg-gold file:border-0 file:px-3 file:py-1.5 file:rounded file:text-[var(--gold-foreground)] file:font-bold file:mr-3 file:cursor-pointer" />
            {bodyHtml && <button type="button" onClick={() => setBodyHtml("")} className="text-xs text-[oklch(0.78_0.18_25)]">Clear HTML</button>}
          </div>
          <textarea value={bodyHtml} onChange={(e) => setBodyHtml(e.target.value)} rows={8}
            placeholder="<p>Paste or upload an HTML file…</p>"
            className="w-full bg-input border border-border rounded-md px-3 py-2 text-xs font-mono" />
        </Field>
        {msg && <div className="text-xs text-gold">{msg}</div>}
        <button disabled={busy} className="px-4 py-2.5 rounded-md gold-gradient text-[var(--gold-foreground)] font-display font-bold text-sm disabled:opacity-50">
          {busy ? "Saving…" : editing ? "Update post" : "Publish"}
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="font-display font-bold text-xl">Posts ({items.length})</h2>
        {items.length === 0 && <div className="text-muted-foreground text-sm">No posts yet.</div>}
        {items.map((n) => (
          <div key={n.id} className="panel p-4 flex gap-3">
            {n.image_url && <img src={n.image_url} alt="" className="size-14 rounded object-cover shrink-0" />}
            <div className="flex-1 min-w-0">
              <div className="text-[10px] uppercase text-gold font-bold tracking-wider">{n.category}</div>
              <div className="font-display font-bold truncate">{n.title}</div>
              <div className="text-[11px] text-muted-foreground font-mono">{new Date(n.created_at).toLocaleString()}</div>
            </div>
            <div className="flex flex-col gap-1 shrink-0">
              <button onClick={() => startEdit(n)} className="text-xs text-gold hover:underline">Edit</button>
              <button onClick={() => del(n.id)} className="text-xs text-[oklch(0.78_0.18_25)] hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Old Scores (past games) ---------------- */
function OldScoresAdmin() {
  const today = useMemo(() => dayOfDate(new Date()), []);
  const [overrides, setOverrides] = useState<Record<number, GameOverride>>({});
  const [added, setAdded] = useState<AddedSchedGame[]>([]);
  const [live, setLive] = useState<LiveScore[]>([]);
  const [horizon, setHorizon] = useState(7);
  const [msg, setMsg] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const minDay = Math.max(0, today - horizon);
    Promise.all([
      supabase.from("game_overrides").select("*"),
      supabase.from("schedule_added_games").select("*").gte("day_index", minDay).lt("day_index", today).order("day_index", { ascending: false }),
      supabase.from("live_scores").select("*"),
    ]).then(([ovRes, addRes, liveRes]) => {
      const map: Record<number, GameOverride> = {};
      ((ovRes.data as GameOverride[] | null) ?? []).forEach((o) => { map[o.g_id] = o; });
      setOverrides(map);
      setAdded((addRes.data as AddedSchedGame[] | null) ?? []);
      setLive((liveRes.data as LiveScore[] | null) ?? []);
    });
  }, [today, horizon, refresh]);

  const days = useMemo(() => {
    const minDay = Math.max(0, today - horizon);
    const out: { day: number; rows: ScheduleRow[] }[] = [];
    for (let d = today - 1; d >= minDay; d--) {
      const baseRows: ScheduleRow[] = gamesOnDay(d)
        .filter((g) => {
          const ov = overrides[g.gId];
          if (!ov) return true;
          if (ov.deleted) return false;
          if (ov.day_index != null && ov.day_index !== d) return false;
          return true;
        })
        .map<ScheduleRow>((g) => {
          const ov = overrides[g.gId];
          return {
            key: `g-${g.gId}`, source: "schedule", day: d, gId: g.gId,
            homeId: ov?.home_team_id ?? g.home,
            awayId: ov?.away_team_id ?? g.away,
            homeScore: ov?.home_score ?? null,
            awayScore: ov?.away_score ?? null,
            gameTime: ov?.game_time ?? null,
            playoffRound: ov?.playoff_round ?? null,
            playoffLabel: ov?.playoff_label ?? null,
            hideFromStrip: ov?.hide_from_strip ?? false,
            tvNetwork: ov?.tv_network ?? null,
            seriesText: ov?.series_text ?? null,
            homeSeed: ov?.home_seed ?? null,
            awaySeed: ov?.away_seed ?? null,
          };
        });
      Object.values(overrides).forEach((ov) => {
        if (ov.day_index === d && !ov.deleted) {
          const orig = gamesOnDay(Math.floor((ov.g_id - 1) / GAMES_PER_DAY)).find((g) => g.gId === ov.g_id);
          if (orig && Math.floor((ov.g_id - 1) / GAMES_PER_DAY) !== d) {
            baseRows.push({
              key: `g-${ov.g_id}`, source: "schedule", day: d, gId: ov.g_id,
              homeId: ov.home_team_id ?? orig.home,
              awayId: ov.away_team_id ?? orig.away,
              homeScore: ov.home_score ?? null, awayScore: ov.away_score ?? null,
              gameTime: ov.game_time ?? null,
              playoffRound: ov.playoff_round ?? null,
              playoffLabel: ov.playoff_label ?? null,
              hideFromStrip: ov.hide_from_strip ?? false,
              tvNetwork: ov.tv_network ?? null,
              seriesText: ov.series_text ?? null,
              homeSeed: ov.home_seed ?? null,
              awaySeed: ov.away_seed ?? null,
            });
          }
        }
      });
      added.filter((g) => g.day_index === d).forEach((g) => {
        baseRows.push({
          key: `a-${g.id}`, source: "added", day: d, addedId: g.id, addedGId: g.g_id,
          homeId: g.home_team_id, awayId: g.away_team_id,
          homeScore: g.home_score, awayScore: g.away_score,
          gameTime: g.game_time,
          playoffRound: g.playoff_round ?? null,
          playoffLabel: g.playoff_label ?? null,
          hideFromStrip: g.hide_from_strip ?? false,
          tvNetwork: g.tv_network ?? null,
          seriesText: g.series_text ?? null,
          homeSeed: g.home_seed ?? null,
          awaySeed: g.away_seed ?? null,
        });
      });
      out.push({ day: d, rows: baseRows });
    }
    return out;
  }, [today, horizon, overrides, added]);

  const findLiveFor = (homeId: number, awayId: number): LiveScore | undefined => {
    const home = teamById(homeId); const away = teamById(awayId);
    if (!home || !away) return undefined;
    return live.find((l) =>
      (l.home_team === home.city || l.home_short === home.shortName) &&
      (l.away_team === away.city || l.away_short === away.shortName));
  };

  const upsertLive = async (homeId: number, awayId: number, patch: Partial<Omit<LiveScore, "id">>) => {
    setMsg(null);
    const home = teamById(homeId); const away = teamById(awayId);
    if (!home || !away) return;
    const existing = findLiveFor(homeId, awayId);
    const base = {
      home_team: home.city, home_short: home.shortName,
      away_team: away.city, away_short: away.shortName,
      home_score: existing?.home_score ?? 0, away_score: existing?.away_score ?? 0,
      status: existing?.status ?? "final", period: existing?.period ?? "",
      game_time: existing?.game_time ?? new Date().toISOString(),
    };
    const next = { ...base, ...patch };
    if (existing) {
      const { error } = await supabase.from("live_scores").update(next).eq("id", existing.id);
      if (error) { setMsg(error.message); return; }
    } else {
      const { error } = await supabase.from("live_scores").insert(next);
      if (error) { setMsg(error.message); return; }
    }
    setRefresh((r) => r + 1);
  };
  const removeLive = async (homeId: number, awayId: number) => {
    const existing = findLiveFor(homeId, awayId);
    if (!existing) return;
    await supabase.from("live_scores").delete().eq("id", existing.id);
    setRefresh((r) => r + 1);
  };
  const saveScheduleFields = async (
    row: ScheduleRow,
    patch: { game_time?: string | null; playoff_round?: string | null; playoff_label?: string | null; hide_from_strip?: boolean; tv_network?: string | null; series_text?: string | null; home_seed?: number | null; away_seed?: number | null },
  ) => {
    setMsg(null);
    if (row.source === "schedule" && row.gId != null) {
      const cur = overrides[row.gId];
      const next = {
        g_id: row.gId,
        home_score: cur?.home_score ?? null, away_score: cur?.away_score ?? null,
        day_index: cur?.day_index ?? null,
        home_team_id: cur?.home_team_id ?? null, away_team_id: cur?.away_team_id ?? null,
        notes: null, deleted: cur?.deleted ?? false,
        game_time: cur?.game_time ?? null,
        playoff_round: cur?.playoff_round ?? null,
        playoff_label: cur?.playoff_label ?? null,
        hide_from_strip: cur?.hide_from_strip ?? false,
        ...patch,
      };
      const { error } = await supabase.from("game_overrides").upsert(next as never, { onConflict: "g_id" });
      if (error) { setMsg(error.message); return; }
    } else if (row.source === "added" && row.addedId) {
      const { error } = await supabase.from("schedule_added_games").update(patch as never).eq("id", row.addedId);
      if (error) { setMsg(error.message); return; }
    }
    setRefresh((r) => r + 1);
  };

  return (
    <div className="space-y-4">
      <div className="panel-gold-border p-4">
        <h2 className="font-display font-bold text-lg mb-1">Old Scores</h2>
        <p className="text-xs text-muted-foreground">
          Edit final scores and metadata for past games. Only games before today are shown here.
        </p>
        {msg && <div className="text-xs text-gold mt-2">{msg}</div>}
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span className="text-muted-foreground uppercase tracking-wider font-bold">Show last</span>
          <select value={horizon} onChange={(e) => setHorizon(Number(e.target.value))} className="bg-input border border-border rounded px-2 py-1">
            <option value={3}>3 days</option>
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
            <option value={365}>Full season</option>
          </select>
        </div>
      </div>

      {days.map(({ day, rows }) => (
        <div key={day} className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display font-bold text-base text-gold">{fmtDayLong(dateOfDay(day))}</h3>
            <span className="text-[10px] text-muted-foreground">{rows.length} games</span>
          </div>
          {rows.length === 0 ? (
            <div className="panel p-4 text-xs text-muted-foreground">No games.</div>
          ) : (
            <div className="space-y-2">
              {rows.map((row) => (
                <LiveScoreRow
                  key={row.key}
                  row={row}
                  liveMatch={findLiveFor(row.homeId, row.awayId)}
                  onSaveLive={(patch) => upsertLive(row.homeId, row.awayId, patch)}
                  onClearLive={() => removeLive(row.homeId, row.awayId)}
                  onSaveTime={(t) => saveScheduleFields(row, { game_time: t.trim() || null })}
                  onSaveMeta={(patch) => saveScheduleFields(row, patch)}
                />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Live Scores (schedule-driven) ---------------- */
type GameOverride = {
  g_id: number;
  home_score: number | null;
  away_score: number | null;
  day_index: number | null;
  home_team_id: number | null;
  away_team_id: number | null;
  game_time: string | null;
  deleted: boolean | null;
  playoff_round: string | null;
  playoff_label: string | null;
  hide_from_strip: boolean | null;
  tv_network: string | null;
  series_text: string | null;
  home_seed: number | null;
  away_seed: number | null;
};
type AddedSchedGame = {
  id: string;
  g_id: number;
  day_index: number;
  home_team_id: number;
  away_team_id: number;
  home_score: number | null;
  away_score: number | null;
  game_time: string | null;
  playoff_round: string | null;
  playoff_label: string | null;
  hide_from_strip: boolean | null;
  tv_network: string | null;
  series_text: string | null;
  home_seed: number | null;
  away_seed: number | null;
};

type ScheduleRow = {
  key: string;
  source: "schedule" | "added";
  day: number;
  gId?: number;
  addedId?: string;
  addedGId?: number;
  homeId: number;
  awayId: number;
  homeScore: number | null;
  awayScore: number | null;
  gameTime: string | null;
  playoffRound: string | null;
  playoffLabel: string | null;
  hideFromStrip: boolean;
  tvNetwork: string | null;
  seriesText: string | null;
  homeSeed: number | null;
  awaySeed: number | null;
};

function ScoresAdmin() {
  const today = useMemo(() => dayOfDate(new Date()), []);
  const [overrides, setOverrides] = useState<Record<number, GameOverride>>({});
  const [added, setAdded] = useState<AddedSchedGame[]>([]);
  const [live, setLive] = useState<LiveScore[]>([]);
  const [horizon, setHorizon] = useState(7);
  const [msg, setMsg] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const max = Math.min(today + horizon, scheduleMaxDay(today));
    Promise.all([
      supabase.from("game_overrides").select("*"),
      supabase.from("schedule_added_games").select("*").gte("day_index", today).lte("day_index", max).order("day_index"),
      supabase.from("live_scores").select("*"),
    ]).then(([ovRes, addRes, liveRes]) => {
      const map: Record<number, GameOverride> = {};
      ((ovRes.data as GameOverride[] | null) ?? []).forEach((o) => { map[o.g_id] = o; });
      setOverrides(map);
      setAdded((addRes.data as AddedSchedGame[] | null) ?? []);
      setLive((liveRes.data as LiveScore[] | null) ?? []);
    });
    const ch = supabase
      .channel("admin_live_scores")
      .on("postgres_changes", { event: "*", schema: "public", table: "live_scores" }, () => {
        supabase.from("live_scores").select("*").then(({ data }) => setLive((data as LiveScore[] | null) ?? []));
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [today, horizon, refresh]);

  // Build day-by-day schedule rows for today + horizon days
  const days = useMemo(() => {
    const max = Math.min(today + horizon, scheduleMaxDay(today));
    const out: { day: number; rows: ScheduleRow[] }[] = [];
    for (let d = today; d <= max; d++) {
      const baseRows: ScheduleRow[] = gamesOnDay(d)
        .filter((g) => {
          const ov = overrides[g.gId];
          if (!ov) return true;
          if (ov.deleted) return false;
          if (ov.day_index != null && ov.day_index !== d) return false;
          return true;
        })
        .map<ScheduleRow>((g) => {
          const ov = overrides[g.gId];
          return {
            key: `g-${g.gId}`,
            source: "schedule",
            day: d,
            gId: g.gId,
            homeId: ov?.home_team_id ?? g.home,
            awayId: ov?.away_team_id ?? g.away,
            homeScore: ov?.home_score ?? null,
            awayScore: ov?.away_score ?? null,
            gameTime: ov?.game_time ?? null,
            playoffRound: ov?.playoff_round ?? null,
            playoffLabel: ov?.playoff_label ?? null,
            hideFromStrip: ov?.hide_from_strip ?? false,
            tvNetwork: ov?.tv_network ?? null,
            seriesText: ov?.series_text ?? null,
            homeSeed: ov?.home_seed ?? null,
            awaySeed: ov?.away_seed ?? null,
          };
        });

      // Games moved IN to this day
      Object.values(overrides).forEach((ov) => {
        if (ov.day_index === d && !ov.deleted) {
          const orig = gamesOnDay(Math.floor((ov.g_id - 1) / GAMES_PER_DAY)).find((g) => g.gId === ov.g_id);
          if (orig && Math.floor((ov.g_id - 1) / GAMES_PER_DAY) !== d) {
            baseRows.push({
              key: `g-${ov.g_id}`,
              source: "schedule",
              day: d,
              gId: ov.g_id,
              homeId: ov.home_team_id ?? orig.home,
              awayId: ov.away_team_id ?? orig.away,
              homeScore: ov.home_score ?? null,
              awayScore: ov.away_score ?? null,
              gameTime: ov.game_time ?? null,
              playoffRound: ov.playoff_round ?? null,
              playoffLabel: ov.playoff_label ?? null,
              hideFromStrip: ov.hide_from_strip ?? false,
              tvNetwork: ov.tv_network ?? null,
              seriesText: ov.series_text ?? null,
              homeSeed: ov.home_seed ?? null,
              awaySeed: ov.away_seed ?? null,
            });
          }
        }
      });

      added.filter((g) => g.day_index === d).forEach((g) => {
        baseRows.push({
          key: `a-${g.id}`,
          source: "added",
          day: d,
          addedId: g.id,
          addedGId: g.g_id,
          homeId: g.home_team_id,
          awayId: g.away_team_id,
          homeScore: g.home_score,
          awayScore: g.away_score,
          gameTime: g.game_time,
          playoffRound: g.playoff_round ?? null,
          playoffLabel: g.playoff_label ?? null,
          hideFromStrip: g.hide_from_strip ?? false,
          tvNetwork: g.tv_network ?? null,
          seriesText: g.series_text ?? null,
          homeSeed: g.home_seed ?? null,
          awaySeed: g.away_seed ?? null,
        });
      });

      out.push({ day: d, rows: baseRows });
    }
    return out;
  }, [today, horizon, overrides, added]);

  const findLiveFor = (homeId: number, awayId: number): LiveScore | undefined => {
    const home = teamById(homeId);
    const away = teamById(awayId);
    if (!home || !away) return undefined;
    return live.find(
      (l) =>
        (l.home_team === home.city || l.home_short === home.shortName) &&
        (l.away_team === away.city || l.away_short === away.shortName)
    );
  };

  const upsertLive = async (homeId: number, awayId: number, patch: Partial<Omit<LiveScore, "id">>) => {
    setMsg(null);
    const home = teamById(homeId);
    const away = teamById(awayId);
    if (!home || !away) return;
    const existing = findLiveFor(homeId, awayId);
    const base = {
      home_team: home.city,
      home_short: home.shortName,
      away_team: away.city,
      away_short: away.shortName,
      home_score: existing?.home_score ?? 0,
      away_score: existing?.away_score ?? 0,
      status: existing?.status ?? "live",
      period: existing?.period ?? "",
      game_time: existing?.game_time ?? new Date().toISOString(),
    };
    const next = { ...base, ...patch };
    if (existing) {
      const { error } = await supabase.from("live_scores").update(next).eq("id", existing.id);
      if (error) { setMsg(error.message); return; }
    } else {
      const { error } = await supabase.from("live_scores").insert(next);
      if (error) { setMsg(error.message); return; }
    }
    setRefresh((r) => r + 1);
  };

  const removeLive = async (homeId: number, awayId: number) => {
    const existing = findLiveFor(homeId, awayId);
    if (!existing) return;
    await supabase.from("live_scores").delete().eq("id", existing.id);
    setRefresh((r) => r + 1);
  };

  const saveScheduleFields = async (
    row: ScheduleRow,
    patch: { game_time?: string | null; playoff_round?: string | null; playoff_label?: string | null; hide_from_strip?: boolean; tv_network?: string | null; series_text?: string | null; home_seed?: number | null; away_seed?: number | null },
  ) => {
    setMsg(null);
    if (row.source === "schedule" && row.gId != null) {
      const cur = overrides[row.gId];
      const next = {
        g_id: row.gId,
        home_score: cur?.home_score ?? null,
        away_score: cur?.away_score ?? null,
        day_index: cur?.day_index ?? null,
        home_team_id: cur?.home_team_id ?? null,
        away_team_id: cur?.away_team_id ?? null,
        notes: null,
        deleted: cur?.deleted ?? false,
        game_time: cur?.game_time ?? null,
        playoff_round: cur?.playoff_round ?? null,
        playoff_label: cur?.playoff_label ?? null,
        hide_from_strip: cur?.hide_from_strip ?? false,
        ...patch,
      };
      const { error } = await supabase.from("game_overrides").upsert(next as never, { onConflict: "g_id" });
      if (error) { setMsg(error.message); return; }
    } else if (row.source === "added" && row.addedId) {
      const { error } = await supabase.from("schedule_added_games").update(patch as never).eq("id", row.addedId);
      if (error) { setMsg(error.message); return; }
    }
    setRefresh((r) => r + 1);
  };

  const saveTime = (row: ScheduleRow, time: string) =>
    saveScheduleFields(row, { game_time: time.trim() || null });

  const moveRowToDay = async (row: ScheduleRow, newDay: number) => {
    if (newDay === row.day) return;
    setMsg(null);
    if (row.source === "schedule" && row.gId != null) {
      const cur = overrides[row.gId];
      const next = {
        g_id: row.gId,
        home_score: cur?.home_score ?? null,
        away_score: cur?.away_score ?? null,
        day_index: newDay,
        home_team_id: cur?.home_team_id ?? null,
        away_team_id: cur?.away_team_id ?? null,
        notes: null,
        deleted: cur?.deleted ?? false,
        game_time: cur?.game_time ?? null,
        playoff_round: cur?.playoff_round ?? null,
        playoff_label: cur?.playoff_label ?? null,
        hide_from_strip: cur?.hide_from_strip ?? false,
      };
      const { error } = await supabase.from("game_overrides").upsert(next as never, { onConflict: "g_id" });
      if (error) { setMsg(error.message); return; }
    } else if (row.source === "added" && row.addedId) {
      const { error } = await supabase.from("schedule_added_games").update({ day_index: newDay } as never).eq("id", row.addedId);
      if (error) { setMsg(error.message); return; }
    }
    setRefresh((r) => r + 1);
  };

  return (
    <div className="space-y-4">
      <div className="panel-gold-border p-4">
        <h2 className="font-display font-bold text-lg mb-1">Live Scores</h2>
        <p className="text-xs text-muted-foreground">
          Edit live scores, status, period, and game time directly from the schedule. Only today and future games are
          shown — past games are managed in the Schedule tab. Saved scores show on the public scoreboard automatically.
        </p>
        {msg && <div className="text-xs text-gold mt-2">{msg}</div>}
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span className="text-muted-foreground uppercase tracking-wider font-bold">Show next</span>
          <select
            value={horizon}
            onChange={(e) => setHorizon(Number(e.target.value))}
            className="bg-input border border-border rounded px-2 py-1"
          >
            <option value={1}>1 day</option>
            <option value={3}>3 days</option>
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
            <option value={30}>30 days</option>
          </select>
        </div>
      </div>

      {days.map(({ day, rows }) => (
        <div
          key={day}
          className="space-y-2"
          onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("ring-2", "ring-gold"); }}
          onDragLeave={(e) => { e.currentTarget.classList.remove("ring-2", "ring-gold"); }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.classList.remove("ring-2", "ring-gold");
            const data = e.dataTransfer.getData("application/x-xebl-row");
            if (!data) return;
            try {
              const r = JSON.parse(data) as ScheduleRow;
              moveRowToDay(r, day);
            } catch { /* ignore */ }
          }}
        >
          <div className="flex items-baseline justify-between">
            <h3 className="font-display font-bold text-base text-gold">
              {day === today ? "Today · " : ""}{fmtDayLong(dateOfDay(day))}
            </h3>
            <span className="text-[10px] text-muted-foreground">{rows.length} games · drop here to move</span>
          </div>
          {rows.length === 0 ? (
            <div className="panel p-4 text-xs text-muted-foreground">No games scheduled. Drop a game here to move it.</div>
          ) : (
            <div className="space-y-2">
              {rows.map((row) => (
                <div
                  key={row.key}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("application/x-xebl-row", JSON.stringify(row));
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  className="cursor-move"
                >
                  <LiveScoreRow
                    row={row}
                    liveMatch={findLiveFor(row.homeId, row.awayId)}
                    onSaveLive={(patch) => upsertLive(row.homeId, row.awayId, patch)}
                    onClearLive={() => removeLive(row.homeId, row.awayId)}
                    onSaveTime={(t) => saveTime(row, t)}
                    onSaveMeta={(patch) => saveScheduleFields(row, patch)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function LiveScoreRow({
  row, liveMatch, onSaveLive, onClearLive, onSaveTime, onSaveMeta,
}: {
  row: ScheduleRow;
  liveMatch: LiveScore | undefined;
  onSaveLive: (patch: Partial<Omit<LiveScore, "id">>) => void | Promise<void>;
  onClearLive: () => void | Promise<void>;
  onSaveTime: (time: string) => void | Promise<void>;
  onSaveMeta: (patch: { playoff_round?: string | null; playoff_label?: string | null; hide_from_strip?: boolean; tv_network?: string | null; series_text?: string | null; home_seed?: number | null; away_seed?: number | null }) => void | Promise<void>;
}) {
  const home = teamById(row.homeId);
  const away = teamById(row.awayId);
  const status = liveMatch?.status ?? "scheduled";
  const period = liveMatch?.period ?? "";
  const homeScore = liveMatch?.home_score ?? row.homeScore ?? 0;
  const awayScore = liveMatch?.away_score ?? row.awayScore ?? 0;
  const time = row.gameTime ?? "";
  const hidden = row.hideFromStrip;

  return (
    <div className="panel p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          {away && <TeamFlag city={away.city} size={18} />}
          <span className="font-mono font-bold text-gold">{away?.shortName ?? "AWY"}</span>
          <span className="text-muted-foreground">@</span>
          {home && <TeamFlag city={home.city} size={18} />}
          <span className="font-mono font-bold text-gold">{home?.shortName ?? "HOM"}</span>
          {row.gId && <span className="ml-2 text-[10px] font-mono text-muted-foreground">#{row.gId}</span>}
          {row.source === "added" && row.addedGId && <span className="ml-2 text-[10px] font-mono text-muted-foreground">#{row.addedGId}</span>}
          {row.source === "added" && <span className="ml-2 text-[10px] font-mono text-gold">NEW</span>}
          {row.playoffRound && (
            <span className="ml-1 text-[9px] uppercase tracking-wider text-gold border border-gold/50 rounded px-1.5 py-0.5">
              {row.playoffRound}{row.playoffLabel ? ` · ${row.playoffLabel}` : ""}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onSaveMeta({ hide_from_strip: !hidden })}
            className={"text-[10px] uppercase tracking-wider px-2 py-1 rounded border " + (hidden
              ? "border-[oklch(0.78_0.18_25)] text-[oklch(0.78_0.18_25)]"
              : "border-gold text-gold")}
            title={hidden ? "Currently hidden from top ticker" : "Currently shown in top ticker"}
          >
            {hidden ? "Hidden from ticker" : "On ticker"}
          </button>
          {liveMatch && (
            <button
              onClick={() => onClearLive()}
              className="text-[10px] text-[oklch(0.78_0.18_25)] hover:underline uppercase tracking-wider"
            >
              Clear live
            </button>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Away
          <input
            type="number"
            defaultValue={awayScore}
            onBlur={(e) => onSaveLive({ away_score: Number(e.target.value) })}
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm font-mono"
          />
        </label>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Home
          <input
            type="number"
            defaultValue={homeScore}
            onBlur={(e) => onSaveLive({ home_score: Number(e.target.value) })}
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm font-mono"
          />
        </label>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Status
          <select
            defaultValue={status}
            onChange={(e) => onSaveLive({ status: e.target.value })}
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm"
          >
            <option value="scheduled">Scheduled</option>
            <option value="live">Live</option>
            <option value="final">Final</option>
            <option value="final/ot">Final/OT</option>
            <option value="final/3h">Final/3H</option>
          </select>
        </label>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Period
          <input
            defaultValue={period}
            onBlur={(e) => onSaveLive({ period: e.target.value })}
            placeholder="H2 · 80+"
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm"
          />
        </label>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Time
          <div className="mt-1 flex items-center gap-1">
            <input
              defaultValue={time}
              onBlur={(e) => onSaveTime(e.target.value)}
              placeholder="7:30 PM or TBD"
              className="flex-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm"
            />
            {time && (
              <button
                type="button"
                onClick={() => onSaveTime("")}
                title="Clear (TBD)"
                className="px-2 py-1.5 text-[10px] border border-border rounded text-muted-foreground hover:text-gold hover:border-gold"
              >
                TBD
              </button>
            )}
          </div>
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Playoff round
          <select
            value={row.playoffRound ?? ""}
            onChange={(e) => onSaveMeta({ playoff_round: e.target.value || null })}
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm"
          >
            <option value="">— Regular season —</option>
            <option value="Wild Card">Wild Card</option>
            <option value="Play-In">Play-In</option>
            <option value="First Round">First Round</option>
            <option value="Conference Semifinals">Conference Semifinals</option>
            <option value="Conference Finals">Conference Finals</option>
            <option value="Finals">Finals</option>
          </select>
        </label>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Game label
          <select
            value={row.playoffLabel ?? ""}
            onChange={(e) => onSaveMeta({ playoff_label: e.target.value || null })}
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm"
            disabled={!row.playoffRound}
          >
            <option value="">—</option>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={`Game ${n}`}>Game {n}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Away seed
          <input
            type="number" min={1} max={32}
            defaultValue={row.awaySeed ?? ""}
            onBlur={(e) => onSaveMeta({ away_seed: e.target.value === "" ? null : Number(e.target.value) })}
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm font-mono"
          />
        </label>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Home seed
          <input
            type="number" min={1} max={32}
            defaultValue={row.homeSeed ?? ""}
            onBlur={(e) => onSaveMeta({ home_seed: e.target.value === "" ? null : Number(e.target.value) })}
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm font-mono"
          />
        </label>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          TV network
          <input
            list="xebl-tv-networks"
            defaultValue={row.tvNetwork ?? ""}
            onBlur={(e) => onSaveMeta({ tv_network: e.target.value.trim() || null })}
            placeholder="ESPN, TNT…"
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm"
          />
        </label>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          Series text
          <input
            defaultValue={row.seriesText ?? ""}
            onBlur={(e) => onSaveMeta({ series_text: e.target.value.trim() || null })}
            placeholder="CUBA leads 1-0"
            className="mt-1 w-full bg-input border border-border rounded px-2 py-1.5 text-sm"
          />
        </label>
      </div>
    </div>
  );
}

/* ---------------- Sheets Sync ---------------- */
function SheetsAdmin() {
  const [tab, setTab] = useState("Scoreboard");
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<string[][]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [parsed, setParsed] = useState<Array<Omit<LiveScore, "id">>>([]);

  const fetchRows = async () => {
    setBusy(true); setMsg(null); setRows([]); setParsed([]);
    try {
      const r = await fetchSheetGames({ data: { tab } });
      if (!r.ok) { setMsg(r.error); setBusy(false); return; }
      setRows(r.rows);
      // Parse the Scoreboard layout: away# | away country | ... | away score | ... | home# | home country | ... | home score | FINAL/LIVE
      const games: Array<Omit<LiveScore, "id">> = [];
      for (const row of r.rows) {
        if (!row || row.length < 16) continue;
        const awayCity = row[4]?.trim();
        const awayScore = Number(row[7]);
        const homeCity = row[10]?.trim();
        const homeScore = Number(row[13]);
        const status = (row[14] ?? "").trim().toLowerCase();
        if (!awayCity || !homeCity || isNaN(awayScore) || isNaN(homeScore)) continue;
        const awayT = TEAMS.find((t) => t.city.toLowerCase() === awayCity.toLowerCase());
        const homeT = TEAMS.find((t) => t.city.toLowerCase() === homeCity.toLowerCase());
        games.push({
          away_team: awayCity,
          away_short: awayT?.shortName ?? awayCity.slice(0, 4).toUpperCase(),
          home_team: homeCity,
          home_short: homeT?.shortName ?? homeCity.slice(0, 4).toUpperCase(),
          away_score: awayScore, home_score: homeScore,
          status: status === "final" ? "final" : status.includes("live") || /\d+\+/.test(status) ? "live" : "scheduled",
          period: row[14] || null,
          game_time: new Date().toISOString(),
        });
      }
      setParsed(games);
      setMsg(`${games.length} games parsed from "${tab}".`);
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
  };

  const importAll = async (replace: boolean) => {
    if (!parsed.length) return;
    setBusy(true); setMsg(null);
    if (replace) {
      const { error } = await supabase.from("live_scores").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (error) { setMsg(error.message); setBusy(false); return; }
    }
    const { error } = await supabase.from("live_scores").insert(parsed);
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setMsg(`Imported ${parsed.length} games.`); setParsed([]); setRows([]);
  };

  return (
    <div className="space-y-6">
      <div className="panel-gold-border p-6 space-y-3">
        <h2 className="font-display font-bold text-xl">Google Sheets sync</h2>
        <p className="text-sm text-muted-foreground">
          Pulls directly from your XEBL spreadsheet. Choose which tab to read, then preview and import.
        </p>
        <div className="flex flex-wrap gap-3 items-end">
          <Field label="Sheet tab">
            <select value={tab} onChange={(e) => setTab(e.target.value)} className="bg-input border border-border rounded-md px-3 py-2 text-sm">
              <option>Scoreboard</option>
              <option>2026 Schedule</option>
              <option>2025 Schedule</option>
            </select>
          </Field>
          <button onClick={fetchRows} disabled={busy} className="px-4 py-2 rounded gold-gradient text-[var(--gold-foreground)] font-display font-bold text-sm disabled:opacity-50">
            {busy ? "Fetching…" : "Fetch & parse"}
          </button>
          {parsed.length > 0 && (
            <>
              <button onClick={() => importAll(false)} disabled={busy} className="px-4 py-2 rounded border border-gold text-gold text-sm">Append</button>
              <button onClick={() => { if (confirm("Wipe all current games and replace?")) importAll(true); }} disabled={busy} className="px-4 py-2 rounded border border-[oklch(0.78_0.18_25)] text-[oklch(0.78_0.18_25)] text-sm">Replace all</button>
            </>
          )}
        </div>
        {msg && <div className="text-xs text-gold">{msg}</div>}
      </div>

      {parsed.length > 0 && (
        <div className="panel p-4">
          <h3 className="font-display font-bold mb-3">Preview ({parsed.length})</h3>
          <div className="space-y-1 max-h-[60vh] overflow-y-auto">
            {parsed.map((g, i) => (
              <div key={i} className="flex items-center gap-3 text-xs py-1 border-b border-border/40">
                <TeamFlag city={g.away_team} size={14} />
                <span className="font-mono font-bold text-gold w-12">{g.away_short}</span>
                <span className="font-mono w-8 text-right">{g.away_score}</span>
                <span className="text-muted-foreground">@</span>
                <span className="font-mono w-8 text-right">{g.home_score}</span>
                <span className="font-mono font-bold text-gold w-12">{g.home_short}</span>
                <TeamFlag city={g.home_team} size={14} />
                <span className="text-muted-foreground ml-auto">{g.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {rows.length > 0 && parsed.length === 0 && (
        <div className="panel p-4 text-xs text-muted-foreground">
          Fetched {rows.length} rows but couldn't auto-parse them. The sheet layout differs from the expected Scoreboard format.
        </div>
      )}
    </div>
  );
}

/* ---------------- Team Records ---------------- */
type TeamRec = { team_id: number; wins: number; losses: number; points_for: number; points_against: number; clinch: string | null };

function RecordsAdmin() {
  const [recs, setRecs] = useState<Record<number, TeamRec>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const { data } = await supabase.from("team_records").select("*");
    const map: Record<number, TeamRec> = {};
    ((data as TeamRec[] | null) ?? []).forEach((r) => { map[r.team_id] = r; });
    setRecs(map);
  };
  useEffect(() => { load(); }, []);

  const save = async (team_id: number, patch: Partial<TeamRec>) => {
    setBusy(team_id); setMsg(null);
    const current = recs[team_id] ?? { team_id, wins: 0, losses: 0, points_for: 0, points_against: 0, clinch: null };
    const next = { ...current, ...patch };
    const { error } = await supabase.from("team_records").upsert(next as never);
    setBusy(null);
    if (error) { setMsg(error.message); return; }
    setRecs((r) => ({ ...r, [team_id]: next as TeamRec }));
    setMsg(`Saved.`);
  };

  const sorted = useMemo(() => [...TEAMS].sort((a, b) => a.city.localeCompare(b.city)), []);

  return (
    <div className="space-y-3">
      <div className="panel-gold-border p-4">
        <h2 className="font-display font-bold text-lg mb-1">Team Records & Clinch Status</h2>
        <p className="text-xs text-muted-foreground">
          Override records and set clinch tags: <span className="text-gold font-bold">x</span> playoff berth · <span className="text-gold font-bold">y</span> division · <span className="text-[oklch(0.7_0.15_200)] font-bold">p</span> play-in · <span className="text-[oklch(0.65_0.18_25)] font-bold">e</span> eliminated.
        </p>
        {msg && <div className="text-xs text-gold mt-2">{msg}</div>}
      </div>
      <div className="panel-gold-border divide-y divide-border/40 max-h-[75vh] overflow-y-auto">
        {sorted.map((t) => {
          const r = recs[t.id] ?? { team_id: t.id, wins: 0, losses: 0, points_for: 0, points_against: 0, clinch: null };
          return (
            <div key={t.id} className="grid grid-cols-12 gap-2 items-center px-3 py-2 text-sm">
              <span className="col-span-3 flex items-center gap-2 min-w-0">
                <TeamFlag city={t.city} size={20} />
                <span className="truncate font-display font-semibold">{t.city} {t.name}</span>
              </span>
              <Mini label="W"><input type="number" defaultValue={r.wins} onBlur={(e) => save(t.id, { wins: Number(e.target.value) })} className="bg-input border border-border rounded w-full px-2 py-1 text-sm font-mono text-right" /></Mini>
              <Mini label="L"><input type="number" defaultValue={r.losses} onBlur={(e) => save(t.id, { losses: Number(e.target.value) })} className="bg-input border border-border rounded w-full px-2 py-1 text-sm font-mono text-right" /></Mini>
              <Mini label="PF"><input type="number" defaultValue={r.points_for} onBlur={(e) => save(t.id, { points_for: Number(e.target.value) })} className="bg-input border border-border rounded w-full px-2 py-1 text-sm font-mono text-right" /></Mini>
              <Mini label="PA"><input type="number" defaultValue={r.points_against} onBlur={(e) => save(t.id, { points_against: Number(e.target.value) })} className="bg-input border border-border rounded w-full px-2 py-1 text-sm font-mono text-right" /></Mini>
              <Mini label="Clinch">
                <select defaultValue={r.clinch ?? ""} onChange={(e) => save(t.id, { clinch: e.target.value || null })} className="bg-input border border-border rounded w-full px-2 py-1 text-sm">
                  <option value="">—</option>
                  <option value="x">x · playoff</option>
                  <option value="y">y · division</option>
                  <option value="p">p · play-in</option>
                  <option value="e">e · eliminated</option>
                </select>
              </Mini>
              <span className="col-span-1 text-right text-[10px] text-muted-foreground">{busy === t.id ? "…" : ""}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Mini({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="col-span-2 sm:col-span-1 lg:col-span-2 block">
      <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-bold">{label}</span>
      {children}
    </label>
  );
}

// ============== Player Photos ==============
function PlayersAdmin() {
  const [photos, setPhotos] = useState<Record<number, string>>({});
  const [filter, setFilter] = useState("");
  const [teamFilter, setTeamFilter] = useState<number | "all">("all");
  const [busy, setBusy] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase.from("player_photos").select("player_id, photo_url").then(({ data }) => {
      const m: Record<number, string> = {};
      ((data as { player_id: number; photo_url: string }[] | null) ?? []).forEach((p) => { m[p.player_id] = p.photo_url; });
      setPhotos(m);
    });
  }, []);

  const filtered = useMemo(() => {
    const q = filter.toLowerCase().trim();
    return PLAYERS
      .filter((p) => teamFilter === "all" || p.tid === teamFilter)
      .filter((p) => !q || `${p.fn} ${p.ln}`.toLowerCase().includes(q))
      .slice(0, 200);
  }, [filter, teamFilter]);

  const upload = async (playerId: number, file: File) => {
    setBusy(playerId);
    setMsg("");
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${playerId}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("player-photos").upload(path, file, { upsert: true, contentType: file.type });
    if (upErr) { setMsg("Upload failed: " + upErr.message); setBusy(null); return; }
    const { data: pub } = supabase.storage.from("player-photos").getPublicUrl(path);
    const url = pub.publicUrl;
    const { error: dbErr } = await supabase.from("player_photos").upsert({ player_id: playerId, photo_url: url } as never);
    if (dbErr) { setMsg("Save failed: " + dbErr.message); setBusy(null); return; }
    setPhotos((prev) => ({ ...prev, [playerId]: url }));
    setMsg("Photo saved.");
    setBusy(null);
  };

  const remove = async (playerId: number) => {
    setBusy(playerId);
    await supabase.from("player_photos").delete().eq("player_id", playerId);
    setPhotos((prev) => { const n = { ...prev }; delete n[playerId]; return n; });
    setBusy(null);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display font-bold text-lg mb-1">Player Photos</h2>
        <p className="text-xs text-muted-foreground">Upload a headshot for any player. Photos appear on the player profile and in box scores.</p>
        {msg && <div className="text-xs text-gold mt-2">{msg}</div>}
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search player…"
          className="bg-input border border-border rounded px-3 py-1.5 text-sm flex-1 min-w-[200px]"
        />
        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
          className="bg-input border border-border rounded px-2 py-1.5 text-sm"
        >
          <option value="all">All teams</option>
          {TEAMS.slice().sort((a, b) => a.city.localeCompare(b.city)).map((t) => (
            <option key={t.id} value={t.id}>{t.city} {t.name}</option>
          ))}
        </select>
      </div>
      <div className="panel-gold-border divide-y divide-border/40 max-h-[70vh] overflow-y-auto">
        {filtered.map((p) => {
          const team = teamById(p.tid);
          const photo = photos[p.id];
          return (
            <div key={p.id} className="flex items-center gap-3 px-3 py-2">
              {photo ? (
                <img src={photo} alt="" className="size-12 rounded-full object-cover border border-gold/40" />
              ) : (
                <div className="size-12 rounded-full gold-gradient flex items-center justify-center font-display font-extrabold text-[var(--gold-foreground)] text-sm">
                  {p.fn[0]}{p.ln[0]}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="font-display font-semibold text-sm truncate">{p.fn} {p.ln}</div>
                <div className="text-[10px] text-muted-foreground">{team ? `${team.city} ${team.name}` : "Free agent"} · #{p.num} · {p.pos}</div>
              </div>
              <label className="text-[10px] uppercase tracking-wider text-gold border border-gold rounded px-2 py-1 hover:bg-gold hover:text-[var(--gold-foreground)] transition-colors cursor-pointer font-bold">
                {photo ? "Replace" : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(p.id, f); }}
                />
              </label>
              {photo && (
                <button onClick={() => remove(p.id)} className="text-[10px] text-muted-foreground hover:text-[oklch(0.65_0.18_25)]">Remove</button>
              )}
              {busy === p.id && <span className="text-[10px] text-gold">…</span>}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">No players match.</div>
        )}
      </div>
      <div className="text-[11px] text-muted-foreground">Showing first 200 results — narrow with search/team filter.</div>
    </div>
  );
}

/* ---------------- Schedule Editor ---------------- */
type GameOv = {
  g_id: number;
  home_score: number | null;
  away_score: number | null;
  deleted: boolean | null;
  home_team_id: number | null;
  away_team_id: number | null;
  notes: string | null;
};
type AddedGame = {
  id: string;
  day_index: number;
  home_team_id: number;
  away_team_id: number;
  home_score: number | null;
  away_score: number | null;
  notes: string | null;
};

function ScheduleAdmin() {
  const today = dayOfDate(new Date());
  const [day, setDay] = useState(today);
  const [overrides, setOverrides] = useState<Record<number, GameOv>>({});
  const [added, setAdded] = useState<AddedGame[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [ovRes, addRes] = await Promise.all([
      supabase.from("game_overrides").select("*"),
      supabase.from("schedule_added_games").select("*").eq("day_index", day).order("created_at"),
    ]);
    const map: Record<number, GameOv> = {};
    ((ovRes.data as GameOv[] | null) ?? []).forEach((o) => { map[o.g_id] = o; });
    setOverrides(map);
    setAdded((addRes.data as AddedGame[] | null) ?? []);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [day]);

  const total = scheduleMaxDay(today) + 1;
  const dayGames = useMemo(() => gamesOnDay(day), [day]);
  const sortedTeams = useMemo(() => [...TEAMS].sort((a, b) => a.city.localeCompare(b.city)), []);

  const saveOv = async (g_id: number, patch: Partial<GameOv>) => {
    setBusy(true); setMsg(null);
    const cur = overrides[g_id] ?? { g_id, home_score: null, away_score: null, deleted: false, home_team_id: null, away_team_id: null, notes: null };
    const next = { ...cur, ...patch };
    const { error } = await supabase.from("game_overrides").upsert(next as never, { onConflict: "g_id" });
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setOverrides((m) => ({ ...m, [g_id]: next as GameOv }));
    setMsg("Saved.");
  };

  const restoreGame = async (g_id: number) => {
    await saveOv(g_id, { deleted: false });
  };

  const addNew = async () => {
    setBusy(true); setMsg(null);
    const home = sortedTeams[0]?.id ?? 0;
    const away = sortedTeams[1]?.id ?? 0;
    const { data, error } = await supabase
      .from("schedule_added_games")
      .insert({ day_index: day, home_team_id: home, away_team_id: away } as never)
      .select()
      .single();
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setAdded((a) => [...a, data as AddedGame]);
    setMsg("Game added.");
  };

  const updateAdded = async (id: string, patch: Partial<AddedGame>) => {
    setBusy(true); setMsg(null);
    const { error } = await supabase.from("schedule_added_games").update(patch as never).eq("id", id);
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setAdded((a) => a.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const deleteAdded = async (id: string) => {
    if (!confirm("Delete this added game?")) return;
    await supabase.from("schedule_added_games").delete().eq("id", id);
    setAdded((a) => a.filter((g) => g.id !== id));
  };

  const date = dateOfDay(day);

  return (
    <div className="space-y-4">
      <div className="panel-gold-border p-4">
        <h2 className="font-display font-bold text-lg mb-1">Schedule Editor</h2>
        <p className="text-xs text-muted-foreground">
          Edit scores or matchups, mark a game as deleted, or add new games to any day. Day {day + 1} of {total}.
        </p>
        {msg && <div className="text-xs text-gold mt-2">{msg}</div>}
      </div>

      <div className="flex flex-wrap items-center gap-2 panel p-3">
        <button onClick={() => setDay(0)} className="px-2 py-1 text-xs border border-border rounded hover:border-gold">First</button>
        <button onClick={() => setDay((d) => Math.max(0, d - 1))} className="px-2 py-1 text-xs border border-border rounded hover:border-gold">‹ Prev</button>
        <select
          value={day}
          onChange={(e) => setDay(Number(e.target.value))}
          className="bg-input border border-border rounded px-2 py-1 text-sm flex-1 min-w-[200px]"
        >
          {Array.from({ length: total }, (_, i) => (
            <option key={i} value={i}>Day {i + 1} — {fmtDayLong(dateOfDay(i))}</option>
          ))}
        </select>
        <button onClick={() => setDay((d) => Math.min(total - 1, d + 1))} className="px-2 py-1 text-xs border border-border rounded hover:border-gold">Next ›</button>
        <button onClick={() => setDay(total - 1)} className="px-2 py-1 text-xs border border-border rounded hover:border-gold">Last</button>
      </div>

      <div className="text-sm font-display font-bold text-gold">{fmtDayLong(date)}</div>

      <div className="panel-gold-border divide-y divide-border/40">
        <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          <span className="col-span-1">#</span>
          <span className="col-span-3">Away</span>
          <span className="col-span-1 text-right">Score</span>
          <span className="col-span-3">Home</span>
          <span className="col-span-1 text-right">Score</span>
          <span className="col-span-3 text-right">Actions</span>
        </div>

        {dayGames.map((g) => {
          const ov = overrides[g.gId];
          const deleted = ov?.deleted === true;
          const homeId = ov?.home_team_id ?? g.home;
          const awayId = ov?.away_team_id ?? g.away;
          const homeScore = ov?.home_score ?? g.homeScore;
          const awayScore = ov?.away_score ?? g.awayScore;
          return (
            <div key={g.gId} className={"grid grid-cols-12 gap-2 px-3 py-2 items-center text-sm " + (deleted ? "opacity-40 line-through" : "")}>
              <span className="col-span-1 font-mono text-xs text-muted-foreground">#{g.gId}</span>
              <select value={awayId} onChange={(e) => saveOv(g.gId, { away_team_id: Number(e.target.value) })} className="col-span-3 bg-input border border-border rounded px-2 py-1 text-xs">
                {sortedTeams.map((t) => <option key={t.id} value={t.id}>{t.city} {t.name}</option>)}
              </select>
              <input type="number" defaultValue={awayScore} onBlur={(e) => saveOv(g.gId, { away_score: Number(e.target.value) })} className="col-span-1 bg-input border border-border rounded px-2 py-1 text-xs font-mono text-right" />
              <select value={homeId} onChange={(e) => saveOv(g.gId, { home_team_id: Number(e.target.value) })} className="col-span-3 bg-input border border-border rounded px-2 py-1 text-xs">
                {sortedTeams.map((t) => <option key={t.id} value={t.id}>{t.city} {t.name}</option>)}
              </select>
              <input type="number" defaultValue={homeScore} onBlur={(e) => saveOv(g.gId, { home_score: Number(e.target.value) })} className="col-span-1 bg-input border border-border rounded px-2 py-1 text-xs font-mono text-right" />
              <div className="col-span-3 flex justify-end gap-2">
                {deleted ? (
                  <button onClick={() => restoreGame(g.gId)} className="text-[10px] text-gold hover:underline uppercase tracking-wider">Restore</button>
                ) : (
                  <button onClick={() => saveOv(g.gId, { deleted: true })} className="text-[10px] text-[oklch(0.78_0.18_25)] hover:underline uppercase tracking-wider">Delete</button>
                )}
              </div>
            </div>
          );
        })}

        {added.map((g) => (
          <div key={g.id} className="grid grid-cols-12 gap-2 px-3 py-2 items-center text-sm bg-[oklch(0.5_0.15_85)/0.05]">
            <span className="col-span-1 font-mono text-[10px] text-gold">NEW</span>
            <select value={g.away_team_id} onChange={(e) => updateAdded(g.id, { away_team_id: Number(e.target.value) })} className="col-span-3 bg-input border border-border rounded px-2 py-1 text-xs">
              {sortedTeams.map((t) => <option key={t.id} value={t.id}>{t.city} {t.name}</option>)}
            </select>
            <input type="number" defaultValue={g.away_score ?? 0} onBlur={(e) => updateAdded(g.id, { away_score: Number(e.target.value) })} className="col-span-1 bg-input border border-border rounded px-2 py-1 text-xs font-mono text-right" />
            <select value={g.home_team_id} onChange={(e) => updateAdded(g.id, { home_team_id: Number(e.target.value) })} className="col-span-3 bg-input border border-border rounded px-2 py-1 text-xs">
              {sortedTeams.map((t) => <option key={t.id} value={t.id}>{t.city} {t.name}</option>)}
            </select>
            <input type="number" defaultValue={g.home_score ?? 0} onBlur={(e) => updateAdded(g.id, { home_score: Number(e.target.value) })} className="col-span-1 bg-input border border-border rounded px-2 py-1 text-xs font-mono text-right" />
            <div className="col-span-3 flex justify-end gap-2">
              <button onClick={() => deleteAdded(g.id)} className="text-[10px] text-[oklch(0.78_0.18_25)] hover:underline uppercase tracking-wider">Delete</button>
            </div>
          </div>
        ))}

        {dayGames.length === 0 && added.length === 0 && (
          <div className="px-3 py-8 text-center text-xs text-muted-foreground">No games on this day.</div>
        )}
      </div>

      <button
        onClick={addNew}
        disabled={busy}
        className="px-4 py-2 rounded gold-gradient text-[var(--gold-foreground)] font-display font-bold text-sm disabled:opacity-50"
      >
        + Add game to this day
      </button>

      <div className="text-[11px] text-muted-foreground">
        Static schedule has {GAMES.length} games at {GAMES_PER_DAY}/day. Edits are stored in the database and override the static data on the public scores pages.
      </div>
    </div>
  );
}

/* ---------------- Bracket ---------------- */
import type { BracketDoc, BracketRound, BracketMatch, BracketGame } from "@/routes/bracket";

function newId() {
  return Math.random().toString(36).slice(2, 10);
}
function blankMatch(): BracketMatch {
  return {
    id: newId(),
    best_of: 7,
    top: { team_id: null, seed: null, score: 0 },
    bottom: { team_id: null, seed: null, score: 0 },
  };
}
function blankRound(name: string, matchCount: number): BracketRound {
  return { id: newId(), name, matches: Array.from({ length: matchCount }, blankMatch) };
}

function BracketAdmin() {
  const [doc, setDoc] = useState<BracketDoc>({ rounds: [] });
  const [rowId, setRowId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const sortedTeams = useMemo(() => [...TEAMS].sort((a, b) => a.city.localeCompare(b.city)), []);

  useEffect(() => {
    supabase.from("playoff_bracket").select("id, data").order("updated_at", { ascending: false }).limit(1).maybeSingle().then(({ data }) => {
      if (data) {
        setRowId(data.id as string);
        setDoc((data.data as BracketDoc) ?? { rounds: [] });
      }
    });
  }, []);

  const save = async (next: BracketDoc) => {
    setDoc(next);
    setBusy(true); setMsg(null);
    if (rowId) {
      const { error } = await supabase.from("playoff_bracket").update({ data: next as never }).eq("id", rowId);
      if (error) setMsg(error.message); else setMsg("Saved.");
    } else {
      const { data, error } = await supabase.from("playoff_bracket").insert({ data: next as never }).select().single();
      if (error) setMsg(error.message);
      else { setRowId(data.id as string); setMsg("Saved."); }
    }
    setBusy(false);
  };

  const updateRound = (rIdx: number, patch: Partial<BracketRound>) => {
    const next: BracketDoc = { rounds: doc.rounds.map((r, i) => (i === rIdx ? { ...r, ...patch } : r)) };
    save(next);
  };
  const updateMatch = (rIdx: number, mIdx: number, patch: Partial<BracketMatch>) => {
    const next: BracketDoc = {
      rounds: doc.rounds.map((r, i) =>
        i === rIdx ? { ...r, matches: r.matches.map((m, j) => (j === mIdx ? { ...m, ...patch } : m)) } : r,
      ),
    };
    save(next);
  };
  const updateSlot = (rIdx: number, mIdx: number, side: "top" | "bottom", patch: Partial<BracketMatch["top"]>) => {
    const next: BracketDoc = {
      rounds: doc.rounds.map((r, i) =>
        i === rIdx
          ? {
              ...r,
              matches: r.matches.map((m, j) =>
                j === mIdx ? { ...m, [side]: { ...m[side], ...patch } } : m,
              ),
            }
          : r,
      ),
    };
    save(next);
  };
  const addRound = () => {
    save({ rounds: [...doc.rounds, blankRound(`Round ${doc.rounds.length + 1}`, 1)] });
  };
  const deleteRound = (rIdx: number) => {
    if (!confirm("Delete this round and all of its matchups?")) return;
    save({ rounds: doc.rounds.filter((_, i) => i !== rIdx) });
  };
  const addMatch = (rIdx: number) => {
    updateRound(rIdx, { matches: [...doc.rounds[rIdx].matches, blankMatch()] });
  };
  const deleteMatch = (rIdx: number, mIdx: number) => {
    updateRound(rIdx, { matches: doc.rounds[rIdx].matches.filter((_, j) => j !== mIdx) });
  };
  const setMatchCount = (rIdx: number, count: number) => {
    const cur = doc.rounds[rIdx].matches;
    let next: BracketMatch[];
    if (count > cur.length) {
      next = [...cur, ...Array.from({ length: count - cur.length }, blankMatch)];
    } else {
      next = cur.slice(0, count);
    }
    updateRound(rIdx, { matches: next });
  };

  return (
    <div className="space-y-6">
      <div className="panel-gold-border p-4 flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-lg mb-1">Playoff Bracket Editor</h2>
          <p className="text-xs text-muted-foreground">
            Add rounds, set the number of matchups, pick teams, assign seeds, and update series leads or single-game scores.
            Set <span className="text-gold font-bold">Best of</span> to 1 for a single-game round; the higher score wins automatically.
          </p>
          {msg && <div className="text-xs text-gold mt-2">{busy ? "Saving…" : msg}</div>}
        </div>
        <button
          onClick={addRound}
          disabled={busy}
          className="px-3 py-2 rounded gold-gradient text-[var(--gold-foreground)] font-display font-bold text-xs uppercase tracking-wider disabled:opacity-50"
        >
          + Add round
        </button>
      </div>

      {doc.rounds.length === 0 && (
        <div className="panel p-6 text-center text-sm text-muted-foreground">
          No rounds yet. Click <span className="text-gold font-bold">+ Add round</span> to begin building the bracket.
        </div>
      )}

      <div className="space-y-4">
        {doc.rounds.map((round, rIdx) => (
          <div key={round.id} className="panel-gold-border p-4 space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              <input
                value={round.name}
                onChange={(e) => updateRound(rIdx, { name: e.target.value })}
                className="bg-input border border-border rounded px-2 py-1 text-sm font-display font-bold flex-1 min-w-[200px]"
              />
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                Matches
                <input
                  type="number"
                  min={1}
                  max={32}
                  value={round.matches.length}
                  onChange={(e) => setMatchCount(rIdx, Math.max(1, Math.min(32, Number(e.target.value))))}
                  className="bg-input border border-border rounded px-2 py-1 text-sm font-mono w-16 text-right"
                />
              </label>
              <button onClick={() => addMatch(rIdx)} className="text-[10px] uppercase tracking-wider text-gold border border-gold rounded px-2 py-1 hover:bg-gold hover:text-[var(--gold-foreground)]">
                + Match
              </button>
              <button onClick={() => deleteRound(rIdx)} className="text-[10px] uppercase tracking-wider text-[oklch(0.78_0.18_25)] hover:underline">
                Delete round
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {round.matches.map((m, mIdx) => (
                <div key={m.id} className="panel p-3 space-y-2">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                    <span>Match {mIdx + 1}</span>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 normal-case">
                        Best of
                        <input
                          type="number"
                          min={1}
                          max={9}
                          value={m.best_of}
                          onChange={(e) => updateMatch(rIdx, mIdx, { best_of: Math.max(1, Math.min(9, Number(e.target.value))) })}
                          className="bg-input border border-border rounded px-1.5 py-0.5 text-xs font-mono w-12 text-right"
                        />
                      </label>
                      <button onClick={() => deleteMatch(rIdx, mIdx)} className="text-[oklch(0.78_0.18_25)] hover:underline normal-case">
                        Delete
                      </button>
                    </div>
                  </div>
                  <SlotEditor
                    label="Top"
                    slot={m.top}
                    teams={sortedTeams}
                    onChange={(patch) => updateSlot(rIdx, mIdx, "top", patch)}
                  />
                  <SlotEditor
                    label="Bottom"
                    slot={m.bottom}
                    teams={sortedTeams}
                    onChange={(patch) => updateSlot(rIdx, mIdx, "bottom", patch)}
                  />
                  <input
                    value={m.note ?? ""}
                    onChange={(e) => updateMatch(rIdx, mIdx, { note: e.target.value || undefined })}
                    placeholder="Note (e.g. 'Game 4 tonight')"
                    className="w-full bg-input border border-border rounded px-2 py-1 text-xs"
                  />
                  <GamesEditor
                    games={m.games ?? []}
                    topLabel={m.top.team_id != null ? (teamById(m.top.team_id)?.shortName ?? "Top") : "Top"}
                    botLabel={m.bottom.team_id != null ? (teamById(m.bottom.team_id)?.shortName ?? "Bot") : "Bot"}
                    onChange={(games) => updateMatch(rIdx, mIdx, { games })}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SlotEditor({
  label, slot, teams, onChange,
}: {
  label: string;
  slot: { team_id: number | null; seed: number | null; score: number };
  teams: typeof TEAMS;
  onChange: (patch: Partial<{ team_id: number | null; seed: number | null; score: number }>) => void;
}) {
  return (
    <div className="grid grid-cols-[40px_1fr_60px_60px] gap-1.5 items-center">
      <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-bold">{label}</span>
      <select
        value={slot.team_id ?? ""}
        onChange={(e) => onChange({ team_id: e.target.value === "" ? null : Number(e.target.value) })}
        className="bg-input border border-border rounded px-2 py-1 text-xs"
      >
        <option value="">— TBD —</option>
        {teams.map((t) => <option key={t.id} value={t.id}>{t.city} {t.name}</option>)}
      </select>
      <input
        type="number"
        min={1}
        max={32}
        placeholder="Seed"
        value={slot.seed ?? ""}
        onChange={(e) => onChange({ seed: e.target.value === "" ? null : Number(e.target.value) })}
        className="bg-input border border-border rounded px-2 py-1 text-xs font-mono text-right"
      />
      <input
        type="number"
        min={0}
        value={slot.score}
        onChange={(e) => onChange({ score: Math.max(0, Number(e.target.value)) })}
        className="bg-input border border-border rounded px-2 py-1 text-xs font-mono text-right"
      />
    </div>
  );
}

function GamesEditor({
  games, topLabel, botLabel, onChange,
}: {
  games: BracketGame[];
  topLabel: string;
  botLabel: string;
  onChange: (next: BracketGame[]) => void;
}) {
  const update = (idx: number, patch: Partial<BracketGame>) => {
    onChange(games.map((g, i) => (i === idx ? { ...g, ...patch } : g)));
  };
  const add = () => onChange([...games, { home_score: 0, away_score: 0 }]);
  const remove = (idx: number) => onChange(games.filter((_, i) => i !== idx));
  const linkGame = async (idx: number, raw: string) => {
    const num = parseInt(raw.replace(/[^0-9]/g, ""), 10);
    if (!num || isNaN(num)) {
      update(idx, { g_id: null });
      return;
    }
    const g = GAMES.find((x) => x.gId === num);
    if (g) {
      update(idx, { g_id: num, home_score: g.homeScore, away_score: g.awayScore });
      return;
    }
    // Fall back to added games (sequential IDs from schedule_added_games)
    const { data } = await supabase.from("schedule_added_games").select("home_score, away_score").eq("g_id", num).maybeSingle();
    if (data) {
      update(idx, { g_id: num, home_score: data.home_score ?? 0, away_score: data.away_score ?? 0 });
      return;
    }
    update(idx, { g_id: num });
  };

  return (
    <div className="border-t border-border/50 pt-2 space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-bold">
          Games in series
        </span>
        <button
          type="button"
          onClick={add}
          className="text-[9px] uppercase tracking-wider text-gold border border-gold rounded px-1.5 py-0.5 hover:bg-gold hover:text-[var(--gold-foreground)]"
        >
          + Game
        </button>
      </div>
      {games.length === 0 && (
        <div className="text-[10px] text-muted-foreground italic">No game results recorded yet.</div>
      )}
      {games.map((g, i) => (
        <div key={i} className="space-y-1 border-l-2 border-gold/30 pl-2">
          <div className="grid grid-cols-[40px_50px_20px_50px_1fr_auto] items-center gap-1.5 text-xs">
            <span className="text-[9px] uppercase tracking-wider text-gold font-bold">G{i + 1}</span>
            <input
              type="number"
              min={0}
              value={g.home_score}
              onChange={(e) => update(i, { home_score: Math.max(0, Number(e.target.value)) })}
              className="bg-input border border-border rounded px-1.5 py-0.5 text-xs font-mono text-right"
              title={topLabel}
            />
            <span className="text-muted-foreground text-center">–</span>
            <input
              type="number"
              min={0}
              value={g.away_score}
              onChange={(e) => update(i, { away_score: Math.max(0, Number(e.target.value)) })}
              className="bg-input border border-border rounded px-1.5 py-0.5 text-xs font-mono text-right"
              title={botLabel}
            />
            <input
              value={g.note ?? ""}
              onChange={(e) => update(i, { note: e.target.value || undefined })}
              placeholder="Note"
              className="bg-input border border-border rounded px-1.5 py-0.5 text-[10px]"
            />
            <button
              type="button"
              onClick={() => remove(i)}
              className="text-[oklch(0.78_0.18_25)] hover:underline text-[10px]"
            >
              ✕
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] pl-[42px]">
            <span className="text-muted-foreground">Game #</span>
            <input
              defaultValue={g.g_id ?? ""}
              onBlur={(e) => linkGame(i, e.target.value)}
              placeholder="paste #"
              className="bg-input border border-border rounded px-1.5 py-0.5 text-[10px] font-mono w-20"
            />
            {g.g_id && <span className="text-gold">→ auto-fills score from game #{g.g_id}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Ticker Admin ---------------- */
type TickerItem =
  | { kind: "schedule"; g_id: number }
  | { kind: "added"; added_id: string }
  | { kind: "live"; live_id: string };

function TickerAdmin() {
  const [items, setItems] = useState<TickerItem[]>([]);
  const [rowId, setRowId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [paste, setPaste] = useState("");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [added, setAdded] = useState<{ id: string; g_id: number; day_index: number; home_team_id: number; away_team_id: number }[]>([]);
  const [liveScores, setLiveScores] = useState<{ id: string; home_team: string; away_team: string; home_short: string; away_short: string; status: string }[]>([]);
  const [overrides, setOverrides] = useState<Record<number, { home_team_id: number | null; away_team_id: number | null }>>({});

  const load = async () => {
    const [cfg, addRes, liveRes, ovRes] = await Promise.all([
      supabase.from("ticker_config" as never).select("id, data").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("schedule_added_games").select("id, g_id, day_index, home_team_id, away_team_id").order("day_index"),
      supabase.from("live_scores").select("id, home_team, away_team, home_short, away_short, status"),
      supabase.from("game_overrides").select("g_id, home_team_id, away_team_id"),
    ]);
    const cfgData = cfg.data as { id: string; data: { items?: TickerItem[] } } | null;
    if (cfgData) {
      setRowId(cfgData.id);
      setItems(Array.isArray(cfgData.data?.items) ? cfgData.data.items : []);
    }
    setAdded((addRes.data as never) ?? []);
    setLiveScores((liveRes.data as never) ?? []);
    const m: Record<number, { home_team_id: number | null; away_team_id: number | null }> = {};
    ((ovRes.data as { g_id: number; home_team_id: number | null; away_team_id: number | null }[] | null) ?? []).forEach((o) => { m[o.g_id] = o; });
    setOverrides(m);
  };
  useEffect(() => { load(); }, []);

  const persist = async (next: TickerItem[]) => {
    setItems(next);
    setBusy(true); setMsg(null);
    if (rowId) {
      const { error } = await (supabase.from("ticker_config" as never) as never as { update: (v: unknown) => { eq: (k: string, v: string) => Promise<{ error: { message: string } | null }> } }).update({ data: { items: next } }).eq("id", rowId);
      if (error) setMsg(error.message); else setMsg("Saved.");
    } else {
      const { data, error } = await (supabase.from("ticker_config" as never) as never as { insert: (v: unknown) => { select: () => { single: () => Promise<{ data: { id: string } | null; error: { message: string } | null }> } } }).insert({ data: { items: next } }).select().single();
      if (error) setMsg(error.message);
      else if (data) { setRowId(data.id); setMsg("Saved."); }
    }
    setBusy(false);
  };

  const addByGameNumber = (raw: string) => {
    const num = parseInt(raw.replace(/[^0-9]/g, ""), 10);
    if (!num || isNaN(num)) { setMsg("Enter a valid game number."); return; }
    if (GAMES.find((g) => g.gId === num)) {
      if (items.some((it) => it.kind === "schedule" && it.g_id === num)) { setMsg(`Game #${num} is already on the ticker.`); return; }
      persist([...items, { kind: "schedule", g_id: num }]);
      setPaste("");
      return;
    }
    const a = added.find((x) => x.g_id === num);
    if (a) {
      if (items.some((it) => it.kind === "added" && it.added_id === a.id)) { setMsg(`Game #${num} is already on the ticker.`); return; }
      persist([...items, { kind: "added", added_id: a.id }]);
      setPaste("");
      return;
    }
    setMsg(`Game #${num} not found.`);
  };

  const addAdded = (id: string) => {
    if (items.some((it) => it.kind === "added" && it.added_id === id)) return;
    persist([...items, { kind: "added", added_id: id }]);
  };
  const addLive = (id: string) => {
    if (items.some((it) => it.kind === "live" && it.live_id === id)) return;
    persist([...items, { kind: "live", live_id: id }]);
  };

  const remove = (idx: number) => persist(items.filter((_, i) => i !== idx));
  const move = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[idx], next[j]] = [next[j], next[idx]];
    persist(next);
  };
  const dropReorder = (toIdx: number) => {
    if (dragIdx == null || dragIdx === toIdx) return;
    const next = [...items];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(toIdx, 0, moved);
    setDragIdx(null);
    persist(next);
  };
  const resetToAuto = () => {
    if (!confirm("Reset ticker to automatic mode? It will show today + the next 7 days from the schedule.")) return;
    persist([]);
  };

  const labelFor = (it: TickerItem): string => {
    if (it.kind === "schedule") {
      const g = GAMES.find((x) => x.gId === it.g_id);
      if (!g) return `#${it.g_id} (missing)`;
      const ov = overrides[it.g_id];
      const home = teamById(ov?.home_team_id ?? g.home);
      const away = teamById(ov?.away_team_id ?? g.away);
      return `#${it.g_id} · ${away?.shortName ?? "?"} @ ${home?.shortName ?? "?"}`;
    }
    if (it.kind === "added") {
      const a = added.find((x) => x.id === it.added_id);
      if (!a) return "Added (missing)";
      const home = teamById(a.home_team_id);
      const away = teamById(a.away_team_id);
      return `#${a.g_id} · ${away?.shortName ?? "?"} @ ${home?.shortName ?? "?"}`;
    }
    const l = liveScores.find((x) => x.id === it.live_id);
    if (!l) return "Live (missing)";
    return `Live · ${l.away_short} @ ${l.home_short}`;
  };

  return (
    <div className="space-y-4">
      <div className="panel-gold-border p-4">
        <h2 className="font-display font-bold text-lg mb-1">Top Ticker</h2>
        <p className="text-xs text-muted-foreground">
          Curate the games that appear in the top ticker. Paste any game # (regular or custom) to add it, drag rows to reorder,
          or remove individual entries. Click <span className="text-gold font-bold">Reset to automatic</span> to clear the curated list
          and return to the default behavior (today + the next 7 days from the schedule).
        </p>
        {msg && <div className="text-xs text-gold mt-2">{busy ? "Saving…" : msg}</div>}
      </div>

      <div className="panel-gold-border p-4 space-y-3">
        <div className="flex flex-wrap gap-2 items-end">
          <label className="flex flex-col gap-1 text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
            Add by game #
            <div className="flex items-center gap-2">
              <input
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addByGameNumber(paste); } }}
                placeholder="e.g. 142"
                className="bg-input border border-border rounded px-2 py-1.5 text-sm font-mono w-32"
              />
              <button
                onClick={() => addByGameNumber(paste)}
                className="px-3 py-1.5 rounded gold-gradient text-[var(--gold-foreground)] text-xs font-bold uppercase tracking-wider"
              >
                + Add
              </button>
            </div>
          </label>
          <button
            onClick={resetToAuto}
            className="ml-auto px-3 py-1.5 rounded border border-[oklch(0.78_0.18_25)] text-[oklch(0.78_0.18_25)] text-[10px] uppercase tracking-wider font-bold"
          >
            Reset to automatic
          </button>
        </div>

        {(added.length > 0 || liveScores.length > 0) && (
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            {added.length > 0 && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold mb-1">Custom added games</div>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {added.map((a) => {
                    const home = teamById(a.home_team_id);
                    const away = teamById(a.away_team_id);
                    return (
                      <button key={a.id} onClick={() => addAdded(a.id)} className="w-full text-left panel px-2 py-1 hover:border-gold flex justify-between items-center">
                        <span>{away?.shortName ?? "?"} @ {home?.shortName ?? "?"}</span>
                        <span className="text-[9px] text-gold">+ Add</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {liveScores.length > 0 && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold mb-1">Live entries</div>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {liveScores.map((l) => (
                    <button key={l.id} onClick={() => addLive(l.id)} className="w-full text-left panel px-2 py-1 hover:border-gold flex justify-between items-center">
                      <span>{l.away_short} @ {l.home_short} <span className="text-[9px] text-muted-foreground">({l.status})</span></span>
                      <span className="text-[9px] text-gold">+ Add</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="panel-gold-border divide-y divide-border/40">
        <div className="px-3 py-2 text-[10px] uppercase tracking-wider text-muted-foreground font-bold flex items-center justify-between">
          <span>Ticker order ({items.length})</span>
          {items.length === 0 && <span className="text-gold normal-case tracking-normal">Currently in automatic mode</span>}
        </div>
        {items.map((it, idx) => (
          <div
            key={idx}
            draggable
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("bg-accent/40"); }}
            onDragLeave={(e) => { e.currentTarget.classList.remove("bg-accent/40"); }}
            onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove("bg-accent/40"); dropReorder(idx); }}
            className="grid grid-cols-[24px_40px_1fr_auto] gap-2 items-center px-3 py-2 text-sm cursor-move"
          >
            <span className="text-muted-foreground/60 select-none" title="Drag to reorder">⋮⋮</span>
            <span className="font-mono text-xs text-muted-foreground">{idx + 1}</span>
            <span className="font-display font-semibold truncate">{labelFor(it)}</span>
            <div className="flex items-center gap-1">
              <button onClick={() => move(idx, -1)} disabled={idx === 0} className="px-1.5 py-0.5 text-xs border border-border rounded hover:border-gold disabled:opacity-30">↑</button>
              <button onClick={() => move(idx, 1)} disabled={idx === items.length - 1} className="px-1.5 py-0.5 text-xs border border-border rounded hover:border-gold disabled:opacity-30">↓</button>
              <button onClick={() => remove(idx)} className="px-1.5 py-0.5 text-[10px] text-[oklch(0.78_0.18_25)] hover:underline uppercase tracking-wider">Remove</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- TV Networks ---------------- */
type TvNetwork = { id: string; name: string };

function TvNetworksDatalist() {
  const [items, setItems] = useState<TvNetwork[]>([]);
  useEffect(() => {
    supabase.from("tv_networks").select("id, name").order("name").then(({ data }) => {
      setItems((data as TvNetwork[] | null) ?? []);
    });
    const ch = supabase
      .channel("tv_nets_dl")
      .on("postgres_changes", { event: "*", schema: "public", table: "tv_networks" }, () => {
        supabase.from("tv_networks").select("id, name").order("name").then(({ data }) => {
          setItems((data as TvNetwork[] | null) ?? []);
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);
  return (
    <datalist id="xebl-tv-networks">
      {items.map((n) => <option key={n.id} value={n.name} />)}
    </datalist>
  );
}

function TvNetworksAdmin() {
  const [items, setItems] = useState<TvNetwork[]>([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => supabase.from("tv_networks").select("id, name").order("name").then(({ data }) => {
    setItems((data as TvNetwork[] | null) ?? []);
  });
  useEffect(() => { load(); }, []);

  const add = async () => {
    const v = name.trim();
    if (!v) return;
    const { error } = await supabase.from("tv_networks").insert({ name: v });
    if (error) { setMsg(error.message); return; }
    setName(""); setMsg(`Added "${v}".`); load();
  };
  const remove = async (id: string) => {
    if (!confirm("Remove this TV network?")) return;
    await supabase.from("tv_networks").delete().eq("id", id);
    load();
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="panel-gold-border p-4">
        <h2 className="font-display font-bold text-lg mb-1">TV Networks</h2>
        <p className="text-xs text-muted-foreground">Manage the dropdown list of TV networks shown in the Live Scores editor.</p>
        {msg && <div className="text-xs text-gold mt-2">{msg}</div>}
        <div className="mt-3 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") add(); }}
            placeholder="ESPN, TNT, ABC, …"
            className="flex-1 bg-input border border-border rounded px-2 py-1.5 text-sm"
          />
          <button onClick={add} className="px-3 py-1.5 rounded gold-gradient text-[var(--gold-foreground)] font-display font-bold text-xs uppercase tracking-wider">
            + Add
          </button>
        </div>
      </div>
      <div className="panel divide-y divide-border/40">
        {items.length === 0 && <div className="p-4 text-xs text-muted-foreground">No networks yet.</div>}
        {items.map((n) => (
          <div key={n.id} className="flex items-center justify-between px-3 py-2 text-sm">
            <span className="font-display font-semibold">{n.name}</span>
            <button onClick={() => remove(n.id)} className="text-[10px] uppercase tracking-wider text-[oklch(0.78_0.18_25)] hover:underline">Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}
