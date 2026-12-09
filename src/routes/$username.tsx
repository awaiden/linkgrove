import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { ProfilePreview, type PreviewLinkItem } from "@/components/profile-preview";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { validateUsernameFormat } from "../../shared/schemas";

export const Route = createFileRoute("/$username")({
  component: PublicProfilePage,
});

function PublicProfilePage() {
  const { username } = Route.useParams();
  const normalizedUsername = username.trim().toLowerCase();
  const { data: session } = useSession();
  const trackedUsernameRef = useRef<string | null>(null);

  const profileQuery = useQuery({
    queryKey: ["public-profile", normalizedUsername],
    retry: false,
    queryFn: async () => {
      const res = await api.api.public.profiles[":username"].$get({
        param: { username: normalizedUsername },
      });
      if (res.status === 404) {
        return null;
      }
      if (!res.ok) {
        throw new Error("Failed to load profile");
      }
      return res.json();
    },
  });

  useEffect(() => {
    const profileUsername = profileQuery.data?.profile.username;
    if (!profileUsername || trackedUsernameRef.current === profileUsername) {
      return;
    }

    trackedUsernameRef.current = profileUsername;
    void fetch(`/api/public/profiles/${encodeURIComponent(profileUsername)}/view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ referrer: document.referrer || undefined }),
      keepalive: true,
    }).catch(() => {});
  }, [profileQuery.data?.profile.username]);

  function handleLinkClick(link: PreviewLinkItem) {
    const profileUsername = profileQuery.data?.profile.username;
    if (!profileUsername) return;

    void fetch(
      `/api/public/profiles/${encodeURIComponent(profileUsername)}/links/${link.id}/click`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referrer: document.referrer || undefined }),
        keepalive: true,
      },
    ).catch(() => {});
  }

  if (profileQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md animate-pulse space-y-5 text-center">
          <div className="mx-auto size-24 rounded-full bg-muted" />
          <div className="mx-auto h-6 w-44 rounded-md bg-muted" />
          <div className="mx-auto h-4 w-64 rounded-md bg-muted" />
          <div className="space-y-3 pt-4">
            <div className="h-14 rounded-xl bg-muted" />
            <div className="h-14 rounded-xl bg-muted" />
            <div className="h-14 rounded-xl bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (profileQuery.isError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Something went wrong</CardTitle>
            <CardDescription>Could not load this Linkgrove page right now.</CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button variant="outline" onClick={() => void profileQuery.refetch()}>
              Try again
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (!profileQuery.data) {
    const validHandle = validateUsernameFormat(normalizedUsername);

    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto mb-2 inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="size-5" />
            </div>
            <CardTitle>@{normalizedUsername} is not live yet</CardTitle>
            <CardDescription>
              {validHandle.valid
                ? "This handle hasn't been claimed yet. You can make it yours right now."
                : "We couldn't find a Linkgrove page at this address."}
            </CardDescription>
          </CardHeader>
          <CardContent />
          <CardFooter className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {validHandle.valid && (
              <Link to="/sign-up" search={{ username: validHandle.normalized }}>
                <Button>
                  Claim @{validHandle.normalized}
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
            )}
            <Link to="/">
              <Button variant="outline">Back to Linkgrove</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const { profile, links } = profileQuery.data;

  return (
    <ProfilePreview
      profile={profile}
      links={links}
      isOwner={session?.user.id === profile.userId}
      onLinkClick={handleLinkClick}
    />
  );
}
