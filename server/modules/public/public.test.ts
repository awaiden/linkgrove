import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { errorHandler, NotFoundError } from "../../common/errors";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
}));

vi.mock("../../db", () => ({
  db: mockDb,
  profiles: {
    id: "profiles.id",
    userId: "profiles.user_id",
    username: "profiles.username",
    viewCount: "profiles.view_count",
  },
  links: {
    id: "links.id",
    profileId: "links.profile_id",
    title: "links.title",
    url: "links.url",
    sortOrder: "links.sort_order",
    isActive: "links.is_active",
    clickCount: "links.click_count",
  },
  analyticsEvents: {
    profileId: "analytics_events.profile_id",
    linkId: "analytics_events.link_id",
    eventType: "analytics_events.event_type",
    referrer: "analytics_events.referrer",
  },
}));

import { publicRoutes } from "./public.routes";
import { publicService } from "./public.service";

describe("publicService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("checkUsername rejects reserved handles without querying DB", async () => {
    const res = await publicService.checkUsername("Dashboard");
    expect(res).toEqual({
      available: false,
      normalized: "dashboard",
      reason: "This username is reserved",
    });
    expect(mockDb.select).not.toHaveBeenCalled();
  });

  it("checkUsername returns available true when handle is unclaimed", async () => {
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }),
    });

    const res = await publicService.checkUsername("creator_1");
    expect(res).toEqual({
      available: true,
      normalized: "creator_1",
      reason: undefined,
    });
  });

  it("getPublicProfile returns sanitized profile and active links", async () => {
    const customTheme = {
      bgType: "solid" as const,
      bgColor: "#111827",
      bgColorSecondary: "#1f2937",
      bgDirection: "to bottom" as const,
      textColor: "#f9fafb",
      cardBgColor: "#1f2937",
      cardTextColor: "#f9fafb",
      cardBorderColor: "#38bdf8",
      cardVariant: "outline" as const,
      fontFamily: "mono" as const,
    };
    const profileRow = {
      id: 1,
      userId: "u1",
      username: "demo",
      displayName: "Demo",
      bio: "Hello",
      avatarUrl: null,
      theme: "custom",
      customTheme,
      buttonStyle: "pill",
      socials: { github: "https://github.com" },
      viewCount: 100,
    };
    const linkRows = [{ id: 1, title: "Site", url: "https://example.com", sortOrder: 0 }];

    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([profileRow]) }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue(linkRows) }),
        }),
      });

    const result = await publicService.getPublicProfile("DEMO");
    expect(result.profile.username).toBe("demo");
    expect(result.profile.customTheme).toEqual(customTheme);
    expect("viewCount" in result.profile).toBe(false);
    expect(result.links).toEqual(linkRows);
  });

  it("recordView increments viewCount and logs event", async () => {
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: 1 }]) }),
    });
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }),
    });
    const values = vi.fn().mockResolvedValue([]);
    mockDb.insert.mockReturnValue({ values });

    const res = await publicService.recordView("demo", "https://x.com");
    expect(res).toEqual({ ok: true });
    expect(values).toHaveBeenCalledWith({
      profileId: 1,
      eventType: "view",
      referrer: "https://x.com",
    });
  });
});

describe("publicRoutes", () => {
  const createApp = () => {
    const app = new Hono();
    app.onError(errorHandler);
    app.route("/public", publicRoutes);
    return app;
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("GET /public/profiles/:username maps missing profile to 404", async () => {
    vi.spyOn(publicService, "getPublicProfile").mockRejectedValue(
      new NotFoundError("Profile not found"),
    );
    const app = createApp();

    const res = await app.request("/public/profiles/missing");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Profile not found" });
  });

  it("POST /public/profiles/:username/view accepts empty body", async () => {
    const viewSpy = vi.spyOn(publicService, "recordView").mockResolvedValue({ ok: true });
    const app = createApp();

    const res = await app.request("/public/profiles/demo/view", { method: "POST" });
    expect(res.status).toBe(200);
    expect(viewSpy).toHaveBeenCalledWith("demo", undefined);
  });

  it("POST /public/profiles/:username/links/:linkId/click records click", async () => {
    const clickSpy = vi.spyOn(publicService, "recordClick").mockResolvedValue({ ok: true });
    const app = createApp();

    const res = await app.request("/public/profiles/demo/links/7/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ referrer: "https://example.com" }),
    });
    expect(res.status).toBe(200);
    expect(clickSpy).toHaveBeenCalledWith("demo", 7, "https://example.com");
  });
});
