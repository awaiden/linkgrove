import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, Outlet, createRootRoute, useRouterState } from "@tanstack/react-router";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { Menu, Sparkles, X } from "lucide-react";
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isPublicProfile = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === "/$username"),
  });
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        {isPublicProfile ? (
          <>
            <Outlet />
            <Toaster />
          </>
        ) : (
          <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
            <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
              <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 text-sm font-medium sm:px-6">
                <div className="flex items-center gap-6">
                  <Link
                    to="/"
                    className="flex shrink-0 items-center gap-2 text-base font-bold tracking-tight text-foreground"
                  >
                    <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Sparkles className="size-4" />
                    </span>
                    <span>Linkgrove</span>
                  </Link>

                  <div className="hidden items-center gap-5 md:flex">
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

                <div className="hidden items-center gap-2.5 md:flex">
                  <ThemeToggle />
                  {session ? (
                    <>
                      <span className="max-w-48 truncate text-xs text-muted-foreground">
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

                <div className="flex items-center gap-1.5 md:hidden">
                  <ThemeToggle />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                    aria-expanded={mobileMenuOpen}
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                  >
                    {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
                  </Button>
                </div>
              </nav>

              {mobileMenuOpen && (
                <div className="absolute inset-x-3 top-[calc(100%+0.5rem)] z-50 rounded-2xl border border-border bg-popover/95 p-3 text-popover-foreground shadow-xl ring-1 ring-foreground/5 backdrop-blur-md md:hidden">
                  <div className="flex flex-col gap-1">
                    <Link
                      to="/$username"
                      params={{ username: "demo" }}
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      activeProps={{
                        className: "bg-muted text-foreground",
                      }}
                    >
                      Demo
                    </Link>
                    {session && (
                      <>
                        <Link
                          to="/dashboard"
                          onClick={() => setMobileMenuOpen(false)}
                          className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                          activeProps={{
                            className: "bg-muted text-foreground",
                          }}
                        >
                          Studio
                        </Link>
                        <Link
                          to="/account"
                          onClick={() => setMobileMenuOpen(false)}
                          className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                          activeProps={{
                            className: "bg-muted text-foreground",
                          }}
                        >
                          Account
                        </Link>
                      </>
                    )}
                  </div>

                  <div className="mt-3 border-t border-border pt-3">
                    {session ? (
                      <div className="space-y-2">
                        <p className="truncate px-3 py-1 text-xs text-muted-foreground">
                          {session.user.email}
                        </p>
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            void signOut();
                          }}
                        >
                          Sign out
                        </Button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Link to="/sign-in" onClick={() => setMobileMenuOpen(false)}>
                          <Button variant="outline" className="w-full">
                            Sign in
                          </Button>
                        </Link>
                        <Link to="/sign-up" onClick={() => setMobileMenuOpen(false)}>
                          <Button className="w-full">Claim handle</Button>
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </header>
            {mobileMenuOpen && (
              <div
                className="fixed inset-0 z-30 bg-black/25 backdrop-blur-[1px] md:hidden"
                aria-hidden="true"
                onClick={() => setMobileMenuOpen(false)}
              />
            )}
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
