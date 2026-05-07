import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { TopScoresStrip } from "./TopScoresStrip";

export function PageShell({
  children,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  showTicker: _showTicker = true,
}: {
  children: ReactNode;
  showTicker?: boolean;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <TopScoresStrip />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
