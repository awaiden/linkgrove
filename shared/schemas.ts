import { z } from "zod";

export const RESERVED_USERNAMES = new Set<string>([
  "admin",
  "account",
  "about",
  "analytics",
  "api",
  "app",
  "appearance",
  "auth",
  "billing",
  "blog",
  "contact",
  "create",
  "dashboard",
  "docs",
  "edit",
  "explore",
  "features",
  "forgot-password",
  "health",
  "help",
  "home",
  "index",
  "l",
  "legal",
  "linkgrove",
  "links",
  "login",
  "logout",
  "me",
  "new",
  "onboarding",
  "pricing",
  "privacy",
  "profile",
  "public",
  "r",
  "register",
  "reset-password",
  "root",
  "search",
  "settings",
  "share",
  "sign-in",
  "sign-up",
  "signin",
  "signup",
  "static",
  "status",
  "support",
  "terms",
  "u",
  "user",
  "users",
  "verify",
]);

export const PRESET_THEME_IDS = [
  "minimal",
  "midnight",
  "emerald",
  "sunset",
  "ocean",
  "brutalist",
  "lavender",
  "cyberpunk",
  "matcha",
  "espresso",
  "nordic",
  "monochrome",
] as const;

export type PresetThemeId = (typeof PRESET_THEME_IDS)[number];

export const THEME_IDS = [...PRESET_THEME_IDS, "custom"] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const CUSTOM_BG_TYPES = ["solid", "gradient"] as const;

export type CustomBgType = (typeof CUSTOM_BG_TYPES)[number];

export const CUSTOM_BG_DIRECTIONS = [
  "to bottom right",
  "to bottom",
  "to right",
  "to top right",
] as const;

export type CustomBgDirection = (typeof CUSTOM_BG_DIRECTIONS)[number];

export const CUSTOM_CARD_VARIANTS = ["solid", "outline", "glass", "hard-shadow"] as const;

export type CustomCardVariant = (typeof CUSTOM_CARD_VARIANTS)[number];

export const CUSTOM_FONT_FAMILIES = ["sans", "serif", "mono"] as const;

export type CustomFontFamily = (typeof CUSTOM_FONT_FAMILIES)[number];

export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, "Must be a valid 6-digit hex color like #10b981");

export const customThemeSchema = z.object({
  bgType: z.enum(CUSTOM_BG_TYPES),
  bgColor: hexColorSchema,
  bgColorSecondary: hexColorSchema,
  bgDirection: z.enum(CUSTOM_BG_DIRECTIONS),
  textColor: hexColorSchema,
  cardBgColor: hexColorSchema,
  cardTextColor: hexColorSchema,
  cardBorderColor: hexColorSchema,
  cardVariant: z.enum(CUSTOM_CARD_VARIANTS),
  fontFamily: z.enum(CUSTOM_FONT_FAMILIES),
});

export type CustomTheme = z.infer<typeof customThemeSchema>;

export const DEFAULT_CUSTOM_THEME: CustomTheme = {
  bgType: "gradient",
  bgColor: "#0f172a",
  bgColorSecondary: "#312e81",
  bgDirection: "to bottom right",
  textColor: "#f8fafc",
  cardBgColor: "#1e293b",
  cardTextColor: "#f8fafc",
  cardBorderColor: "#6366f1",
  cardVariant: "glass",
  fontFamily: "sans",
};

export const BUTTON_STYLES = ["rounded", "pill", "sharp"] as const;

export type ButtonStyle = (typeof BUTTON_STYLES)[number];

export const SOCIAL_PLATFORMS = [
  "github",
  "x",
  "instagram",
  "youtube",
  "tiktok",
  "linkedin",
  "website",
  "email",
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export type Socials = Partial<Record<SocialPlatform, string>>;

export const USERNAME_REGEX = /^[a-z0-9_-]+$/;

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(USERNAME_REGEX, "Only lowercase letters, numbers, hyphens, and underscores allowed")
  .refine((val) => !RESERVED_USERNAMES.has(val), "This username is reserved");

export function validateUsernameFormat(raw: string): {
  valid: boolean;
  normalized: string;
  reason?: string;
} {
  const normalized = raw.trim().toLowerCase();
  const parsed = usernameSchema.safeParse(normalized);
  if (!parsed.success) {
    return {
      valid: false,
      normalized,
      reason: parsed.error.issues[0]?.message ?? "Invalid username",
    };
  }
  return { valid: true, normalized: parsed.data };
}

export function isValidHttpUrl(value: string): boolean {
  if (value.length > 2048) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "";
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export const httpUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL is too long")
  .refine(isValidHttpUrl, "Please enter a valid http:// or https:// URL");

const DATA_IMAGE_RE = /^data:image\/(webp|jpeg|png|gif);base64,[A-Za-z0-9+/=]+$/;

export const avatarUrlSchema = z
  .union([z.string(), z.null()])
  .transform((val) => {
    if (val === null) return null;
    const trimmed = val.trim();
    return trimmed.length === 0 ? null : trimmed;
  })
  .refine(
    (val) => {
      if (val === null) return true;
      if (val.startsWith("data:")) {
        return val.length <= 120_000 && DATA_IMAGE_RE.test(val);
      }
      return val.length <= 2048 && isValidHttpUrl(val);
    },
    { message: "Avatar must be a valid http(s) URL or image upload under 100KB" },
  );

const optionalSocialUrlSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || isValidHttpUrl(val), "Must be a valid http:// or https:// URL")
  .optional();

const emailSchema = z.email();

const optionalSocialEmailSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (val === "") return true;
    const candidate = val.startsWith("mailto:") ? val.slice("mailto:".length) : val;
    return emailSchema.safeParse(candidate).success;
  }, "Must be a valid email address")
  .optional();

export const socialsSchema = z
  .object({
    github: optionalSocialUrlSchema,
    x: optionalSocialUrlSchema,
    instagram: optionalSocialUrlSchema,
    youtube: optionalSocialUrlSchema,
    tiktok: optionalSocialUrlSchema,
    linkedin: optionalSocialUrlSchema,
    website: optionalSocialUrlSchema,
    email: optionalSocialEmailSchema,
  })
  .transform((input) => {
    const cleaned: Socials = {};
    for (const platform of SOCIAL_PLATFORMS) {
      const value = input[platform];
      if (value && value.length > 0) {
        cleaned[platform] = value;
      }
    }
    return cleaned;
  });

export const claimProfileSchema = z.object({
  username: usernameSchema,
  displayName: z
    .string()
    .trim()
    .min(1, "Display name is required")
    .max(60, "Max 60 characters")
    .optional(),
  bio: z.string().trim().max(160, "Max 160 characters").optional(),
});

export const updateProfileSchema = z
  .object({
    username: usernameSchema.optional(),
    displayName: z
      .string()
      .trim()
      .min(1, "Display name is required")
      .max(60, "Max 60 characters")
      .optional(),
    bio: z.string().trim().max(160, "Max 160 characters").optional(),
    avatarUrl: avatarUrlSchema.optional(),
    theme: z.enum(THEME_IDS).optional(),
    customTheme: customThemeSchema.nullable().optional(),
    buttonStyle: z.enum(BUTTON_STYLES).optional(),
    socials: socialsSchema.optional(),
  })
  .refine(
    (data) =>
      data.username !== undefined ||
      data.displayName !== undefined ||
      data.bio !== undefined ||
      data.avatarUrl !== undefined ||
      data.theme !== undefined ||
      data.customTheme !== undefined ||
      data.buttonStyle !== undefined ||
      data.socials !== undefined,
    { message: "At least one profile field must be provided" },
  );

export const createLinkSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100, "Max 100 characters"),
  url: httpUrlSchema,
  isActive: z.boolean().optional(),
});

export const updateLinkSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(100, "Max 100 characters").optional(),
    url: httpUrlSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => data.title !== undefined || data.url !== undefined || data.isActive !== undefined,
    { message: "At least one of title, url, or isActive must be provided" },
  );

export const reorderLinksSchema = z.object({
  orderedIds: z
    .array(z.number().int().positive())
    .min(1, "At least one link ID is required")
    .max(200, "Too many links")
    .refine((ids) => new Set(ids).size === ids.length, "Duplicate link IDs are not allowed"),
});

export type ClaimProfileInput = z.infer<typeof claimProfileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateLinkInput = z.infer<typeof createLinkSchema>;
export type UpdateLinkInput = z.infer<typeof updateLinkSchema>;
export type ReorderLinksInput = z.infer<typeof reorderLinksSchema>;
