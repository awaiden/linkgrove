import { describe, expect, it } from "vite-plus/test";
import {
  DEFAULT_CUSTOM_THEME,
  PRESET_THEME_IDS,
  THEME_IDS,
  avatarUrlSchema,
  createLinkSchema,
  customThemeSchema,
  httpUrlSchema,
  normalizeUrlInput,
  reorderLinksSchema,
  socialsSchema,
  updateProfileSchema,
  usernameSchema,
  validateUsernameFormat,
} from "./schemas";

describe("usernameSchema & validateUsernameFormat", () => {
  it("accepts valid lowercase handles and normalizes uppercase/whitespace", () => {
    expect(usernameSchema.parse("  Alex_Dev-01 ")).toBe("alex_dev-01");
    expect(validateUsernameFormat("DemoUser")).toEqual({
      valid: true,
      normalized: "demouser",
    });
  });

  it("rejects reserved handles", () => {
    for (const slug of ["dashboard", "sign-in", "api", "admin", "account"]) {
      const result = validateUsernameFormat(slug);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("This username is reserved");
    }
  });

  it("rejects handles that are too short, too long, or contain invalid characters", () => {
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("a".repeat(31)).success).toBe(false);
    expect(usernameSchema.safeParse("john.doe").success).toBe(false);
    expect(usernameSchema.safeParse("bad space").success).toBe(false);
  });
});

describe("URL & avatar validation", () => {
  it("normalizes bare domains to https:// while preserving explicit schemes", () => {
    expect(normalizeUrlInput("example.com/path")).toBe("https://example.com/path");
    expect(normalizeUrlInput("http://localhost:3000")).toBe("http://localhost:3000");
    expect(normalizeUrlInput("javascript:alert(1)")).toBe("javascript:alert(1)");
    expect(normalizeUrlInput("   ")).toBe("");
  });

  it("allows only http and https URLs", () => {
    expect(httpUrlSchema.safeParse("https://example.com").success).toBe(true);
    expect(httpUrlSchema.safeParse("http://example.com/foo").success).toBe(true);
    expect(httpUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(httpUrlSchema.safeParse("ftp://example.com").success).toBe(false);
  });

  it("validates avatarUrlSchema for null, blank, https URLs, and safe data URIs", () => {
    expect(avatarUrlSchema.parse("")).toBeNull();
    expect(avatarUrlSchema.parse(null)).toBeNull();
    expect(avatarUrlSchema.parse("https://cdn.example.com/a.png")).toBe(
      "https://cdn.example.com/a.png",
    );
    expect(avatarUrlSchema.safeParse("data:image/webp;base64,AAAA").success).toBe(true);
    expect(avatarUrlSchema.safeParse("data:image/svg+xml;base64,AAAA").success).toBe(false);
  });
});

describe("link, reorder, and profile schemas", () => {
  it("validates createLinkSchema", () => {
    expect(
      createLinkSchema.safeParse({ title: "Portfolio", url: "https://example.com" }).success,
    ).toBe(true);
    expect(createLinkSchema.safeParse({ title: "   ", url: "https://example.com" }).success).toBe(
      false,
    );
  });

  it("rejects empty or duplicate IDs in reorderLinksSchema", () => {
    expect(reorderLinksSchema.safeParse({ orderedIds: [] }).success).toBe(false);
    expect(reorderLinksSchema.safeParse({ orderedIds: [1, 1] }).success).toBe(false);
    expect(reorderLinksSchema.safeParse({ orderedIds: [3, 1, 2] }).success).toBe(true);
  });

  it("strips empty social strings and rejects empty updateProfileSchema", () => {
    expect(
      socialsSchema.parse({ github: "https://github.com/test", x: "", email: "hi@example.com" }),
    ).toEqual({
      github: "https://github.com/test",
      email: "hi@example.com",
    });
    expect(updateProfileSchema.safeParse({}).success).toBe(false);
  });

  it("exposes 12 curated presets plus custom theme and validates customTheme hex colors", () => {
    expect(PRESET_THEME_IDS).toHaveLength(12);
    expect(THEME_IDS).toHaveLength(13);
    expect(THEME_IDS).toContain("custom");

    expect(customThemeSchema.safeParse(DEFAULT_CUSTOM_THEME).success).toBe(true);
    expect(
      customThemeSchema.safeParse({
        ...DEFAULT_CUSTOM_THEME,
        bgColor: "#123",
      }).success,
    ).toBe(false);
    expect(
      customThemeSchema.safeParse({
        ...DEFAULT_CUSTOM_THEME,
        textColor: "javascript:alert(1)",
      }).success,
    ).toBe(false);

    expect(
      updateProfileSchema.safeParse({
        theme: "lavender",
      }).success,
    ).toBe(true);

    expect(
      updateProfileSchema.safeParse({
        theme: "custom",
        customTheme: DEFAULT_CUSTOM_THEME,
      }).success,
    ).toBe(true);

    expect(
      updateProfileSchema.safeParse({
        customTheme: {
          ...DEFAULT_CUSTOM_THEME,
          cardBorderColor: "not-a-hex",
        },
      }).success,
    ).toBe(false);
  });
});
