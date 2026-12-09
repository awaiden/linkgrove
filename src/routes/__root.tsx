import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, Outlet, createRootRoute, useRouterState } from "@tanstack/react-router";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { Sparkles } from "lucide-react";
import { ThemeProvider } from "next-themes";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { signOut, useSession } from "@/lib/auth-client";

import "../styles.css";

const queryClient = new QueryClient();

export const Route = createRootRoute({
  component: RootComponent,
  errorComponent: ({ error }) => (
    <div className="min-h-screen bg-background p-8 text-foreground">
      <div className="mx-auto max-w-2xl rounded-lg border border-destructive/40 bg-destructive/10 p-6">
        <h1 className="text-lg font-semibold text-destructive">Something went wrong</h1>
        <p className="mt-2 font-mono text-sm text-destructive">
          {error instanceof Error ? error.message : String(error)}
        </p>
      </div>
    </div>
  ),
});

function RootComponent() {
  const { data: session } = useSession();
  const isPublicProfile = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === "/$username"),
  });

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        {isPublicProfile ? (
          <>
            <Outlet />
            <Toaster />
          </>
        ) : (
          <div className="min-h-screen bg-background text-foreground">
            <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
              <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 text-sm font-medium sm:px-6">
                <div className="flex items-center gap-6">
                  <Link
                    to="/"
                    className="flex items-center gap-2 text-base font-bold tracking-tight text-foreground"
                  >
                    <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Sparkles className="size-4" />
                    </span>
                    <span>Linkgrove</span>
                  </Link>

                  <div className="flex items-center gap-5">
                    <Link
                      to="/$username"
                      params={{ username: "demo" }}
                      className="text-muted-foreground transition hover:text-foreground"
                    >
                      Demo
                    </Link>
                    {session && (
                      <>
                        <Link
                          to="/dashboard"
                          className="text-muted-foreground transition hover:text-foreground"
                          activeProps={{
                            className: "text-foreground underline underline-offset-4",
                          }}
                        >
                          Studio
                        </Link>
                        <Link
                          to="/account"
                          className="text-muted-foreground transition hover:text-foreground"
                          activeProps={{
                            className: "text-foreground underline underline-offset-4",
                          }}
                        >
                          Account
                        </Link>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <ThemeToggle />
                  {session ? (
                    <>
                      <span className="hidden text-xs text-muted-foreground md:inline">
                        {session.user.email}
                      </span>
                      <Button variant="outline" size="sm" onClick={() => void signOut()}>
                        Sign out
                      </Button>
                    </>
                  ) : (
                    <>
                      <Link to="/sign-in">
                        <Button variant="ghost" size="sm">
                          Sign in
                        </Button>
                      </Link>
                      <Link to="/sign-up">
                        <Button size="sm">Claim handle</Button>
                      </Link>
                    </>
                  )}
                </div>
              </nav>
            </header>
            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
              <Outlet />
            </main>
            <Toaster />
          </div>
        )}
        <TanStackDevtools
          config={{
            position: "bottom-right",
          }}
          plugins={[
            {
              name: "TanStack Router",
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
