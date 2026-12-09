import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  GripVertical,
  Loader2,
  Palette,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  ProfilePreview,
  type PreviewLinkItem,
  type PreviewProfileData,
} from "@/components/profile-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { validateUsernameFormat } from "../../shared/schemas";

export const Route = createFileRoute("/")({ component: HomePage });

const FALLBACK_SHOWCASE_PROFILE: PreviewProfileData = {
  username: "demo",
  displayName: "Alex Rivera",
  bio: "Design engineer, indie maker & open-source builder. Sharing tools, essays, and starter kits.",
  avatarUrl: null,
  theme: "emerald",
  buttonStyle: "pill",
  socials: {
    github: "https://github.com",
    x: "https://x.com",
    youtube: "https://youtube.com",
    website: "https://example.com",
  },
};

const FALLBACK_SHOWCASE_LINKS: PreviewLinkItem[] = [
  { id: 1, title: "Personal Website & Essays", url: "https://example.com/essays" },
  { id: 2, title: "Open-Source Starter Kit on GitHub", url: "https://github.com" },
  { id: 3, title: "Latest YouTube Deep Dive", url: "https://youtube.com" },
  { id: 4, title: "Weekly Builder Newsletter", url: "https://example.com/newsletter" },
];

type HandleStatus =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "available"; normalized: string }
  | { state: "unavailable"; reason: string };

function HomePage() {
  const navigate = useNavigate();
  const { data: session } = useSession();
  const [handleInput, setHandleInput] = useState("");
  const [handleStatus, setHandleStatus] = useState<HandleStatus>({ state: "idle" });

  const demoQuery = useQuery({
    queryKey: ["public-profile", "demo"],
    retry: false,
    queryFn: async () => {
      const res = await api.api.public.profiles[":username"].$get({
        param: { username: "demo" },
      });
      if (!res.ok) return null;
      return res.json();
    },
  });

  useEffect(() => {
    const trimmed = handleInput.trim().toLowerCase();
    if (!trimmed) {
      setHandleStatus({ state: "idle" });
      return;
    }

    const format = validateUsernameFormat(trimmed);
    if (!format.valid) {
      setHandleStatus({
        state: "unavailable",
        reason: format.reason ?? "Invalid handle",
      });
      return;
    }

    let cancelled = false;
    setHandleStatus({ state: "checking" });
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const res = await api.api.public["check-username"].$get({
            query: { username: format.normalized },
          });
          if (cancelled || !res.ok) return;
          const data = await res.json();
          if (cancelled) return;
          if (data.available) {
            setHandleStatus({ state: "available", normalized: data.normalized });
          } else {
            setHandleStatus({
              state: "unavailable",
              reason: data.reason ?? "Username is already taken",
            });
          }
        } catch {
          if (!cancelled) setHandleStatus({ state: "idle" });
        }
      })();
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [handleInput]);

  function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (session) {
      void navigate({ to: "/dashboard" });
      return;
    }
    const format = validateUsernameFormat(handleInput);
    void navigate({
      to: "/sign-up",
      search: format.normalized ? { username: format.normalized } : {},
    });
  }

  const showcaseProfile = demoQuery.data?.profile ?? FALLBACK_SHOWCASE_PROFILE;
  const showcaseLinks = demoQuery.data?.links ?? FALLBACK_SHOWCASE_LINKS;

  return (
    <div className="space-y-16 py-4">
      <section className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs">
            <Sparkles className="size-3.5" />
            Creator Link-in-Bio Studio
          </Badge>

          <div className="space-y-4">
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              One clean link for everything you create.
            </h1>
            <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
              Turn a single shareable handle into a fast, mobile-first destination for your links,
              socials, and story—with live theme previews and built-in click analytics.
            </p>
          </div>

          <form onSubmit={handleClaimSubmit} className="max-w-lg space-y-2.5">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="flex flex-1 items-center rounded-xl border border-input bg-card px-3 shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/40">
                <span className="shrink-0 pr-1 text-sm font-medium whitespace-nowrap text-muted-foreground select-none">
                  linkgrove/
                </span>
                <input
                  type="text"
                  aria-label="Choose your handle"
                  placeholder="yourname"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value.toLowerCase().replace(/\s+/g, ""))}
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="h-11 w-full min-w-0 bg-transparent text-base font-medium outline-none placeholder:text-muted-foreground sm:text-sm"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="h-11 rounded-xl px-5 font-semibold"
                disabled={handleStatus.state === "unavailable"}
              >
                {session ? "Open Studio" : "Claim handle"}
                <ArrowRight className="size-4" />
              </Button>
            </div>

            <div className="min-h-5 text-xs">
              {handleStatus.state === "checking" && (
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  Checking availability...
                </span>
              )}
              {handleStatus.state === "available" && (
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" />/{handleStatus.normalized} is available to
                  claim
                </span>
              )}
              {handleStatus.state === "unavailable" && (
                <span className="inline-flex items-center gap-1.5 text-destructive">
                  <XCircle className="size-3.5" />
                  {handleStatus.reason}
                </span>
              )}
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to="/$username" params={{ username: "demo" }}>
              <Button variant="outline" className="rounded-xl">
                Explore live /demo page
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            {!session && (
              <Link to="/sign-in">
                <Button variant="ghost" className="rounded-xl">
                  Already have a page? Sign in
                </Button>
              </Link>
            )}
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          <div className="relative w-full max-w-[310px] overflow-hidden rounded-[2.5rem] border-[8px] border-zinc-900 bg-zinc-900 shadow-2xl dark:border-zinc-700">
            <div className="mx-auto my-2 h-1.5 w-16 rounded-full bg-zinc-700" />
            <div className="h-[520px] overflow-y-auto rounded-[1.85rem]">
              <ProfilePreview profile={showcaseProfile} links={showcaseLinks} isPreview />
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="mb-1 inline-flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Palette className="size-4" />
            </div>
            <CardTitle>12 Themes + Custom Creator</CardTitle>
            <CardDescription>
              Pick from 12 curated presets—like Emerald, Lavender, Cyberpunk, Matcha, Espresso, and
              Nordic—or craft your own gradients, colors, typography, and card styles.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Upload a cropped avatar or paste an image URL, plus add a compact social icons bar under
            your bio.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 inline-flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <GripVertical className="size-4" />
            </div>
            <CardTitle>Live Studio &amp; Reorder</CardTitle>
            <CardDescription>
              Add, edit, toggle visibility, and drag-and-drop links with a real-time phone preview
              right beside your editor.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Every change reflects immediately so you know exactly what visitors see on mobile.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 inline-flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <BarChart3 className="size-4" />
            </div>
            <CardTitle>Actionable Click Analytics</CardTitle>
            <CardDescription>
              Track total profile views, per-link click counts, click-through rate (CTR), and
              last-7-days activity.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Privacy-light event counters keep your public profile instant with zero third-party
            tracking scripts.
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
