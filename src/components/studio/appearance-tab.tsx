import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, CheckCircle2, Loader2, Trash2, Upload, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { getInitials, resizeAvatarFile } from "@/lib/avatar";
import { BUTTON_STYLE_LABELS, THEME_PRESETS } from "@/lib/themes";
import { cn } from "@/lib/utils";
import {
  BUTTON_STYLES,
  THEME_IDS,
  updateProfileSchema,
  validateUsernameFormat,
  type ButtonStyle,
  type ThemeId,
} from "../../../shared/schemas";
import type { CreatorProfile } from "./types";

interface AppearanceDraft {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  theme: ThemeId;
  buttonStyle: ButtonStyle;
}

interface AppearanceTabProps {
  profile: CreatorProfile;
  draft: AppearanceDraft;
  onDraftChange: (patch: Partial<AppearanceDraft>) => void;
}

type HandleAvailability =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available"; normalized: string }
  | { status: "unavailable"; reason: string };

export function AppearanceTab({ profile, draft, onDraftChange }: AppearanceTabProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrlInput, setAvatarUrlInput] = useState(
    profile.avatarUrl && !profile.avatarUrl.startsWith("data:") ? profile.avatarUrl : "",
  );
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [handleStatus, setHandleStatus] = useState<HandleAvailability>({ status: "idle" });

  useEffect(() => {
    setAvatarUrlInput(
      profile.avatarUrl && !profile.avatarUrl.startsWith("data:") ? profile.avatarUrl : "",
    );
  }, [profile.avatarUrl]);

  useEffect(() => {
    const normalized = draft.username.trim().toLowerCase();
    if (!normalized || normalized === profile.username) {
      setHandleStatus({ status: "idle" });
      return;
    }

    const format = validateUsernameFormat(normalized);
    if (!format.valid) {
      setHandleStatus({ status: "unavailable", reason: format.reason ?? "Invalid handle" });
      return;
    }

    let cancelled = false;
    setHandleStatus({ status: "checking" });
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
            setHandleStatus({ status: "available", normalized: data.normalized });
          } else {
            setHandleStatus({
              status: "unavailable",
              reason: data.reason ?? "Username is already taken",
            });
          }
        } catch {
          if (!cancelled) setHandleStatus({ status: "idle" });
        }
      })();
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [draft.username, profile.username]);

  const updateProfile = useMutation({
    mutationFn: async (patch: Record<string, unknown>) => {
      const parsed = updateProfileSchema.safeParse(patch);
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Invalid profile update");
      }
      const res = await api.api.profile.$patch({ json: parsed.data });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? "Failed to update profile");
      }
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["public-profile"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not update profile");
    },
  });

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const dataUrl = await resizeAvatarFile(file);
      onDraftChange({ avatarUrl: dataUrl });
      await updateProfile.mutateAsync({ avatarUrl: dataUrl });
      toast.success("Avatar updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not process image");
    } finally {
      setUploadingAvatar(false);
    }
  }

  function handleSaveIdentity(e: React.FormEvent) {
    e.preventDefault();
    const payload: { username?: string; displayName: string; bio: string } = {
      displayName: draft.displayName.trim(),
      bio: draft.bio.trim(),
    };
    const nextHandle = draft.username.trim().toLowerCase();
    if (nextHandle !== profile.username) {
      payload.username = nextHandle;
    }

    updateProfile.mutate(payload, {
      onSuccess: () => toast.success("Profile details saved"),
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Avatar</CardTitle>
          <CardDescription>
            Upload a photo (automatically cropped &amp; resized) or link an external image URL.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            {draft.avatarUrl ? (
              <img
                src={draft.avatarUrl}
                alt="Avatar preview"
                className="size-16 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="flex size-16 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                {getInitials(draft.displayName || draft.username)}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleFileSelect(e)}
              />
              <Button
                type="button"
                variant="outline"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="size-4" />
                {uploadingAvatar ? "Processing..." : "Upload image"}
              </Button>
              {draft.avatarUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={updateProfile.isPending}
                  onClick={() => {
                    onDraftChange({ avatarUrl: null });
                    setAvatarUrlInput("");
                    updateProfile.mutate(
                      { avatarUrl: null },
                      { onSuccess: () => toast.success("Avatar removed") },
                    );
                  }}
                >
                  <Trash2 className="size-4 text-destructive" />
                  Remove
                </Button>
              )}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = avatarUrlInput.trim();
              if (!trimmed) return;
              onDraftChange({ avatarUrl: trimmed });
              updateProfile.mutate(
                { avatarUrl: trimmed },
                { onSuccess: () => toast.success("Avatar URL saved") },
              );
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <Input
              placeholder="https://example.com/avatar.jpg"
              value={avatarUrlInput}
              onChange={(e) => setAvatarUrlInput(e.target.value)}
            />
            <Button
              type="submit"
              variant="secondary"
              className="shrink-0"
              disabled={updateProfile.isPending}
            >
              Apply URL
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
          <CardDescription>Customize your name, short bio, and public handle.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveIdentity} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="studio-display-name">Display name</Label>
              <Input
                id="studio-display-name"
                value={draft.displayName}
                onChange={(e) => onDraftChange({ displayName: e.target.value })}
                maxLength={60}
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="studio-bio">Bio</Label>
                <span className="text-xs text-muted-foreground">{draft.bio.length}/160</span>
              </div>
              <Textarea
                id="studio-bio"
                value={draft.bio}
                onChange={(e) => onDraftChange({ bio: e.target.value })}
                maxLength={160}
                placeholder="Tell visitors who you are and what you build..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="studio-handle">Public handle</Label>
              <div className="flex items-center rounded-lg border border-input bg-transparent focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
                <span className="shrink-0 border-r border-border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground select-none">
                  linkgrove/
                </span>
                <input
                  id="studio-handle"
                  type="text"
                  value={draft.username}
                  onChange={(e) =>
                    onDraftChange({ username: e.target.value.toLowerCase().replace(/\s+/g, "") })
                  }
                  minLength={3}
                  maxLength={30}
                  required
                  className="h-9 w-full min-w-0 bg-transparent px-2.5 py-1 text-base outline-none md:text-sm"
                />
              </div>
              {handleStatus.status === "checking" && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  Checking availability...
                </p>
              )}
              {handleStatus.status === "available" && (
                <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" />/{handleStatus.normalized} is available
                </p>
              )}
              {handleStatus.status === "unavailable" && (
                <p className="flex items-center gap-1.5 text-xs text-destructive">
                  <XCircle className="size-3.5" />
                  {handleStatus.reason}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={updateProfile.isPending || handleStatus.status === "unavailable"}
              >
                {updateProfile.isPending ? "Saving..." : "Save profile"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Theme presets</CardTitle>
          <CardDescription>Pick the visual mood for your public page.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_IDS.map((themeId) => {
            const preset = THEME_PRESETS[themeId];
            const selected = draft.theme === themeId;
            return (
              <button
                key={themeId}
                type="button"
                onClick={() => {
                  onDraftChange({ theme: themeId });
                  updateProfile.mutate(
                    { theme: themeId },
                    { onSuccess: () => toast.success(`Applied ${preset.name} theme`) },
                  );
                }}
                className={cn(
                  "group relative flex flex-col rounded-xl border p-2.5 text-left transition-all",
                  selected
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:border-foreground/30",
                )}
              >
                <div
                  className={cn(
                    "flex h-20 w-full flex-col items-center justify-center gap-1.5 rounded-lg border p-2.5",
                    preset.swatchBg,
                  )}
                >
                  <div className={cn("h-2.5 w-3/4 rounded-full", preset.swatchAccent)} />
                  <div className={cn("h-2.5 w-3/4 rounded-full", preset.swatchAccent)} />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{preset.name}</p>
                    <p className="text-[11px] text-muted-foreground">{preset.description}</p>
                  </div>
                  {selected && (
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Button shape</CardTitle>
          <CardDescription>Choose how your link cards are shaped.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-3">
          {BUTTON_STYLES.map((style) => {
            const selected = draft.buttonStyle === style;
            const radiusClass =
              style === "pill" ? "rounded-full" : style === "sharp" ? "rounded-none" : "rounded-xl";
            return (
              <button
                key={style}
                type="button"
                onClick={() => {
                  onDraftChange({ buttonStyle: style });
                  updateProfile.mutate(
                    { buttonStyle: style },
                    {
                      onSuccess: () => toast.success(`Button shape: ${BUTTON_STYLE_LABELS[style]}`),
                    },
                  );
                }}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border p-3 transition-all",
                  selected
                    ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                    : "border-border hover:border-foreground/30",
                )}
              >
                <div
                  className={cn(
                    "h-7 w-full border-2 border-foreground/70 bg-background",
                    radiusClass,
                  )}
                />
                <span className="text-xs font-medium">{BUTTON_STYLE_LABELS[style]}</span>
              </button>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
