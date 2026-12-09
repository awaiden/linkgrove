import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  MousePointerClick,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { SOCIAL_PLATFORM_META } from "@/lib/themes";
import { cn } from "@/lib/utils";
import {
  SOCIAL_PLATFORMS,
  createLinkSchema,
  normalizeUrlInput,
  socialsSchema,
  updateLinkSchema,
  type SocialPlatform,
  type Socials,
} from "../../../shared/schemas";
import type { CreatorLink, ProfilePayload } from "./types";

interface LinksTabProps {
  links: CreatorLink[];
  savedSocials: Socials;
  onSocialsDraftChange: (socials: Socials) => void;
}

export function LinksTab({ links, savedSocials, onSocialsDraftChange }: LinksTabProps) {
  const queryClient = useQueryClient();

  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editUrl, setEditUrl] = useState("");

  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);

  const [socialInputs, setSocialInputs] = useState<Record<SocialPlatform, string>>(() => {
    const initial = {} as Record<SocialPlatform, string>;
    for (const platform of SOCIAL_PLATFORMS) {
      initial[platform] = savedSocials[platform] ?? "";
    }
    return initial;
  });

  useEffect(() => {
    const next = {} as Record<SocialPlatform, string>;
    for (const platform of SOCIAL_PLATFORMS) {
      next[platform] = savedSocials[platform] ?? "";
    }
    setSocialInputs(next);
  }, [savedSocials]);

  const createLink = useMutation({
    mutationFn: async (input: { title: string; url: string }) => {
      const normalizedUrl = normalizeUrlInput(input.url);
      const parsed = createLinkSchema.safeParse({
        title: input.title,
        url: normalizedUrl,
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Invalid link");
      }
      const res = await api.api.links.$post({ json: parsed.data });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? "Failed to add link");
      }
      return res.json();
    },
    onSuccess: () => {
      setNewTitle("");
      setNewUrl("");
      toast.success("Link added");
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to add link");
    },
  });

  const updateLink = useMutation({
    mutationFn: async (input: { id: number; title?: string; url?: string; isActive?: boolean }) => {
      const payload: { title?: string; url?: string; isActive?: boolean } = {};
      if (input.title !== undefined) payload.title = input.title;
      if (input.url !== undefined) payload.url = normalizeUrlInput(input.url);
      if (input.isActive !== undefined) payload.isActive = input.isActive;

      const parsed = updateLinkSchema.safeParse(payload);
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Invalid link updates");
      }
      const res = await api.api.links[":id"].$patch({
        param: { id: String(input.id) },
        json: parsed.data,
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? "Failed to update link");
      }
      return res.json();
    },
    onSuccess: () => {
      setEditingId(null);
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to update link");
    },
  });

  const deleteLink = useMutation({
    mutationFn: async (id: number) => {
      const res = await api.api.links[":id"].$delete({ param: { id: String(id) } });
      if (!res.ok) {
        throw new Error("Failed to delete link");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Link deleted");
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: () => {
      toast.error("Could not delete link");
    },
  });

  const reorderLinks = useMutation({
    mutationFn: async (orderedIds: number[]) => {
      const res = await api.api.links.reorder.$patch({ json: { orderedIds } });
      if (!res.ok) {
        throw new Error("Failed to reorder links");
      }
      return res.json();
    },
    onMutate: async (orderedIds) => {
      await queryClient.cancelQueries({ queryKey: ["profile"] });
      const previous = queryClient.getQueryData<ProfilePayload>(["profile"]);
      if (previous?.profile) {
        const byId = new Map(previous.links.map((item) => [item.id, item]));
        const reordered = orderedIds
          .map((id, idx) => {
            const item = byId.get(id);
            return item ? { ...item, sortOrder: idx } : null;
          })
          .filter((item): item is CreatorLink => item !== null);
        queryClient.setQueryData<ProfilePayload>(["profile"], {
          ...previous,
          links: reordered,
        });
      }
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["profile"], context.previous);
      }
      toast.error("Failed to save link order");
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });

  const saveSocials = useMutation({
    mutationFn: async (rawSocials: Record<SocialPlatform, string>) => {
      const normalizedPayload: Record<string, string> = {};
      for (const platform of SOCIAL_PLATFORMS) {
        const val = rawSocials[platform].trim();
        if (!val) {
          normalizedPayload[platform] = "";
        } else if (platform === "email") {
          normalizedPayload[platform] = val;
        } else {
          normalizedPayload[platform] = normalizeUrlInput(val);
        }
      }

      const parsed = socialsSchema.safeParse(normalizedPayload);
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Invalid social link");
      }

      const res = await api.api.profile.$patch({
        json: { socials: parsed.data },
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? "Failed to update social icons");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Social icons updated");
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not save social icons");
    },
  });

  function startEdit(link: CreatorLink) {
    setEditingId(link.id);
    setEditTitle(link.title);
    setEditUrl(link.url);
  }

  function applyMove(fromIndex: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= links.length || fromIndex === toIndex) return;
    const copy = [...links];
    const [moved] = copy.splice(fromIndex, 1);
    if (!moved) return;
    copy.splice(toIndex, 0, moved);
    reorderLinks.mutate(copy.map((item) => item.id));
  }

  function handleDrop(targetId: number) {
    if (draggedId === null || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const fromIndex = links.findIndex((item) => item.id === draggedId);
    const toIndex = links.findIndex((item) => item.id === targetId);
    setDraggedId(null);
    setDragOverId(null);
    applyMove(fromIndex, toIndex);
  }

  function handleSocialChange(platform: SocialPlatform, value: string) {
    const updated = { ...socialInputs, [platform]: value };
    setSocialInputs(updated);
    const previewSocials: Socials = {};
    for (const p of SOCIAL_PLATFORMS) {
      const v = updated[p].trim();
      if (v) previewSocials[p] = v;
    }
    onSocialsDraftChange(previewSocials);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add link</CardTitle>
          <CardDescription>Publish an outbound link to your public page.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createLink.mutate({ title: newTitle, url: newUrl });
            }}
            className="grid gap-3 sm:grid-cols-[1fr_1.2fr_auto]"
          >
            <Input
              placeholder="Title (e.g. Portfolio)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              maxLength={100}
              required
            />
            <Input
              placeholder="https://example.com"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              required
            />
            <Button type="submit" disabled={createLink.isPending}>
              <Plus className="size-4" />
              {createLink.isPending ? "Adding..." : "Add link"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your links</CardTitle>
          <CardDescription>
            Drag cards or use the arrows to reorder. Toggle visibility anytime.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {links.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              No links yet. Add your first link above and watch it appear in your live preview.
            </div>
          ) : (
            links.map((link, index) => {
              const isEditing = editingId === link.id;
              return (
                <div
                  key={link.id}
                  draggable={!isEditing}
                  onDragStart={() => setDraggedId(link.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverId !== link.id) setDragOverId(link.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === link.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDrop(link.id);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={cn(
                    "rounded-xl border border-border bg-card p-3.5 transition-all",
                    draggedId === link.id && "opacity-50",
                    dragOverId === link.id &&
                      draggedId !== link.id &&
                      "border-primary ring-2 ring-primary/30",
                    !link.isActive && "bg-muted/40 opacity-80",
                  )}
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        updateLink.mutate({ id: link.id, title: editTitle, url: editUrl });
                      }}
                      className="space-y-3"
                    >
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Title</Label>
                          <Input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            maxLength={100}
                            required
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">URL</Label>
                          <Input
                            value={editUrl}
                            onChange={(e) => setEditUrl(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingId(null)}
                        >
                          <X className="size-3.5" />
                          Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={updateLink.isPending}>
                          <Check className="size-3.5" />
                          Save
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
                        <div
                          className="mt-0.5 flex shrink-0 cursor-grab items-center text-muted-foreground active:cursor-grabbing sm:mt-0"
                          title="Drag to reorder"
                        >
                          <GripVertical className="size-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold">{link.title}</p>
                            <Badge
                              variant="outline"
                              className="hidden shrink-0 gap-1 whitespace-nowrap text-[11px] sm:inline-flex"
                            >
                              <MousePointerClick className="size-3" />
                              {link.clickCount} {link.clickCount === 1 ? "click" : "clicks"}
                            </Badge>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {link.url}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
                        <Badge
                          variant="outline"
                          className="shrink-0 gap-1 whitespace-nowrap text-[11px] sm:hidden"
                        >
                          <MousePointerClick className="size-3" />
                          {link.clickCount} {link.clickCount === 1 ? "click" : "clicks"}
                        </Badge>

                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Move link up"
                            disabled={index === 0 || reorderLinks.isPending}
                            onClick={() => applyMove(index, index - 1)}
                          >
                            <ArrowUp className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Move link down"
                            disabled={index === links.length - 1 || reorderLinks.isPending}
                            onClick={() => applyMove(index, index + 1)}
                          >
                            <ArrowDown className="size-3.5" />
                          </Button>
                          <Switch
                            checked={link.isActive}
                            aria-label={`Toggle ${link.title}`}
                            onCheckedChange={(checked) =>
                              updateLink.mutate({ id: link.id, isActive: checked })
                            }
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${link.title}`}
                            onClick={() => startEdit(link)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Delete ${link.title}`}
                            onClick={() => deleteLink.mutate(link.id)}
                          >
                            <Trash2 className="size-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Social icons row</CardTitle>
          <CardDescription>
            Optional compact icon buttons displayed right under your bio. Leave any blank to hide.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveSocials.mutate(socialInputs);
            }}
            className="space-y-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {SOCIAL_PLATFORMS.map((platform) => (
                <div key={platform} className="space-y-1.5">
                  <Label htmlFor={`social-${platform}`} className="text-xs">
                    {SOCIAL_PLATFORM_META[platform].label}
                  </Label>
                  <Input
                    id={`social-${platform}`}
                    placeholder={SOCIAL_PLATFORM_META[platform].placeholder}
                    value={socialInputs[platform]}
                    onChange={(e) => handleSocialChange(platform, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={saveSocials.isPending}>
                {saveSocials.isPending ? "Saving..." : "Save social icons"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
