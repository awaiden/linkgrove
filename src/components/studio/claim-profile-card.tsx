import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Sparkles, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { claimProfileSchema, validateUsernameFormat } from "../../../shared/schemas";

interface ClaimProfileCardProps {
  defaultDisplayName: string;
}

type AvailabilityState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available"; normalized: string }
  | { status: "unavailable"; reason: string };

export function ClaimProfileCard({ defaultDisplayName }: ClaimProfileCardProps) {
  const queryClient = useQueryClient();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [bio, setBio] = useState("");
  const [availability, setAvailability] = useState<AvailabilityState>({ status: "idle" });

  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed) {
      setAvailability({ status: "idle" });
      return;
    }

    const format = validateUsernameFormat(trimmed);
    if (!format.valid) {
      setAvailability({ status: "unavailable", reason: format.reason ?? "Invalid handle" });
      return;
    }

    let cancelled = false;
    setAvailability({ status: "checking" });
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
            setAvailability({ status: "available", normalized: data.normalized });
          } else {
            setAvailability({
              status: "unavailable",
              reason: data.reason ?? "Username is already taken",
            });
          }
        } catch {
          if (!cancelled) setAvailability({ status: "idle" });
        }
      })();
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username]);

  const claimMutation = useMutation({
    mutationFn: async () => {
      const parsed = claimProfileSchema.safeParse({
        username,
        displayName: displayName.trim() || undefined,
        bio: bio.trim(),
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Invalid profile details");
      }
      const res = await api.api.profile.claim.$post({
        json: parsed.data,
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? "Could not claim handle");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Handle claimed! Your page is live.");
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to claim handle");
    },
  });

  return (
    <div className="mx-auto max-w-lg py-6">
      <Card>
        <CardHeader>
          <div className="mb-1 inline-flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Sparkles className="size-4" />
          </div>
          <CardTitle>Claim your Linkgrove handle</CardTitle>
          <CardDescription>
            Choose your unique public URL to unlock your Linkgrove Studio.
          </CardDescription>
        </CardHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            claimMutation.mutate();
          }}
        >
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="claim-username">Handle</Label>
              <div className="flex items-center rounded-lg border border-input bg-transparent focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
                <span className="shrink-0 border-r border-border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground select-none">
                  linkgrove/
                </span>
                <input
                  id="claim-username"
                  type="text"
                  placeholder="yourname"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""))}
                  required
                  minLength={3}
                  maxLength={30}
                  className="h-9 w-full min-w-0 bg-transparent px-2.5 py-1 text-base outline-none placeholder:text-muted-foreground md:text-sm"
                />
              </div>
              {availability.status === "checking" && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  Checking availability...
                </p>
              )}
              {availability.status === "available" && (
                <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" />/{availability.normalized} is available
                </p>
              )}
              {availability.status === "unavailable" && (
                <p className="flex items-center gap-1.5 text-xs text-destructive">
                  <XCircle className="size-3.5" />
                  {availability.reason}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="claim-display-name">Display name</Label>
              <Input
                id="claim-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={60}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="claim-bio">Short bio (optional)</Label>
              <Textarea
                id="claim-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={160}
                placeholder="Builder, creator, designer..."
              />
            </div>
          </CardContent>
          <CardFooter className="pt-4">
            <Button
              type="submit"
              className="w-full"
              disabled={claimMutation.isPending || availability.status === "unavailable"}
            >
              {claimMutation.isPending ? "Claiming handle..." : "Claim handle & enter Studio"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
