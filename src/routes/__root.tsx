import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "XEBL — Xtreme Earth Basketball League" },
      { name: "description", content: "Official site of the Xtreme Earth Basketball League. 28 teams, 5-point arcs, score-based halves. Live scores, news, standings and more." },
      { property: "og:title", content: "XEBL — Xtreme Earth Basketball League" },
      { property: "og:description", content: "Official site of the Xtreme Earth Basketball League. 28 teams, 5-point arcs, score-based halves. Live scores, news, standings and more." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "XEBL — Xtreme Earth Basketball League" },
      { name: "twitter:description", content: "Official site of the Xtreme Earth Basketball League. 28 teams, 5-point arcs, score-based halves. Live scores, news, standings and more." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/dca12706-1abf-4064-9732-a12aac722920/id-preview-d153f020--fae082c9-be71-4e54-9e2d-c1dea165f160.lovable.app-1776887521802.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/dca12706-1abf-4064-9732-a12aac722920/id-preview-d153f020--fae082c9-be71-4e54-9e2d-c1dea165f160.lovable.app-1776887521802.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}
