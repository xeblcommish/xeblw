import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "About — XEBL" },
      { name: "description", content: "About the Xtreme Earth Basketball League — origins, structure, and the vision for global basketball." },
      { property: "og:title", content: "About — XEBL" },
      { property: "og:description", content: "Inside the XEBL — origins, structure, and global vision." },
    ],
  }),
});

function AboutPage() {
  return (
    <PageShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold font-display font-bold mb-1">
          About the League
        </div>
        <h1 className="font-display font-extrabold text-5xl mb-8">XEBL</h1>

        <div className="prose prose-invert max-w-none space-y-6 text-muted-foreground leading-relaxed">
          <p className="text-lg text-foreground">
            The <strong className="text-gold">Xtreme Earth Basketball League</strong> is a global basketball
            league built around a radical idea: drop the clock, push the arc back, and let scoring drive the
            pace of the game.
          </p>

          <p>
            Founded as a reimagining of professional basketball, the XEBL pulls 28 teams from every continent
            into a single competition split across two conferences and four divisions. The American Conference
            houses the North America and South America divisions; the International Conference holds Eurasia
            and Africa.
          </p>

          <h2 className="font-display font-bold text-2xl text-foreground !mb-3 !mt-10">A different game</h2>
          <p>
            Halves end when the combined score hits a target — 50, then 100 — and Finishing Periods decide
            regulation in 8-point swings. The 5-point arc at 40 feet rewards shooters who can pull from
            anywhere. There's no shot clock, no team-foul bonus, and just three personals before a player
            fouls out.
          </p>

          <h2 className="font-display font-bold text-2xl text-foreground !mb-3 !mt-10">Recent history</h2>
          <p>
            The 2025 season saw four expansion franchises join the league. With training camps wrapped, the
            2026 regular season is now underway — 100 games per team, free agency is closed, and rosters are
            locked at 15 players (12 active each game).
          </p>

          <h2 className="font-display font-bold text-2xl text-foreground !mb-3 !mt-10">Where to watch</h2>
          <p>
            Games air on the Sports Hangout Network, 500 Channels, LAAS Sports, with select playoff games on
            CH and NAR.
          </p>
        </div>
      </div>
    </PageShell>
  );
}
