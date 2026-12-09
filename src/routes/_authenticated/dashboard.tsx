import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, Check, Copy, ExternalLink, Link2, Palette, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { ProfilePreview } from "@/components/profile-preview";
import { AnalyticsTab } from "@/components/studio/analytics-tab";
import { AppearanceTab } from "@/components/studio/appearance-tab";
import { ClaimProfileCard } from "@/components/studio/claim-profile-card";
import { LinksTab } from "@/components/studio/links-tab";
import type { ProfilePayload } from "@/components/studio/types";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import {
  DEFAULT_CUSTOM_THEME,
  type ButtonStyle,
  type CustomTheme,
  type Socials,
  type ThemeId,
} from "../../../shared/schemas";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardPage,
});

type StudioTab = "links" | "appearance" | "analytics";

function DashboardPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<StudioTab>("links");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const profileQuery = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await api.api.profile.$get();
      if (!res.ok) {
        throw new Error("Failed to load profile");
      }
      return (await res.json()) as ProfilePayload;
    },
  });

  const savedProfile = profileQuery.data?.profile ?? null;
  const links = profileQuery.data?.links ?? [];

  const [draft, setDraft] = useState<{
    username: string;
    displayName: string;
    bio: string;
    avatarUrl: string | null;
    theme: ThemeId;
    customTheme: CustomTheme;
    buttonStyle: ButtonStyle;
    socials: Socials;
  } | null>(null);

  useEffect(() => {
    if (!savedProfile) {
      setDraft(null);
      return;
    }
    setDraft({
      username: savedProfile.username,
      displayName: savedProfile.displayName,
      bio: savedProfile.bio,
      avatarUrl: savedProfile.avatarUrl,
      theme: savedProfile.theme,
      customTheme: savedProfile.customTheme ?? DEFAULT_CUSTOM_THEME,
      buttonStyle: savedProfile.buttonStyle,
      socials: savedProfile.socials ?? {},
    });
  }, [savedProfile]);

  if (profileQuery.isLoading) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">Loading your studio...</div>
    );
  }

  if (profileQuery.isError) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-destructive">Failed to load your Linkgrove studio.</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => void profileQuery.refetch()}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!savedProfile || !draft) {
    return <ClaimProfileCard defaultDisplayName={session?.user.name ?? ""} />;
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const liveUrl = `${origin}/${savedProfile.username}`;

  function handleCopyUrl() {
    void navigator.clipboard.writeText(liveUrl).then(() => {
      setCopied(true);
      toast.success("Public link copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <p className="text-xs font-medium text-muted-foreground">Your Linkgrove is live at</p>
          <Link
            to="/$username"
            params={{ username: savedProfile.username }}
            className="block truncate text-sm font-semibold text-foreground underline-offset-4 hover:underline sm:text-base"
          >
            {liveUrl}
          </Link>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Button type="button" variant="outline" size="sm" onClick={handleCopyUrl}>
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Copy link"}
          </Button>
          <a href={`/${savedProfile.username}`} target="_blank" rel="noopener noreferrer">
            <Button type="button" size="sm">
              Open live page
              <ExternalLink className="size-3.5" />
            </Button>
          </a>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobilePreviewOpen(true)}
          >
            <Smartphone className="size-3.5" />
            Preview
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <div className="grid w-full grid-cols-3 rounded-xl border border-border bg-muted/60 p-1 sm:inline-flex sm:w-auto">
            {(
              [
                { id: "links", label: "Links", Icon: Link2 },
                { id: "appearance", label: "Appearance", Icon: Palette },
                { id: "analytics", label: "Analytics", Icon: BarChart3 },
              ] as const
            ).map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-all sm:px-3.5 sm:py-1.5 sm:text-sm",
                    isActive
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          {activeTab === "links" && (
            <LinksTab
              links={links}
              savedSocials={savedProfile.socials ?? {}}
              onSocialsDraftChange={(socials) =>
                setDraft((prev) => (prev ? { ...prev, socials } : prev))
              }
            />
          )}

          {activeTab === "appearance" && (
            <AppearanceTab
              profile={savedProfile}
              draft={draft}
              onDraftChange={(patch) => setDraft((prev) => (prev ? { ...prev, ...patch } : prev))}
            />
          )}

          {activeTab === "analytics" && <AnalyticsTab />}
        </div>

        <aside className="sticky top-20 hidden justify-center lg:flex">
          <div className="w-[340px] overflow-hidden rounded-[2.75rem] border-[8px] border-zinc-900 bg-zinc-900 shadow-2xl dark:border-zinc-700">
            <div className="mx-auto my-2 h-1.5 w-16 rounded-full bg-zinc-700" />
            <div className="h-[620px] overflow-y-auto rounded-[2.1rem]">
              <ProfilePreview profile={draft} links={links} isPreview />
            </div>
          </div>
        </aside>
      </div>

      {mobilePreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs lg:hidden">
          <div className="relative flex w-full max-w-[320px] flex-col items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label="Close mobile preview"
              onClick={() => setMobilePreviewOpen(false)}
              className="self-end rounded-full"
            >
              <X className="size-4" />
            </Button>
            <div className="w-full overflow-hidden rounded-[2.5rem] border-[8px] border-zinc-900 bg-zinc-900 shadow-2xl">
              <div className="mx-auto my-2 h-1.5 w-16 rounded-full bg-zinc-700" />
              <div className="h-[min(560px,calc(100dvh-6.5rem))] overflow-y-auto rounded-[1.9rem]">
                <ProfilePreview profile={draft} links={links} isPreview />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
