import { ArrowUpRight, Globe, Mail } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { getInitials } from "@/lib/avatar";
import {
  BUTTON_STYLE_CLASSES,
  SOCIAL_PLATFORM_META,
  THEME_PRESETS,
  formatSocialHref,
  resolveCustomThemeStyles,
} from "@/lib/themes";
import { cn } from "@/lib/utils";
import {
  SOCIAL_PLATFORMS,
  type ButtonStyle,
  type CustomTheme,
  type SocialPlatform,
  type Socials,
  type ThemeId,
} from "../../shared/schemas";

export interface PreviewProfileData {
  userId?: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl?: string | null;
  theme: ThemeId;
  customTheme?: CustomTheme | null;
  buttonStyle: ButtonStyle;
  socials?: Socials | null;
}

export interface PreviewLinkItem {
  id: number;
  title: string;
  url: string;
  isActive?: boolean;
  sortOrder?: number;
}

interface ProfilePreviewProps {
  profile: PreviewProfileData;
  links: PreviewLinkItem[];
  isPreview?: boolean;
  isOwner?: boolean;
  onLinkClick?: (link: PreviewLinkItem) => void;
}

function SocialGlyph({ platform }: { platform: SocialPlatform }) {
  switch (platform) {
    case "github":
      return (
        <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
          <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5a4.25 4.25 0 0 0 4.25 4.25h8.5a4.25 4.25 0 0 0 4.25-4.25v-8.5a4.25 4.25 0 0 0-4.25-4.25h-8.5Zm8.75 2.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
          <path d="M23.498 6.186a3.02 3.02 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.02 3.02 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.02 3.02 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.02 3.02 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298 0 .594.045.876.135V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.86 4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
        </svg>
      );
    case "website":
      return <Globe className="size-4" aria-hidden="true" />;
    case "email":
      return <Mail className="size-4" aria-hidden="true" />;
  }
}

export function ProfilePreview({
  profile,
  links,
  isPreview = false,
  isOwner = false,
  onLinkClick,
}: ProfilePreviewProps) {
  const isCustomTheme = profile.theme === "custom";
  const theme =
    profile.theme === "custom"
      ? undefined
      : (THEME_PRESETS[profile.theme] ?? THEME_PRESETS.minimal);
  const customStyles = isCustomTheme ? resolveCustomThemeStyles(profile.customTheme) : undefined;
  const isLightPreset =
    profile.theme === "minimal" ||
    profile.theme === "sunset" ||
    profile.theme === "brutalist" ||
    profile.theme === "lavender" ||
    profile.theme === "matcha" ||
    profile.theme === "nordic";
  const buttonShape = BUTTON_STYLE_CLASSES[profile.buttonStyle] ?? BUTTON_STYLE_CLASSES.rounded;
  const activeLinks = links.filter((item) => item.isActive !== false);

  const populatedSocials = SOCIAL_PLATFORMS.flatMap((platform) => {
    const val = profile.socials?.[platform];
    return val && val.trim().length > 0 ? [{ platform, value: val.trim() }] : [];
  });

  return (
    <div
      style={customStyles?.pageStyle}
      className={cn(
        "relative flex flex-col items-center justify-between transition-colors duration-300",
        theme?.pageBg,
        isPreview
          ? "min-h-full px-4 py-8"
          : isOwner
            ? "min-h-screen px-4 pt-16 pb-12 sm:py-16"
            : "min-h-screen px-4 py-12 sm:py-16",
      )}
    >
      {!isPreview && isOwner && (
        <div className="fixed top-4 right-4 z-20">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-zinc-950/80 px-3.5 py-1.5 text-xs font-medium text-white shadow-md backdrop-blur-md transition hover:bg-zinc-900"
          >
            Edit in Studio
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      )}

      <div className={cn("w-full", isPreview ? "max-w-full" : "max-w-xl")}>
        <div className="flex flex-col items-center text-center">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={`${profile.displayName} avatar`}
              style={
                customStyles
                  ? {
                      border: customStyles.avatarStyle.border,
                      boxShadow: customStyles.linkStyle.boxShadow,
                    }
                  : undefined
              }
              className={cn(
                "rounded-full object-cover shadow-sm",
                isPreview ? "size-20" : "size-24",
                !customStyles &&
                  (profile.theme === "brutalist"
                    ? "border-2 border-zinc-950 shadow-[3px_3px_0px_0px_#09090b]"
                    : "ring-2 ring-white/20"),
              )}
            />
          ) : (
            <div
              style={customStyles?.avatarStyle}
              className={cn(
                "flex items-center justify-center rounded-full font-bold tracking-tight select-none",
                isPreview ? "size-20 text-xl" : "size-24 text-2xl",
                theme?.avatarBg,
              )}
            >
              {getInitials(profile.displayName || profile.username)}
            </div>
          )}

          <h1
            style={customStyles?.headingStyle}
            className={cn(
              "mt-4 font-bold tracking-tight",
              isPreview ? "text-lg" : "text-2xl",
              theme?.textPrimary,
            )}
          >
            {profile.displayName || `@${profile.username}`}
          </h1>
          <p
            style={customStyles?.mutedStyle}
            className={cn("mt-0.5 text-xs font-medium opacity-80", theme?.textMuted)}
          >
            @{profile.username}
          </p>

          {profile.bio.trim().length > 0 && (
            <p
              style={customStyles?.mutedStyle}
              className={cn(
                "mt-2.5 max-w-md whitespace-pre-line leading-relaxed",
                isPreview ? "text-xs" : "text-sm",
                theme?.textMuted,
              )}
            >
              {profile.bio}
            </p>
          )}

          {populatedSocials.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {populatedSocials.map(({ platform, value }) => (
                <a
                  key={platform}
                  href={formatSocialHref(platform, value)}
                  target={platform === "email" ? undefined : "_blank"}
                  rel={platform === "email" ? undefined : "noopener noreferrer"}
                  aria-label={SOCIAL_PLATFORM_META[platform].label}
                  title={SOCIAL_PLATFORM_META[platform].label}
                  style={customStyles?.socialStyle}
                  className={cn(
                    "inline-flex size-9 items-center justify-center rounded-full transition-all",
                    customStyles ? "hover:-translate-y-0.5 hover:opacity-90" : theme?.socialButton,
                  )}
                >
                  <SocialGlyph platform={platform} />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className={cn("mt-6 space-y-3", isPreview ? "mt-5 space-y-2.5" : "mt-8 space-y-3.5")}>
          {activeLinks.length === 0 ? (
            <div
              style={
                customStyles
                  ? {
                      ...customStyles.mutedStyle,
                      borderColor: customStyles.emptyBorderColor,
                    }
                  : undefined
              }
              className={cn(
                "border border-dashed px-4 py-8 text-center text-xs",
                buttonShape,
                theme?.textMuted,
                !customStyles && (isLightPreset ? "border-black/20" : "border-white/20"),
              )}
            >
              {isPreview ? "Active links appear here." : "No links published yet."}
            </div>
          ) : (
            activeLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onLinkClick?.(link)}
                style={customStyles?.linkStyle}
                className={cn(
                  "group relative flex w-full items-center justify-center px-10 text-center font-medium transition-all duration-150",
                  isPreview ? "min-h-11 py-2.5 text-xs" : "min-h-14 py-3.5 text-sm sm:text-base",
                  buttonShape,
                  customStyles ? "hover:-translate-y-0.5 hover:opacity-95" : theme?.linkButton,
                )}
              >
                <span className="line-clamp-2 break-words leading-snug">{link.title}</span>
                <ArrowUpRight className="absolute right-4 size-4 opacity-40 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-90" />
              </a>
            ))
          )}
        </div>
      </div>

      <footer className={cn("mt-10 pt-4 text-center", isPreview && "mt-6")}>
        {isPreview ? (
          <span
            style={customStyles?.footerStyle}
            className={cn("inline-flex items-center gap-1.5 text-xs", theme?.footerBadge)}
          >
            <span className="inline-block size-2 rounded-full bg-current opacity-70" />
            Linkgrove
          </span>
        ) : (
          <Link
            to="/"
            style={customStyles?.footerStyle}
            className={cn(
              "inline-flex items-center gap-1.5 text-xs transition-colors",
              theme?.footerBadge,
            )}
          >
            <span className="inline-block size-2 rounded-full bg-current opacity-70" />
            Built with Linkgrove
          </Link>
        )}
      </footer>
    </div>
  );
}
