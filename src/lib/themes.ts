import type { ButtonStyle, SocialPlatform, ThemeId } from "../../shared/schemas";

export interface ThemePreset {
  id: ThemeId;
  name: string;
  description: string;
  pageBg: string;
  textPrimary: string;
  textMuted: string;
  avatarBg: string;
  socialButton: string;
  linkButton: string;
  footerBadge: string;
  swatchBg: string;
  swatchAccent: string;
}

export const THEME_PRESETS: Record<ThemeId, ThemePreset> = {
  minimal: {
    id: "minimal",
    name: "Minimal",
    description: "Crisp warm paper with soft shadows",
    pageBg: "bg-stone-50 text-stone-900",
    textPrimary: "text-stone-950",
    textMuted: "text-stone-600",
    avatarBg: "bg-stone-900 text-stone-50 ring-2 ring-stone-200",
    socialButton:
      "bg-white text-stone-700 border border-stone-200 hover:border-stone-400 hover:text-stone-950 shadow-xs",
    linkButton:
      "bg-white text-stone-900 border border-stone-200/90 shadow-xs hover:border-stone-400 hover:-translate-y-0.5 hover:shadow-sm",
    footerBadge: "text-stone-500 hover:text-stone-900",
    swatchBg: "bg-stone-100 border-stone-300",
    swatchAccent: "bg-white border border-stone-300",
  },
  midnight: {
    id: "midnight",
    name: "Midnight",
    description: "Deep obsidian dark studio look",
    pageBg: "bg-zinc-950 text-zinc-50",
    textPrimary: "text-white",
    textMuted: "text-zinc-400",
    avatarBg: "bg-zinc-800 text-zinc-100 ring-2 ring-zinc-700",
    socialButton:
      "bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-600 hover:text-white",
    linkButton:
      "bg-zinc-900/90 text-zinc-100 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-600 hover:-translate-y-0.5",
    footerBadge: "text-zinc-500 hover:text-zinc-200",
    swatchBg: "bg-zinc-950 border-zinc-700",
    swatchAccent: "bg-zinc-800 border border-zinc-600",
  },
  emerald: {
    id: "emerald",
    name: "Emerald",
    description: "Rich forest gradient & glass cards",
    pageBg: "bg-gradient-to-b from-emerald-950 via-teal-950 to-zinc-950 text-emerald-50",
    textPrimary: "text-emerald-50",
    textMuted: "text-emerald-200/80",
    avatarBg: "bg-emerald-500/20 text-emerald-100 ring-2 ring-emerald-400/40",
    socialButton:
      "bg-emerald-900/50 text-emerald-100 border border-emerald-500/30 hover:bg-emerald-800/60 hover:border-emerald-400/60",
    linkButton:
      "bg-emerald-900/45 text-emerald-50 border border-emerald-400/25 backdrop-blur-sm hover:bg-emerald-800/60 hover:border-emerald-300/50 hover:-translate-y-0.5 shadow-sm",
    footerBadge: "text-emerald-300/70 hover:text-emerald-100",
    swatchBg: "bg-gradient-to-b from-emerald-900 to-zinc-950 border-emerald-700",
    swatchAccent: "bg-emerald-700/60 border border-emerald-400/40",
  },
  sunset: {
    id: "sunset",
    name: "Sunset",
    description: "Warm apricot, rose & sunlit glow",
    pageBg: "bg-gradient-to-br from-orange-100 via-rose-100 to-amber-50 text-rose-950",
    textPrimary: "text-rose-950",
    textMuted: "text-rose-800/80",
    avatarBg: "bg-rose-600 text-white ring-2 ring-white/80 shadow-sm",
    socialButton:
      "bg-white/80 text-rose-900 border border-rose-200/80 hover:bg-white hover:border-rose-300 shadow-xs",
    linkButton:
      "bg-white/85 text-rose-950 border border-rose-200/90 backdrop-blur-xs shadow-xs hover:bg-white hover:border-rose-300 hover:-translate-y-0.5 hover:shadow-sm",
    footerBadge: "text-rose-700/80 hover:text-rose-950",
    swatchBg: "bg-gradient-to-br from-orange-200 via-rose-200 to-amber-100 border-rose-300",
    swatchAccent: "bg-white/90 border border-rose-300",
  },
  ocean: {
    id: "ocean",
    name: "Ocean",
    description: "Deep slate & cerulean horizon",
    pageBg: "bg-gradient-to-b from-slate-950 via-blue-950 to-indigo-950 text-sky-50",
    textPrimary: "text-white",
    textMuted: "text-sky-200/80",
    avatarBg: "bg-sky-500/25 text-sky-100 ring-2 ring-sky-400/40",
    socialButton:
      "bg-sky-900/40 text-sky-100 border border-sky-400/25 hover:bg-sky-800/60 hover:border-sky-300/50",
    linkButton:
      "bg-white/10 text-white border border-sky-300/20 backdrop-blur-sm hover:bg-white/18 hover:border-sky-200/45 hover:-translate-y-0.5",
    footerBadge: "text-sky-300/70 hover:text-white",
    swatchBg: "bg-gradient-to-b from-slate-900 via-blue-900 to-indigo-950 border-blue-700",
    swatchAccent: "bg-sky-400/25 border border-sky-300/40",
  },
  brutalist: {
    id: "brutalist",
    name: "Brutalist",
    description: "Bold ink borders & hard offset shadows",
    pageBg: "bg-amber-50 text-zinc-950",
    textPrimary: "text-zinc-950",
    textMuted: "text-zinc-700",
    avatarBg: "bg-lime-300 text-zinc-950 border-2 border-zinc-950 shadow-[3px_3px_0px_0px_#09090b]",
    socialButton:
      "bg-white text-zinc-950 border-2 border-zinc-950 shadow-[2px_2px_0px_0px_#09090b] hover:bg-lime-200 active:translate-x-0.5 active:translate-y-0.5",
    linkButton:
      "bg-white text-zinc-950 border-2 border-zinc-950 font-semibold shadow-[4px_4px_0px_0px_#09090b] hover:bg-lime-200 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5",
    footerBadge: "text-zinc-700 hover:text-zinc-950 font-semibold",
    swatchBg: "bg-amber-100 border-2 border-zinc-950",
    swatchAccent: "bg-lime-300 border-2 border-zinc-950",
  },
};

export const BUTTON_STYLE_CLASSES: Record<ButtonStyle, string> = {
  rounded: "rounded-xl",
  pill: "rounded-full",
  sharp: "rounded-none",
};

export const BUTTON_STYLE_LABELS: Record<ButtonStyle, string> = {
  rounded: "Rounded",
  pill: "Pill",
  sharp: "Sharp",
};

export const SOCIAL_PLATFORM_META: Record<SocialPlatform, { label: string; placeholder: string }> =
  {
    github: { label: "GitHub", placeholder: "https://github.com/username" },
    x: { label: "X / Twitter", placeholder: "https://x.com/username" },
    instagram: { label: "Instagram", placeholder: "https://instagram.com/username" },
    youtube: { label: "YouTube", placeholder: "https://youtube.com/@channel" },
    tiktok: { label: "TikTok", placeholder: "https://tiktok.com/@username" },
    linkedin: { label: "LinkedIn", placeholder: "https://linkedin.com/in/username" },
    website: { label: "Website", placeholder: "https://yourdomain.com" },
    email: { label: "Email", placeholder: "you@example.com" },
  };

export function formatSocialHref(platform: SocialPlatform, value: string): string {
  const trimmed = value.trim();
  if (platform === "email") {
    return trimmed.startsWith("mailto:") ? trimmed : `mailto:${trimmed}`;
  }
  return trimmed;
}
