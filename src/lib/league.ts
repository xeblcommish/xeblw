import league from "@/data/league.json";

export type LeagueTeam = {
  id: number;
  city: string;
  name: string;
  shortName: string;
  arena: string;
  logoURL: string;
  division: number;
  conference: number;
  rosterIds: number[];
  seasonRecord?: { W: number; L: number; PF: number; PA: number };
};

export type LeaguePlayer = {
  id: number;
  tid: number;
  fn: string;
  ln: string;
  num: number;
  pos: string;
  age: number;
  ht: number;
  wt: number;
  ctry: string;
  rating: number;
  gp: number;
  gs: number;
  min: number;
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  to: number;
  fgm: number; fga: number; fgPct: number;
  tpm: number; tpa: number; tpPct: number;
  ftm: number; fta: number; ftPct: number;
  fpm: number; fpa: number; fpPct: number;
  vpm: number; vpa: number; vpPct: number;
};

export type LeagueGame = {
  gId: number;
  home: number;
  away: number;
  homeScore: number;
  awayScore: number;
  winner: number;
  potg: number;
  gameType: number;
};

export const TEAMS: LeagueTeam[] = league.teams as LeagueTeam[];
export const PLAYERS: LeaguePlayer[] = league.players as LeaguePlayer[];
export const GAMES: LeagueGame[] = league.games as LeagueGame[];
export const DIVISIONS: string[] = league.divisions;
export const CONFERENCES: string[] = league.conferences;

export const teamById = (id: number) => TEAMS.find((t) => t.id === id);
export const playerById = (id: number) => PLAYERS.find((p) => p.id === id);

export function teamRoster(teamId: number): LeaguePlayer[] {
  return PLAYERS.filter((p) => p.tid === teamId);
}

export function teamGames(teamId: number): LeagueGame[] {
  return GAMES.filter((g) => g.home === teamId || g.away === teamId);
}

export function teamRecord(teamId: number) {
  const games = teamGames(teamId);
  let w = 0, l = 0, pf = 0, pa = 0;
  for (const g of games) {
    const isHome = g.home === teamId;
    const my = isHome ? g.homeScore : g.awayScore;
    const opp = isHome ? g.awayScore : g.homeScore;
    pf += my;
    pa += opp;
    if (g.winner === teamId) w++;
    else if (g.winner !== -1) l++;
  }
  return { w, l, pf, pa, gp: w + l };
}

export function teamSeasonAverages(teamId: number) {
  const roster = teamRoster(teamId);
  const sum = roster.reduce(
    (a, p) => ({
      pts: a.pts + p.pts * p.gp,
      reb: a.reb + p.reb * p.gp,
      ast: a.ast + p.ast * p.gp,
      stl: a.stl + p.stl * p.gp,
      blk: a.blk + p.blk * p.gp,
      to: a.to + p.to * p.gp,
      fgm: a.fgm + p.fgm,
      fga: a.fga + p.fga,
      tpm: a.tpm + p.tpm,
      tpa: a.tpa + p.tpa,
      ftm: a.ftm + p.ftm,
      fta: a.fta + p.fta,
      gp: Math.max(a.gp, p.gp),
    }),
    { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, gp: 0 }
  );
  const div = sum.gp || 1;
  return {
    gp: sum.gp,
    pts: +(sum.pts / div).toFixed(1),
    reb: +(sum.reb / div).toFixed(1),
    ast: +(sum.ast / div).toFixed(1),
    stl: +(sum.stl / div).toFixed(1),
    blk: +(sum.blk / div).toFixed(1),
    to: +(sum.to / div).toFixed(1),
    fgPct: sum.fga ? +((100 * sum.fgm) / sum.fga).toFixed(1) : 0,
    tpPct: sum.tpa ? +((100 * sum.tpm) / sum.tpa).toFixed(1) : 0,
    ftPct: sum.fta ? +((100 * sum.ftm) / sum.fta).toFixed(1) : 0,
  };
}

export function htFmt(inches: number): string {
  if (!inches) return "—";
  const ft = Math.floor(inches / 12);
  const inch = inches % 12;
  return `${ft}'${inch}"`;
}

// ====== Day / schedule grouping ======
// Map sequential games to "league days" (12 games per day) starting from a season opener date.
export const GAMES_PER_DAY = 12;
export const SCHEDULE_EXTRA_DAYS = 365;
const DAY_MS = 1000 * 60 * 60 * 24;
// Season opener - tweak to taste; FRI APR 24 2026 in screenshot, so we anchor near there.
export const SEASON_START = new Date(2026, 0, 10);

export function totalDays(): number {
  return Math.ceil(GAMES.length / GAMES_PER_DAY);
}

export function dayOfGame(gId: number): number {
  return Math.floor((gId - 1) / GAMES_PER_DAY);
}

export function gamesOnDay(day: number): LeagueGame[] {
  const start = day * GAMES_PER_DAY;
  return GAMES.slice(start, start + GAMES_PER_DAY);
}

export function dateOfDay(day: number): Date {
  const startUtc = Date.UTC(SEASON_START.getFullYear(), SEASON_START.getMonth(), SEASON_START.getDate());
  const date = new Date(startUtc + day * DAY_MS);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function dayOfDate(d: Date): number {
  const startUtc = Date.UTC(SEASON_START.getFullYear(), SEASON_START.getMonth(), SEASON_START.getDate());
  const dateUtc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.floor((dateUtc - startUtc) / DAY_MS));
}

export function scheduleMaxDay(today = dayOfDate(new Date())): number {
  return Math.max(totalDays() - 1, today + SCHEDULE_EXTRA_DAYS);
}

export function formatDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateInput(dateStr: string): Date | null {
  if (!dateStr) return null;

  const iso = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    const result = new Date(year, month - 1, day);
    if (result.getFullYear() !== year || result.getMonth() !== month - 1 || result.getDate() !== day) return null;
    return result;
  }

  const dmy = dateStr.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    let year = Number(dmy[3]);
    if (year < 100) year += 2000;
    const result = new Date(year, month - 1, day);
    if (result.getFullYear() !== year || result.getMonth() !== month - 1 || result.getDate() !== day) return null;
    return result;
  }

  return null;
}

export function dayOfDateInput(dateStr: string): number | null {
  const parsed = parseDateInput(dateStr);
  return parsed ? dayOfDate(parsed) : null;
}

export function fmtDayShort(d: Date): { dow: string; mon: string; day: number } {
  return {
    dow: d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
    mon: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: d.getDate(),
  };
}

export function fmtDayLong(d: Date): string {
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

/** Convert a time string like "19:30", "7:30 PM", "1930" to "7:30 PM". Returns original on failure. */
export function fmtTime12(time: string | null | undefined): string {
  if (!time) return "";
  const t = time.trim();
  if (!t) return "";
  // Already has am/pm
  if (/[ap]\.?m\.?$/i.test(t)) {
    const m = t.match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?$/i);
    if (m) {
      const h = parseInt(m[1], 10);
      const mins = m[2] ?? "00";
      const ap = m[3].toUpperCase() + "M";
      return `${h}:${mins} ${ap}`;
    }
    return t;
  }
  // 24h "HH:MM" or "H:MM" or "HHMM"
  let h: number | null = null;
  let mins = "00";
  const colon = t.match(/^(\d{1,2}):(\d{2})$/);
  if (colon) {
    h = parseInt(colon[1], 10);
    mins = colon[2];
  } else if (/^\d{3,4}$/.test(t)) {
    h = parseInt(t.slice(0, t.length - 2), 10);
    mins = t.slice(-2);
  } else if (/^\d{1,2}$/.test(t)) {
    h = parseInt(t, 10);
  }
  if (h == null || isNaN(h)) return t;
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mins} ${ap}`;
}

