import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";

export const Route = createFileRoute("/rules")({
  component: RulesPage,
  head: () => ({
    meta: [
      { title: "Rulebook — XEBL" },
      { name: "description", content: "Official rulebook of the Xtreme Earth Basketball League — scoring, fouls, halves, playoffs, and more." },
      { property: "og:title", content: "Rulebook — XEBL" },
      { property: "og:description", content: "The official XEBL rulebook." },
    ],
  }),
});

const sections = [
  {
    n: "01", t: "Free Throws & Fouls",
    items: [
      "Shooting fouls = 2 free throws. Make the second and you keep shooting until you miss.",
      "Low-grade non-shooting fouls = 1-and-1 with bonus continuation.",
      "Technical and flagrant fouls grade as High; flagrants are immediate ejections.",
      "Players foul out of the game on their 3rd personal foul. Ejection on the 4th.",
      "No team-foul or bonus-foul situations apply.",
    ],
  },
  {
    n: "02", t: "Game Timing — No Clock",
    items: [
      "Score-based progression. No game clock except in OT.",
      "Half 1 ends when combined score hits 50.",
      "Half 2 ends at combined 100 with a 4+ point lead.",
      "Half 3 (conditional) if Half 2 ends within 3 points.",
      "Two Finishing Periods of ±8 points decide regulation.",
      "Overtime uses a 2:00 clock with traditional rules.",
      "4 timeouts per team in regulation, 1 per OT.",
    ],
  },
  {
    n: "03", t: "Scoring & The 5-Point Arc",
    items: [
      "Permanent scoring zones based on distance from basket.",
      "3-point line at 19 ft.",
      "4-point line at 30 ft.",
      "5-point line at 40 ft.",
      "Tip-ins, alley-oops, and put-backs are always 2 points.",
      "Shot value determined by last court contact at takeoff.",
      "No shot clock.",
    ],
  },
  {
    n: "04", t: "Roster & Eligibility",
    items: [
      "Max 15 players on roster, 12 active per game.",
      "Players must be 18+.",
      "Must have played in MNCAA or ASHLA.",
    ],
  },
  {
    n: "05", t: "Standings & Playoffs",
    items: [
      "+1 standings point per win, −1 per loss.",
      "7 teams per conference qualify.",
      "Seeds 4–7 play a play-in tournament.",
      "Wild card (4 vs 5) is single elimination.",
      "Semifinals and Finals are best-of-7.",
    ],
  },
  {
    n: "06", t: "League Structure",
    items: [
      "2 conferences: American · International.",
      "4 divisions: North America, South America, Eurasia, Africa.",
      "100-game regular season; play every other team 4 times.",
      "$100M salary cap per team.",
      "Free agency opens 16 days before the season.",
    ],
  },
  {
    n: "07", t: "Officials, Media & Awards",
    items: [
      "6 referees per game. 1 coach challenge per half.",
      "Mandatory post-game media; 5% contract fine for missing.",
      "Awards: MVP, DPOY, ROY, Sixth Man, Most Improved, Clutch POY, Hustle, plus All-XEBL teams and statistical leaders.",
    ],
  },
];

function RulesPage() {
  return (
    <PageShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">
          Effective April 2026
        </div>
        <h1 className="font-display font-extrabold text-5xl mb-3">The Official Rulebook</h1>
        <p className="text-muted-foreground mb-12 max-w-2xl text-lg">
          The complete framework that governs gameplay, conduct, and operations for every XEBL franchise, player, and official.
        </p>

        <div className="space-y-6">
          {sections.map((s) => (
            <section key={s.n} className="panel-gold-border p-6 sm:p-8">
              <div className="flex items-baseline gap-4 mb-4">
                <span className="font-mono text-gold font-bold text-sm">{s.n}</span>
                <h2 className="font-display font-bold text-2xl">{s.t}</h2>
              </div>
              <ul className="space-y-2.5">
                {s.items.map((it, i) => (
                  <li key={i} className="flex gap-3 text-muted-foreground leading-relaxed">
                    <span className="text-gold mt-2 size-1 rounded-full bg-gold shrink-0" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
