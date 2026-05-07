import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-background/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <div className="size-8 rounded-md gold-gradient grid place-items-center font-display font-extrabold text-[var(--gold-foreground)]">
              X
            </div>
            <span className="font-display font-bold">XEBL</span>
          </div>
          <p className="text-muted-foreground max-w-sm leading-relaxed">
            The Xtreme Earth Basketball League — 28 teams, 2 conferences,
            5-point arcs, score-based halves, no shot clock.
          </p>
        </div>
        <div>
          <div className="font-display font-semibold mb-3 text-gold">League</div>
          <ul className="space-y-2 text-muted-foreground">
            <li><Link to="/teams" className="hover:text-foreground">Teams</Link></li>
            <li><Link to="/standings" className="hover:text-foreground">Standings</Link></li>
            <li><Link to="/scores" className="hover:text-foreground">Scoreboard</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-display font-semibold mb-3 text-gold">Info</div>
          <ul className="space-y-2 text-muted-foreground">
            <li><Link to="/rules" className="hover:text-foreground">Rulebook</Link></li>
            <li><Link to="/news" className="hover:text-foreground">News</Link></li>
            <li><Link to="/about" className="hover:text-foreground">About</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 text-xs text-muted-foreground flex flex-col sm:flex-row justify-between gap-2">
          <span>© {new Date().getFullYear()} Xtreme Earth Basketball League</span>
          <span>Broadcast partners: Sports Hangout Network · 500 Channels · LAAS Sports · CH · NAR</span>
        </div>
      </div>
    </footer>
  );
}
