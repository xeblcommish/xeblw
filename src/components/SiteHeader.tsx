import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { Bell, Menu, X } from "lucide-react";
import logo from "@/assets/xebl-logo.png";
import { CloseGameAlerts } from "./CloseGameAlerts";

const links = [
  { to: "/", label: "Home" },
  { to: "/scores", label: "Scores" },
  { to: "/standings", label: "Standings" },
  { to: "/bracket", label: "Bracket" },
  { to: "/news", label: "News" },
  { to: "/teams", label: "Teams" },
  { to: "/rules", label: "Rulebook" },
  { to: "/about", label: "About" },
] as const;

export function SiteHeader() {
  const { user, isMod, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/85 border-b border-border">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <img src={logo} alt="XEBL logo" className="size-10 object-contain drop-shadow-[0_0_12px_oklch(0.82_0.14_88/0.35)]" />
          <div className="leading-tight">
            <div className="font-display font-extrabold tracking-tight text-lg">XEBL</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Xtreme Earth Basketball
            </div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-0.5">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.to === "/" }}
              className="px-3 py-2 text-sm font-display font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors"
              activeProps={{ className: "px-3 py-2 text-sm font-display font-semibold uppercase tracking-wide text-gold border-b-2 border-gold -mb-px" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={() => setShowAlerts((v) => !v)}
            className="relative p-2 rounded-md hover:bg-accent/40 text-muted-foreground hover:text-gold transition-colors"
            aria-label="Notifications"
          >
            <Bell size={18} />
          </button>
          {isMod && (
            <Link
              to="/admin"
              className="text-xs font-semibold uppercase tracking-wider px-3 py-2 rounded-md gold-gradient text-[var(--gold-foreground)]"
            >
              Mod Panel
            </Link>
          )}
          {user ? (
            <button
              onClick={() => signOut()}
              className="text-sm px-3 py-2 rounded-md border border-border hover:bg-accent/40"
            >
              Sign out
            </button>
          ) : (
            <button
              onClick={() => navigate({ to: "/login" })}
              className="text-sm px-3 py-2 rounded-md border border-gold text-gold hover:bg-gold hover:text-[var(--gold-foreground)] transition-colors"
            >
              Sign in
            </button>
          )}
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2 rounded-md hover:bg-accent/40"
          aria-label="Toggle menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-border bg-background/95 backdrop-blur-xl">
          <div className="px-4 py-3 flex flex-col gap-1">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="px-3 py-2 text-sm rounded-md hover:bg-accent/40"
                activeProps={{ className: "px-3 py-2 text-sm rounded-md text-gold bg-accent/40" }}
              >
                {l.label}
              </Link>
            ))}
            <div className="h-px bg-border my-2" />
            {isMod && (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="px-3 py-2 text-sm rounded-md gold-gradient text-[var(--gold-foreground)] font-semibold"
              >
                Mod Panel
              </Link>
            )}
            {user ? (
              <button
                onClick={() => { signOut(); setOpen(false); }}
                className="text-left px-3 py-2 text-sm rounded-md border border-border"
              >
                Sign out
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="px-3 py-2 text-sm rounded-md border border-gold text-gold text-center"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      )}

      <CloseGameAlerts open={showAlerts} onClose={() => setShowAlerts(false)} />
    </header>
  );
}
