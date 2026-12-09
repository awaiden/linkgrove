import type { CSSProperties } from "react";
import {
  DEFAULT_CUSTOM_THEME,
  HEX_COLOR_REGEX,
  type ButtonStyle,
  type CustomFontFamily,
  type CustomTheme,
  type PresetThemeId,
  type SocialPlatform,
} from "../../shared/schemas";

export interface ThemePreset {
  id: PresetThemeId;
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

export const THEME_PRESETS: Record<PresetThemeId, ThemePreset> = {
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
  lavender: {
    id: "lavender",
    name: "Lavender",
    description: "Soft violet pastel & airy cards",
    pageBg: "bg-gradient-to-br from-violet-100 via-fuchsia-50 to-indigo-100 text-violet-950",
    textPrimary: "text-violet-950",
    textMuted: "text-violet-700/80",
    avatarBg: "bg-violet-600 text-white ring-2 ring-white/90 shadow-xs",
    socialButton:
      "bg-white/80 text-violet-800 border border-violet-200 hover:bg-white hover:border-violet-400 shadow-xs",
    linkButton:
      "bg-white/85 text-violet-950 border border-violet-200/90 backdrop-blur-xs shadow-xs hover:bg-white hover:border-violet-400 hover:-translate-y-0.5 hover:shadow-sm",
    footerBadge: "text-violet-600/80 hover:text-violet-950",
    swatchBg: "bg-gradient-to-br from-violet-200 via-fuchsia-100 to-indigo-200 border-violet-300",
    swatchAccent: "bg-white/90 border border-violet-300",
  },
  cyberpunk: {
    id: "cyberpunk",
    name: "Cyberpunk",
    description: "Neon synthwave dark with electric trim",
    pageBg: "bg-gradient-to-br from-slate-950 via-fuchsia-950 to-indigo-950 text-fuchsia-50",
    textPrimary: "text-cyan-200",
    textMuted: "text-fuchsia-200/80",
    avatarBg: "bg-fuchsia-500/20 text-cyan-200 ring-2 ring-cyan-400/60",
    socialButton:
      "bg-slate-900/80 text-cyan-300 border border-fuchsia-500/50 hover:border-cyan-400 hover:text-cyan-200",
    linkButton:
      "bg-slate-900/85 text-fuchsia-50 border border-fuchsia-500/45 shadow-[0_0_16px_-4px_rgba(217,70,239,0.45)] hover:border-cyan-400 hover:-translate-y-0.5",
    footerBadge: "text-fuchsia-300/70 hover:text-cyan-200",
    swatchBg: "bg-gradient-to-br from-slate-950 via-fuchsia-950 to-indigo-950 border-fuchsia-500",
    swatchAccent: "bg-slate-900 border border-cyan-400",
  },
  matcha: {
    id: "matcha",
    name: "Matcha",
    description: "Earthy green tea & warm cream surfaces",
    pageBg: "bg-gradient-to-b from-lime-50 via-emerald-50 to-stone-100 text-emerald-950",
    textPrimary: "text-emerald-950",
    textMuted: "text-emerald-800/75",
    avatarBg: "bg-emerald-800 text-lime-50 ring-2 ring-emerald-200",
    socialButton:
      "bg-white/90 text-emerald-800 border border-emerald-200 hover:border-emerald-500 hover:text-emerald-950",
    linkButton:
      "bg-white/90 text-emerald-950 border border-emerald-200/90 shadow-xs hover:bg-white hover:border-emerald-500 hover:-translate-y-0.5 hover:shadow-sm",
    footerBadge: "text-emerald-700/80 hover:text-emerald-950",
    swatchBg: "bg-gradient-to-b from-lime-100 to-emerald-100 border-emerald-300",
    swatchAccent: "bg-white border border-emerald-400",
  },
  espresso: {
    id: "espresso",
    name: "Espresso",
    description: "Roasted coffee & warm caramel tones",
    pageBg: "bg-gradient-to-b from-stone-950 via-stone-900 to-amber-950 text-amber-50",
    textPrimary: "text-amber-50",
    textMuted: "text-amber-200/75",
    avatarBg: "bg-amber-500/20 text-amber-100 ring-2 ring-amber-400/40",
    socialButton:
      "bg-stone-900/90 text-amber-200 border border-amber-700/40 hover:border-amber-400/70 hover:text-amber-100",
    linkButton:
      "bg-stone-900/85 text-amber-50 border border-amber-700/40 hover:bg-stone-800/90 hover:border-amber-400/60 hover:-translate-y-0.5",
    footerBadge: "text-amber-300/70 hover:text-amber-100",
    swatchBg: "bg-gradient-to-b from-stone-950 to-amber-950 border-amber-800",
    swatchAccent: "bg-stone-900 border border-amber-500/50",
  },
  nordic: {
    id: "nordic",
    name: "Nordic",
    description: "Clean glacier frost & cool slate",
    pageBg: "bg-gradient-to-b from-sky-50 via-slate-50 to-cyan-50 text-slate-900",
    textPrimary: "text-slate-900",
    textMuted: "text-slate-600",
    avatarBg: "bg-sky-700 text-white ring-2 ring-sky-200",
    socialButton:
      "bg-white text-slate-700 border border-slate-200 hover:border-sky-400 hover:text-sky-900 shadow-xs",
    linkButton:
      "bg-white/95 text-slate-900 border border-slate-200 shadow-xs hover:border-sky-400 hover:-translate-y-0.5 hover:shadow-sm",
    footerBadge: "text-slate-500 hover:text-slate-900",
    swatchBg: "bg-gradient-to-b from-sky-100 to-slate-100 border-sky-200",
    swatchAccent: "bg-white border border-sky-300",
  },
  monochrome: {
    id: "monochrome",
    name: "Monochrome",
    description: "Pure black editorial contrast",
    pageBg: "bg-black text-white",
    textPrimary: "text-white",
    textMuted: "text-neutral-400",
    avatarBg: "bg-white text-black ring-2 ring-neutral-700",
    socialButton:
      "bg-neutral-950 text-neutral-200 border border-white/25 hover:bg-white hover:text-black",
    linkButton:
      "bg-neutral-950 text-white border border-white/30 hover:bg-white hover:text-black hover:-translate-y-0.5",
    footerBadge: "text-neutral-500 hover:text-white",
    swatchBg: "bg-black border-neutral-700",
    swatchAccent: "bg-neutral-900 border border-white/40",
  },
};

const CUSTOM_FONT_STACKS: Record<CustomFontFamily, string> = {
  sans: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
  mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
};

export const CUSTOM_FONT_LABELS: Record<CustomFontFamily, string> = {
  sans: "Sans",
  serif: "Serif",
  mono: "Mono",
};

export interface CustomThemeStarter {
  name: string;
  theme: CustomTheme;
}

export const CUSTOM_THEME_STARTERS: readonly CustomThemeStarter[] = [
  {
    name: "Indigo Glow",
    theme: DEFAULT_CUSTOM_THEME,
  },
  {
    name: "Cherry Pop",
    theme: {
      bgType: "gradient",
      bgColor: "#fff1f2",
      bgColorSecondary: "#ffe4e6",
      bgDirection: "to bottom right",
      textColor: "#881337",
      cardBgColor: "#ffffff",
      cardTextColor: "#881337",
      cardBorderColor: "#fb7185",
      cardVariant: "hard-shadow",
      fontFamily: "sans",
    },
  },
  {
    name: "Matrix Terminal",
    theme: {
      bgType: "solid",
      bgColor: "#050a06",
      bgColorSecondary: "#052e16",
      bgDirection: "to bottom",
      textColor: "#4ade80",
      cardBgColor: "#09150d",
      cardTextColor: "#86efac",
      cardBorderColor: "#22c55e",
      cardVariant: "outline",
      fontFamily: "mono",
    },
  },
  {
    name: "Warm Editorial",
    theme: {
      bgType: "solid",
      bgColor: "#f5f0e6",
      bgColorSecondary: "#ede4d3",
      bgDirection: "to bottom",
      textColor: "#292524",
      cardBgColor: "#fffdf9",
      cardTextColor: "#1c1917",
      cardBorderColor: "#d6ccc2",
      cardVariant: "solid",
      fontFamily: "serif",
    },
  },
];

/** Converts a 6-digit hex color string into an rgba() CSS color value. */
export function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.trim();
  if (!HEX_COLOR_REGEX.test(normalized)) {
    return normalized;
  }
  const r = Number.parseInt(normalized.slice(1, 3), 16);
  const g = Number.parseInt(normalized.slice(3, 5), 16);
  const b = Number.parseInt(normalized.slice(5, 7), 16);
  const clampedAlpha = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
}

export interface ResolvedCustomThemeStyles {
  pageStyle: CSSProperties;
  headingStyle: CSSProperties;
  mutedStyle: CSSProperties;
  avatarStyle: CSSProperties;
  socialStyle: CSSProperties;
  linkStyle: CSSProperties;
  footerStyle: CSSProperties;
  emptyBorderColor: string;
}

/** Builds sanitized inline styles for a creator's saved custom theme configuration. */
export function resolveCustomThemeStyles(custom?: CustomTheme | null): ResolvedCustomThemeStyles {
  const theme = custom ?? DEFAULT_CUSTOM_THEME;
  const pageBackground =
    theme.bgType === "gradient"
      ? `linear-gradient(${theme.bgDirection}, ${theme.bgColor}, ${theme.bgColorSecondary})`
      : theme.bgColor;

  let cardBackground: string;
  let cardTextColor: string;
  let cardBorder: string;
  let linkShadow: string | undefined;
  let socialShadow: string | undefined;
  let backdropFilter: string | undefined;

  switch (theme.cardVariant) {
    case "outline":
      cardBackground = "transparent";
      cardTextColor = theme.textColor;
      cardBorder = `2px solid ${theme.cardBorderColor}`;
      break;
    case "glass":
      cardBackground = hexToRgba(theme.cardBgColor, 0.55);
      cardTextColor = theme.cardTextColor;
      cardBorder = `1px solid ${hexToRgba(theme.cardBorderColor, 0.45)}`;
      backdropFilter = "blur(10px)";
      break;
    case "hard-shadow":
      cardBackground = theme.cardBgColor;
      cardTextColor = theme.cardTextColor;
      cardBorder = `2px solid ${theme.cardBorderColor}`;
      linkShadow = `4px 4px 0 0 ${theme.cardBorderColor}`;
      socialShadow = `2px 2px 0 0 ${theme.cardBorderColor}`;
      break;
    case "solid":
    default:
      cardBackground = theme.cardBgColor;
      cardTextColor = theme.cardTextColor;
      cardBorder = `1px solid ${theme.cardBorderColor}`;
      break;
  }

  return {
    pageStyle: {
      background: pageBackground,
      color: theme.textColor,
      fontFamily: CUSTOM_FONT_STACKS[theme.fontFamily],
    },
    headingStyle: {
      color: theme.textColor,
    },
    mutedStyle: {
      color: hexToRgba(theme.textColor, 0.78),
    },
    avatarStyle: {
      backgroundColor: theme.cardBgColor,
      color: theme.cardTextColor,
      border: `2px solid ${hexToRgba(theme.cardBorderColor, 0.75)}`,
    },
    socialStyle: {
      backgroundColor: cardBackground,
      color: cardTextColor,
      border: cardBorder,
      boxShadow: socialShadow,
      backdropFilter,
      WebkitBackdropFilter: backdropFilter,
    },
    linkStyle: {
      backgroundColor: cardBackground,
      color: cardTextColor,
      border: cardBorder,
      boxShadow: linkShadow,
      backdropFilter,
      WebkitBackdropFilter: backdropFilter,
    },
    footerStyle: {
      color: hexToRgba(theme.textColor, 0.72),
    },
    emptyBorderColor: hexToRgba(theme.cardBorderColor, 0.55),
  };
}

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
