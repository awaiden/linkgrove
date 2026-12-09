import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  CheckCircle2,
  Loader2,
  Palette,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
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
import { getInitials, resizeAvatarFile } from "@/lib/avatar";
import {
  BUTTON_STYLE_LABELS,
  CUSTOM_FONT_LABELS,
  CUSTOM_THEME_STARTERS,
  THEME_PRESETS,
} from "@/lib/themes";
import { cn } from "@/lib/utils";
import {
  BUTTON_STYLES,
  CUSTOM_BG_DIRECTIONS,
  CUSTOM_BG_TYPES,
  CUSTOM_CARD_VARIANTS,
  CUSTOM_FONT_FAMILIES,
  HEX_COLOR_REGEX,
  PRESET_THEME_IDS,
  updateProfileSchema,
  validateUsernameFormat,
  type ButtonStyle,
  type CustomBgDirection,
  type CustomCardVariant,
  type CustomTheme,
  type ThemeId,
} from "../../../shared/schemas";
import type { CreatorProfile } from "./types";

interface AppearanceDraft {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  theme: ThemeId;
  customTheme: CustomTheme;
  buttonStyle: ButtonStyle;
}

const DIRECTION_LABELS: Record<CustomBgDirection, string> = {
  "to bottom right": "Diagonal ↘",
  "to bottom": "Vertical ↓",
  "to right": "Horizontal →",
  "to top right": "Upward ↗",
};

const CARD_VARIANT_LABELS: Record<CustomCardVariant, string> = {
  solid: "Solid",
  outline: "Outline",
  glass: "Glass",
  "hard-shadow": "Hard shadow",
};

interface ColorFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function HexColorField({ id, label, value, onChange }: ColorFieldProps) {
  const validHex = HEX_COLOR_REGEX.test(value.trim());

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={validHex ? value.trim() : "#0f172a"}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} color picker`}
          className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={7}
          placeholder="#0f172a"
          aria-invalid={!validHex}
          className="min-w-0 font-mono text-xs uppercase"
        />
      </div>
    </div>
  );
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

  function updateCustomThemeDraft(patch: Partial<CustomTheme>) {
    onDraftChange({
      theme: "custom",
      customTheme: {
        ...draft.customTheme,
        ...patch,
      },
    });
  }

  function handleSaveCustomTheme(customThemeOverride?: CustomTheme) {
    const candidate = customThemeOverride ?? draft.customTheme;
    updateProfile.mutate(
      {
        theme: "custom",
        customTheme: candidate,
      },
      {
        onSuccess: () => toast.success("Custom theme saved"),
      },
    );
  }

  const colorFields: Array<{
    key:
      | "bgColor"
      | "bgColorSecondary"
      | "textColor"
      | "cardBgColor"
      | "cardTextColor"
      | "cardBorderColor";
    label: string;
  }> = [
    {
      key: "bgColor",
      label: draft.customTheme.bgType === "gradient" ? "Background start" : "Background",
    },
    ...(draft.customTheme.bgType === "gradient"
      ? [{ key: "bgColorSecondary" as const, label: "Background end" }]
      : []),
    { key: "textColor", label: "Page text" },
    { key: "cardBgColor", label: "Card surface" },
    { key: "cardTextColor", label: "Card text" },
    { key: "cardBorderColor", label: "Border & accent" },
  ];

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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Palette className="size-4 text-primary" />
              Custom theme creator
            </CardTitle>
            {draft.theme === "custom" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                <Sparkles className="size-3" />
                Active
              </span>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={updateProfile.isPending}
                onClick={() => {
                  onDraftChange({ theme: "custom" });
                  handleSaveCustomTheme();
                }}
              >
                Use custom
              </Button>
            )}
          </div>
          <CardDescription>
            Craft your own background gradient, colors, card style, and typography.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground">Starter palettes</Label>
            <div className="flex flex-wrap gap-2">
              {CUSTOM_THEME_STARTERS.map((starter) => (
                <button
                  key={starter.name}
                  type="button"
                  onClick={() =>
                    onDraftChange({
                      theme: "custom",
                      customTheme: { ...starter.theme },
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium transition hover:border-foreground/40"
                >
                  <span
                    className="size-3 rounded-full border border-black/15"
                    style={{
                      background:
                        starter.theme.bgType === "gradient"
                          ? `linear-gradient(${starter.theme.bgDirection}, ${starter.theme.bgColor}, ${starter.theme.bgColorSecondary})`
                          : starter.theme.bgColor,
                    }}
                  />
                  {starter.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Background mode</Label>
              <div className="grid grid-cols-2 gap-2">
                {CUSTOM_BG_TYPES.map((bgType) => {
                  const active = draft.customTheme.bgType === bgType;
                  return (
                    <button
                      key={bgType}
                      type="button"
                      onClick={() => updateCustomThemeDraft({ bgType })}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-xs font-medium capitalize transition",
                        active
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:border-foreground/30",
                      )}
                    >
                      {bgType}
                    </button>
                  );
                })}
              </div>
            </div>

            {draft.customTheme.bgType === "gradient" && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Gradient direction</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CUSTOM_BG_DIRECTIONS.map((direction) => {
                    const active = draft.customTheme.bgDirection === direction;
                    return (
                      <button
                        key={direction}
                        type="button"
                        onClick={() => updateCustomThemeDraft({ bgDirection: direction })}
                        className={cn(
                          "rounded-lg border px-2.5 py-2 text-xs font-medium transition",
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:border-foreground/30",
                        )}
                      >
                        {DIRECTION_LABELS[direction]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {colorFields.map((field) => (
              <HexColorField
                key={field.key}
                id={`custom-${field.key}`}
                label={field.label}
                value={draft.customTheme[field.key]}
                onChange={(val) => updateCustomThemeDraft({ [field.key]: val })}
              />
            ))}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Card style</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CUSTOM_CARD_VARIANTS.map((variant) => {
                const active = draft.customTheme.cardVariant === variant;
                return (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => updateCustomThemeDraft({ cardVariant: variant })}
                    className={cn(
                      "rounded-lg border px-2.5 py-2 text-xs font-medium transition",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-foreground/30",
                    )}
                  >
                    {CARD_VARIANT_LABELS[variant]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Typography</Label>
            <div className="grid grid-cols-3 gap-2">
              {CUSTOM_FONT_FAMILIES.map((font) => {
                const active = draft.customTheme.fontFamily === font;
                return (
                  <button
                    key={font}
                    type="button"
                    onClick={() => updateCustomThemeDraft({ fontFamily: font })}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-xs font-medium transition",
                      font === "serif" ? "font-serif" : font === "mono" ? "font-mono" : "font-sans",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-foreground/30",
                    )}
                  >
                    {CUSTOM_FONT_LABELS[font]}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Changes update your phone preview immediately. Save to publish live.
          </p>
          <Button
            type="button"
            disabled={updateProfile.isPending}
            onClick={() => handleSaveCustomTheme()}
          >
            {updateProfile.isPending ? "Saving..." : "Save custom theme"}
          </Button>
        </CardFooter>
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Palette className="size-4 text-primary" />
              Custom theme creator
            </CardTitle>
            {draft.theme === "custom" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                <Sparkles className="size-3" />
                Active
              </span>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={updateProfile.isPending}
                onClick={() => {
                  onDraftChange({ theme: "custom" });
                  handleSaveCustomTheme();
                }}
              >
                Use custom
              </Button>
            )}
          </div>
          <CardDescription>
            Craft your own background gradient, colors, card style, and typography.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground">Starter palettes</Label>
            <div className="flex flex-wrap gap-2">
              {CUSTOM_THEME_STARTERS.map((starter) => (
                <button
                  key={starter.name}
                  type="button"
                  onClick={() =>
                    onDraftChange({
                      theme: "custom",
                      customTheme: { ...starter.theme },
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium transition hover:border-foreground/40"
                >
                  <span
                    className="size-3 rounded-full border border-black/15"
                    style={{
                      background:
                        starter.theme.bgType === "gradient"
                          ? `linear-gradient(${starter.theme.bgDirection}, ${starter.theme.bgColor}, ${starter.theme.bgColorSecondary})`
                          : starter.theme.bgColor,
                    }}
                  />
                  {starter.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Background mode</Label>
              <div className="grid grid-cols-2 gap-2">
                {CUSTOM_BG_TYPES.map((bgType) => {
                  const active = draft.customTheme.bgType === bgType;
                  return (
                    <button
                      key={bgType}
                      type="button"
                      onClick={() => updateCustomThemeDraft({ bgType })}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-xs font-medium capitalize transition",
                        active
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:border-foreground/30",
                      )}
                    >
                      {bgType}
                    </button>
                  );
                })}
              </div>
            </div>

            {draft.customTheme.bgType === "gradient" && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Gradient direction</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CUSTOM_BG_DIRECTIONS.map((direction) => {
                    const active = draft.customTheme.bgDirection === direction;
                    return (
                      <button
                        key={direction}
                        type="button"
                        onClick={() => updateCustomThemeDraft({ bgDirection: direction })}
                        className={cn(
                          "rounded-lg border px-2.5 py-2 text-xs font-medium transition",
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:border-foreground/30",
                        )}
                      >
                        {DIRECTION_LABELS[direction]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {colorFields.map((field) => (
              <HexColorField
                key={field.key}
                id={`custom-${field.key}`}
                label={field.label}
                value={draft.customTheme[field.key]}
                onChange={(val) => updateCustomThemeDraft({ [field.key]: val })}
              />
            ))}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Card style</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CUSTOM_CARD_VARIANTS.map((variant) => {
                const active = draft.customTheme.cardVariant === variant;
                return (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => updateCustomThemeDraft({ cardVariant: variant })}
                    className={cn(
                      "rounded-lg border px-2.5 py-2 text-xs font-medium transition",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-foreground/30",
                    )}
                  >
                    {CARD_VARIANT_LABELS[variant]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Typography</Label>
            <div className="grid grid-cols-3 gap-2">
              {CUSTOM_FONT_FAMILIES.map((font) => {
                const active = draft.customTheme.fontFamily === font;
                return (
                  <button
                    key={font}
                    type="button"
                    onClick={() => updateCustomThemeDraft({ fontFamily: font })}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-xs font-medium transition",
                      font === "serif" ? "font-serif" : font === "mono" ? "font-mono" : "font-sans",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-foreground/30",
                    )}
                  >
                    {CUSTOM_FONT_LABELS[font]}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Changes update your phone preview immediately. Save to publish live.
          </p>
          <Button
            type="button"
            disabled={updateProfile.isPending}
            onClick={() => handleSaveCustomTheme()}
          >
            {updateProfile.isPending ? "Saving..." : "Save custom theme"}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Theme presets</CardTitle>
          <CardDescription>Pick from 12 curated visual moods for your public page.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PRESET_THEME_IDS.map((themeId) => {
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Palette className="size-4 text-primary" />
              Custom theme creator
            </CardTitle>
            {draft.theme === "custom" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                <Sparkles className="size-3" />
                Active
              </span>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={updateProfile.isPending}
                onClick={() => {
                  onDraftChange({ theme: "custom" });
                  handleSaveCustomTheme();
                }}
              >
                Use custom
              </Button>
            )}
          </div>
          <CardDescription>
            Craft your own background gradient, colors, card style, and typography.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground">Starter palettes</Label>
            <div className="flex flex-wrap gap-2">
              {CUSTOM_THEME_STARTERS.map((starter) => (
                <button
                  key={starter.name}
                  type="button"
                  onClick={() =>
                    onDraftChange({
                      theme: "custom",
                      customTheme: { ...starter.theme },
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium transition hover:border-foreground/40"
                >
                  <span
                    className="size-3 rounded-full border border-black/15"
                    style={{
                      background:
                        starter.theme.bgType === "gradient"
                          ? `linear-gradient(${starter.theme.bgDirection}, ${starter.theme.bgColor}, ${starter.theme.bgColorSecondary})`
                          : starter.theme.bgColor,
                    }}
                  />
                  {starter.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Background mode</Label>
              <div className="grid grid-cols-2 gap-2">
                {CUSTOM_BG_TYPES.map((bgType) => {
                  const active = draft.customTheme.bgType === bgType;
                  return (
                    <button
                      key={bgType}
                      type="button"
                      onClick={() => updateCustomThemeDraft({ bgType })}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-xs font-medium capitalize transition",
                        active
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:border-foreground/30",
                      )}
                    >
                      {bgType}
                    </button>
                  );
                })}
              </div>
            </div>

            {draft.customTheme.bgType === "gradient" && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Gradient direction</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CUSTOM_BG_DIRECTIONS.map((direction) => {
                    const active = draft.customTheme.bgDirection === direction;
                    return (
                      <button
                        key={direction}
                        type="button"
                        onClick={() => updateCustomThemeDraft({ bgDirection: direction })}
                        className={cn(
                          "rounded-lg border px-2.5 py-2 text-xs font-medium transition",
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:border-foreground/30",
                        )}
                      >
                        {DIRECTION_LABELS[direction]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {colorFields.map((field) => (
              <HexColorField
                key={field.key}
                id={`custom-${field.key}`}
                label={field.label}
                value={draft.customTheme[field.key]}
                onChange={(val) => updateCustomThemeDraft({ [field.key]: val })}
              />
            ))}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Card style</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CUSTOM_CARD_VARIANTS.map((variant) => {
                const active = draft.customTheme.cardVariant === variant;
                return (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => updateCustomThemeDraft({ cardVariant: variant })}
                    className={cn(
                      "rounded-lg border px-2.5 py-2 text-xs font-medium transition",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-foreground/30",
                    )}
                  >
                    {CARD_VARIANT_LABELS[variant]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Typography</Label>
            <div className="grid grid-cols-3 gap-2">
              {CUSTOM_FONT_FAMILIES.map((font) => {
                const active = draft.customTheme.fontFamily === font;
                return (
                  <button
                    key={font}
                    type="button"
                    onClick={() => updateCustomThemeDraft({ fontFamily: font })}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-xs font-medium transition",
                      font === "serif" ? "font-serif" : font === "mono" ? "font-mono" : "font-sans",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-foreground/30",
                    )}
                  >
                    {CUSTOM_FONT_LABELS[font]}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Changes update your phone preview immediately. Save to publish live.
          </p>
          <Button
            type="button"
            disabled={updateProfile.isPending}
            onClick={() => handleSaveCustomTheme()}
          >
            {updateProfile.isPending ? "Saving..." : "Save custom theme"}
          </Button>
        </CardFooter>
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
