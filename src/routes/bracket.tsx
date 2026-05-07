import { createFileRoute } from "@tanstack/react-router";
import { TeamFlag } from "@/components/TeamFlag";
import { PageShell } from "@/components/PageShell";
import { teamById } from "@/lib/league";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/bracket")({
  component: BracketPage,
  head: () => ({
    meta: [
      { title: "Playoff Bracket — XEBL" },
      { name: "description", content: "XEBL playoff bracket with wild card, divisional, conference, and finals rounds." },
      { property: "og:title", content: "Playoff Bracket — XEBL" },
      { property: "og:description", content: "Follow the XEBL playoffs." },
    ],
  }),
});

interface BracketTeam {
  team_id: number | null;
  seed: number | null;
}

interface BracketMatchup {
  id: string;
  top: BracketTeam;
  bottom: BracketTeam;
}

interface BracketRound {
  id: string;
  name: string;
  matches: BracketMatchup[];
}

// Bracket data structure
const bracketData: BracketRound[] = [
  {
    id: "play-in",
    name: "PLAY-IN TOURNAMENT",
    matches: [
      { id: "pi-1", top: { team_id: 21, seed: 1 }, bottom: { team_id: 20, seed: null } }, // Brazil vs Peru
      { id: "pi-2", top: { team_id: 19, seed: null }, bottom: { team_id: 17, seed: null } }, // Puerto Rico vs Haiti
      { id: "pi-3", top: { team_id: 21, seed: null }, bottom: { team_id: 19, seed: null } }, // Brazil vs Puerto Rico
      { id: "pi-4", top: { team_id: 25, seed: null }, bottom: { team_id: 23, seed: null } }, // Japan vs NZ
      { id: "pi-5", top: { team_id: 26, seed: null }, bottom: { team_id: 24, seed: null } }, // England vs Chad
      { id: "pi-6", top: { team_id: 25, seed: null }, bottom: { team_id: 26, seed: null } }, // Japan vs England
    ],
  },
  {
    id: "wildcard",
    name: "WILD CARD",
    matches: [
      { id: "wc-1", top: { team_id: 20, seed: 4 }, bottom: { team_id: 19, seed: 5 } }, // Peru vs Puerto Rico (from play-in)
      { id: "wc-2", top: { team_id: 23, seed: 4 }, bottom: { team_id: 26, seed: 5 } }, // NZ vs England (from play-in)
    ],
  },
  {
    id: "divisional",
    name: "DIVISIONAL ROUND",
    matches: [
      { id: "div-1", top: { team_id: 14, seed: 2 }, bottom: { team_id: null, seed: null } }, // Canada vs WC winner
      { id: "div-2", top: { team_id: 13, seed: 3 }, bottom: { team_id: null, seed: null } }, // Cuba vs Argentina
      { id: "div-3", top: { team_id: 27, seed: 2 }, bottom: { team_id: null, seed: null } }, // Madagascar vs WC winner
      { id: "div-4", top: { team_id: 28, seed: 3 }, bottom: { team_id: null, seed: null } }, // Zimbabwe vs Italy
    ],
  },
  {
    id: "conference",
    name: "CONFERENCE CHAMPIONSHIP",
    matches: [
      { id: "conf-1", top: { team_id: null, seed: null }, bottom: { team_id: null, seed: null } }, // TBD
      { id: "conf-2", top: { team_id: null, seed: null }, bottom: { team_id: null, seed: null } }, // TBD
    ],
  },
  {
    id: "finals",
    name: "XEBL FINALS",
    matches: [
      { id: "final-1", top: { team_id: null, seed: null }, bottom: { team_id: null, seed: null } }, // TBD
    ],
  },
];

function BracketPage() {
  return (
    <PageShell>
      <div className="max-w-full mx-auto px-4 sm:px-6 py-8">
        {/* TV Schedule Header */}
        <TVScheduleHeader />

        {/* Bracket Title */}
        <div className="mb-12">
          <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-2">Postseason</div>
          <h1 className="font-display font-extrabold text-5xl mb-2">Playoff Bracket</h1>
        </div>

        {/* Tournament Bracket */}
        <div className="overflow-x-auto pb-8">
          <TournamentBracket rounds={bracketData} />
        </div>
      </div>
    </PageShell>
  );
}

function TVScheduleHeader() {
  return (
    <div className="mb-12">
      {/* Top Ticker */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-border">
        <button className="text-muted-foreground hover:text-foreground transition-colors">
          <ChevronLeft size={20} />
        </button>
        
        <div className="flex items-center gap-8">
          {/* Left Game */}
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold mb-1">INTERNATIONAL CONFERENCE</div>
            <div className="flex items-center justify-center gap-2 mb-2">
              <TeamFlag city="Peru" size={20} />
              <span className="font-display font-bold text-sm">5 PR</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <TeamFlag city="Peru" size={20} />
              <span className="font-display font-bold text-sm">4 PERU</span>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-gold font-bold mt-2">WILD CARD TODAY</div>
            <div className="text-xs text-muted-foreground">7:00 PM</div>
            <div className="text-[10px] text-muted-foreground">CBS</div>
          </div>

          {/* Center Game */}
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold mb-1">AMERICAN CONFERENCE</div>
            <div className="flex items-center justify-center gap-2 mb-2">
              <TeamFlag city="England" size={20} />
              <span className="font-display font-bold text-sm">4 ENG</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <TeamFlag city="New Zealand" size={20} />
              <span className="font-display font-bold text-sm">4 NZ</span>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-gold font-bold mt-2">WILD CARD TODAY</div>
            <div className="text-xs text-muted-foreground">8:45 PM</div>
            <div className="text-[10px] text-muted-foreground">CBS</div>
          </div>

          {/* Right Game */}
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold mb-1">Series Tied 0-0</div>
            <div className="flex items-center justify-center gap-2 mb-2">
              <TeamFlag city="Italy" size={20} />
              <span className="font-display font-bold text-sm">3 ITA</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <TeamFlag city="Zimbabwe" size={20} />
              <span className="font-display font-bold text-sm">3 ZIM</span>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-gold font-bold mt-2">GAME 1 TOMORROW</div>
            <div className="text-xs text-muted-foreground">6:30 PM</div>
            <div className="text-[10px] text-muted-foreground">Sports Hangout</div>
          </div>
        </div>

        <button className="text-muted-foreground hover:text-foreground transition-colors">
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}

function TournamentBracket({ rounds }: { rounds: BracketRound[] }) {
  // Split rounds into left side (wildcard & divisional) and right side
  const playIn = rounds.find(r => r.id === "play-in");
  const wildCard = rounds.find(r => r.id === "wildcard");
  const divisional = rounds.find(r => r.id === "divisional");
  const conference = rounds.find(r => r.id === "conference");
  const finals = rounds.find(r => r.id === "finals");

  return (
    <div className="min-w-full inline-block">
      <svg
        viewBox="0 0 1600 900"
        className="w-full h-auto"
        style={{ minWidth: "1600px" }}
      >
        <defs>
          <style>
            {`
              .bracket-line { stroke: var(--gold); stroke-width: 2; fill: none; }
              .bracket-team { font-family: var(--font-display); font-size: 14px; font-weight: 600; }
              .bracket-seed { font-size: 12px; font-weight: 500; opacity: 0.7; }
            `}
          </style>
        </defs>

        {/* PLAY-IN TOURNAMENT (Bottom) */}
        <g>
          <text x="800" y="850" textAnchor="middle" className="bracket-team text-gold uppercase" fontSize="12" fontWeight="bold">
            PLAY-IN TOURNAMENT
          </text>
          
          {/* Play-in match boxes - bottom row */}
          <BracketMatchBox x={150} y={760} matchup={playIn?.matches[0]} />
          <BracketMatchBox x={350} y={760} matchup={playIn?.matches[1]} />
          
          <BracketMatchBox x={1100} y={760} matchup={playIn?.matches[3]} />
          <BracketMatchBox x={1300} y={760} matchup={playIn?.matches[4]} />

          {/* Play-in winners flow */}
          <line x1="200" y1="760" x2="300" y2="700" className="bracket-line" />
          <line x1="400" y1="760" x2="300" y2="700" className="bracket-line" />
          
          <line x1="1150" y1="760" x2="1050" y2="700" className="bracket-line" />
          <line x1="1350" y1="760" x2="1050" y2="700" className="bracket-line" />
        </g>

        {/* WILD CARD ROUND */}
        <g>
          <text x="300" y="620" textAnchor="middle" className="bracket-seed uppercase" fontSize="11" fontWeight="bold" fill="var(--gold)">
            WILD CARD
          </text>
          <BracketMatchBox x={200} y={640} matchup={wildCard?.matches[0]} height={80} />
          
          <text x="1300" y="620" textAnchor="middle" className="bracket-seed uppercase" fontSize="11" fontWeight="bold" fill="var(--gold)">
            WILD CARD
          </text>
          <BracketMatchBox x={1200} y={640} matchup={wildCard?.matches[1]} height={80} />

          {/* WC to Divisional lines */}
          <line x1="250" y1="640" x2="350" y2="540" className="bracket-line" />
          <line x1="1250" y1="640" x2="1150" y2="540" className="bracket-line" />
        </g>

        {/* DIVISIONAL ROUND */}
        <g>
          <text x="300" y="480" textAnchor="middle" className="bracket-seed uppercase" fontSize="11" fontWeight="bold" fill="var(--gold)">
            DIVISIONAL
          </text>
          <BracketMatchBox x={200} y={500} matchup={divisional?.matches[0]} height={80} />
          <BracketMatchBox x={200} y={600} matchup={divisional?.matches[1]} height={80} />

          <text x="1300" y="480" textAnchor="middle" className="bracket-seed uppercase" fontSize="11" fontWeight="bold" fill="var(--gold)">
            DIVISIONAL
          </text>
          <BracketMatchBox x={1200} y={500} matchup={divisional?.matches[2]} height={80} />
          <BracketMatchBox x={1200} y={600} matchup={divisional?.matches[3]} height={80} />

          {/* Divisional to Conference lines */}
          <line x1="250" y1="540" x2="450" y2="340" className="bracket-line" />
          <line x1="250" y1="640" x2="450" y2="380" className="bracket-line" />
          
          <line x1="1250" y1="540" x2="1050" y2="340" className="bracket-line" />
          <line x1="1250" y1="640" x2="1050" y2="380" className="bracket-line" />
        </g>

        {/* CONFERENCE CHAMPIONSHIP */}
        <g>
          <text x="300" y="300" textAnchor="middle" className="bracket-seed uppercase" fontSize="11" fontWeight="bold" fill="var(--gold)">
            CONFERENCE CHAMP
          </text>
          <BracketMatchBox x={200} y={320} matchup={conference?.matches[0]} height={80} />

          <text x="1300" y="300" textAnchor="middle" className="bracket-seed uppercase" fontSize="11" fontWeight="bold" fill="var(--gold)">
            CONFERENCE CHAMP
          </text>
          <BracketMatchBox x={1200} y={320} matchup={conference?.matches[1]} height={80} />

          {/* Conference to Finals lines */}
          <line x1="250" y1="360" x2="650" y2="200" className="bracket-line" />
          <line x1="1250" y1="360" x2="850" y2="200" className="bracket-line" />
        </g>

        {/* XEBL FINALS */}
        <g>
          <text x="800" y="150" textAnchor="middle" className="bracket-team uppercase" fontSize="14" fontWeight="bold" fill="var(--gold)">
            XEBL FINALS
          </text>
          <BracketMatchBox x={650} y={170} matchup={finals?.matches[0]} height={100} width={300} />
        </g>
      </svg>
    </div>
  );
}

interface BracketMatchBoxProps {
  x: number;
  y: number;
  matchup?: BracketMatchup;
  height?: number;
  width?: number;
}

function BracketMatchBox({ x, y, matchup, height = 60, width = 200 }: BracketMatchBoxProps) {
  const topTeam = matchup?.top.team_id != null ? teamById(matchup.top.team_id) : null;
  const bottomTeam = matchup?.bottom.team_id != null ? teamById(matchup.bottom.team_id) : null;

  const slotHeight = height / 2;

  return (
    <g>
      {/* Box border */}
      <rect
        x={x - width / 2}
        y={y}
        width={width}
        height={height}
        fill="none"
        stroke="var(--gold)"
        strokeWidth="1.5"
        opacity="0.6"
      />

      {/* Top slot */}
      <line x1={x - width / 2} y1={y + slotHeight} x2={x + width / 2} y2={y + slotHeight} stroke="var(--gold)" strokeWidth="1" opacity="0.4" />
      
      <text
        x={x - width / 2 + 8}
        y={y + slotHeight / 2 + 5}
        className="bracket-team text-foreground"
        fill="currentColor"
      >
        {topTeam ? `${topTeam.shortName}` : "TBD"}
      </text>
      {matchup?.top.seed != null && (
        <text x={x + width / 2 - 12} y={y + slotHeight / 2 + 5} className="bracket-seed text-muted-foreground" fill="currentColor">
          {matchup.top.seed}
        </text>
      )}

      {/* Bottom slot */}
      <text
        x={x - width / 2 + 8}
        y={y + slotHeight + slotHeight / 2 + 5}
        className="bracket-team text-foreground"
        fill="currentColor"
      >
        {bottomTeam ? `${bottomTeam.shortName}` : "TBD"}
      </text>
      {matchup?.bottom.seed != null && (
        <text x={x + width / 2 - 12} y={y + slotHeight + slotHeight / 2 + 5} className="bracket-seed text-muted-foreground" fill="currentColor">
          {matchup.bottom.seed}
        </text>
      )}
    </g>
  );
}

export { TEAMS } from "@/lib/league";
