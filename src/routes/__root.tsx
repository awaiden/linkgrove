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
import { cn } from "@/lib/utils";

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

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }

    const desktopMediaQuery = window.matchMedia("(min-width: 768px)");
    function handleDesktopChange(e: MediaQueryListEvent) {
      if (e.matches) {
        setMobileMenuOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    desktopMediaQuery.addEventListener("change", handleDesktopChange);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      desktopMediaQuery.removeEventListener("change", handleDesktopChange);
    };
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
          <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
            <header
              className={cn(
                "sticky top-0 z-40 border-b border-border",
                mobileMenuOpen ? "bg-background" : "bg-background/85 backdrop-blur-md",
              )}
            >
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
                <div className="absolute inset-x-3 top-[calc(100%+0.5rem)] z-50 max-h-[calc(100dvh-4.75rem)] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-2xl ring-1 ring-foreground/10 md:hidden">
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
                className="fixed inset-0 z-30 touch-none bg-black/45 md:hidden"
                aria-hidden="true"
                onClick={() => setMobileMenuOpen(false)}
              />
            )}
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
              <Outlet />
            </main>
            <footer className="border-t border-border bg-muted/20">
              <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="space-y-1">
                  <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground"
                  >
                    <span className="inline-flex size-5 items-center justify-center rounded-md bg-primary text-primary-foreground">
                      <Sparkles className="size-3" />
                    </span>
                    <span>Linkgrove</span>
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    © {new Date().getFullYear()} Linkgrove. One clean link for everything you
                    create.
                  </p>
                </div>

                <nav
                  aria-label="Footer navigation"
                  className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground"
                >
                  <Link to="/" className="transition hover:text-foreground">
                    Home
                  </Link>
                  <Link
                    to="/$username"
                    params={{ username: "demo" }}
                    className="transition hover:text-foreground"
                  >
                    Demo
                  </Link>
                  {session ? (
                    <>
                      <Link to="/dashboard" className="transition hover:text-foreground">
                        Studio
                      </Link>
                      <Link to="/account" className="transition hover:text-foreground">
                        Account
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link to="/sign-in" className="transition hover:text-foreground">
                        Sign in
                      </Link>
                      <Link to="/sign-up" className="transition hover:text-foreground">
                        Claim handle
                      </Link>
                    </>
                  )}
                  <a
                    href="https://github.com/awaiden/linkgrove"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition hover:text-foreground"
                  >
                    GitHub
                  </a>
                </nav>
              </div>
            </footer>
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
