import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { DEFAULT_CUSTOM_THEME } from "../../../shared/schemas";
import { BadRequestError, errorHandler, NotFoundError } from "../../common/errors";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
}));

const mockAuthState = vi.hoisted(() => ({
  user: null as { id: string; email: string; name: string } | null,
}));

vi.mock("../../db", () => ({
  db: mockDb,
  profiles: {
    id: "profiles.id",
    userId: "profiles.user_id",
    username: "profiles.username",
    displayName: "profiles.display_name",
    bio: "profiles.bio",
    avatarUrl: "profiles.avatar_url",
    theme: "profiles.theme",
    customTheme: "profiles.custom_theme",
    buttonStyle: "profiles.button_style",
    socials: "profiles.socials",
    viewCount: "profiles.view_count",
  },
  links: {
    id: "links.id",
    profileId: "links.profile_id",
    sortOrder: "links.sort_order",
    clickCount: "links.click_count",
  },
  analyticsEvents: {
    profileId: "analytics_events.profile_id",
    eventType: "analytics_events.event_type",
    createdAt: "analytics_events.created_at",
  },
}));

vi.mock("../../middleware/auth", async () => {
  const { createMiddleware } = await import("hono/factory");
  return {
    requireAuth: createMiddleware(async (c, next) => {
      if (!mockAuthState.user) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      c.set("user", mockAuthState.user);
      c.set("session", { id: "sess-1", userId: mockAuthState.user.id });
      await next();
    }),
  };
});

import { profileRoutes } from "./profiles.routes";
import { profilesService } from "./profiles.service";

const now = new Date("2026-12-09T12:00:00.000Z");

describe("profilesService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getByUserId returns null profile and empty links when unclaimed", async () => {
    const where = vi.fn().mockResolvedValue([]);
    const from = vi.fn().mockReturnValue({ where });
    mockDb.select.mockReturnValue({ from });

    const result = await profilesService.getByUserId("u1");
    expect(result).toEqual({ profile: null, links: [] });
  });

  it("claim creates profile when user and handle are unused", async () => {
    const existingCheckWhere = vi.fn().mockResolvedValue([]);
    const handleCheckWhere = vi.fn().mockResolvedValue([]);
    mockDb.select
      .mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: existingCheckWhere }) })
      .mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: handleCheckWhere }) });

    const created = {
      id: 1,
      userId: "u1",
      username: "alex",
      displayName: "Alex",
      bio: "",
      avatarUrl: null,
      theme: "minimal",
      customTheme: null,
      buttonStyle: "rounded",
      socials: {},
      viewCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    const returning = vi.fn().mockResolvedValue([created]);
    const values = vi.fn().mockReturnValue({ returning });
    mockDb.insert.mockReturnValue({ values });

    const result = await profilesService.claim("u1", "Alex", { username: "alex" });
    expect(result).toEqual(created);
  });

  it("claim throws BadRequestError if username is already taken", async () => {
    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: 9 }]) }),
      });

    await expect(profilesService.claim("u1", "Alex", { username: "taken" })).rejects.toThrow(
      new BadRequestError("Username is already taken"),
    );
  });

  it("getAnalytics aggregates views, clicks, ctr, and 7-day buckets", async () => {
    const profile = {
      id: 5,
      userId: "u1",
      username: "alex",
      displayName: "Alex",
      bio: "",
      avatarUrl: null,
      theme: "minimal",
      customTheme: null,
      buttonStyle: "rounded",
      socials: {},
      viewCount: 20,
      createdAt: now,
      updatedAt: now,
    };
    const linkRows = [
      {
        id: 1,
        title: "Site",
        url: "https://example.com",
        isActive: true,
        clickCount: 5,
        sortOrder: 0,
      },
    ];
    const today = new Date();
    const events = [
      { eventType: "view" as const, createdAt: today },
      { eventType: "view" as const, createdAt: today },
      { eventType: "click" as const, createdAt: today },
    ];

    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([profile]) }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue(linkRows) }),
        }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(events) }),
      });

    const analytics = await profilesService.getAnalytics("u1");
    expect(analytics.totalViews).toBe(20);
    expect(analytics.totalClicks).toBe(5);
    expect(analytics.ctr).toBe(25);
    expect(analytics.last7DaysViews).toBe(2);
    expect(analytics.last7DaysClicks).toBe(1);
    expect(analytics.daily).toHaveLength(7);
    expect(analytics.linkStats).toHaveLength(1);
  });

  it("update persists custom theme configuration", async () => {
    const existing = {
      id: 1,
      userId: "u1",
      username: "alex",
      displayName: "Alex",
      bio: "",
      avatarUrl: null,
      theme: "minimal",
      customTheme: null,
      buttonStyle: "rounded",
      socials: {},
      viewCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    const updatedRow = {
      ...existing,
      theme: "custom",
      customTheme: DEFAULT_CUSTOM_THEME,
    };

    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([existing]) }),
    });
    const returning = vi.fn().mockResolvedValue([updatedRow]);
    const where = vi.fn().mockReturnValue({ returning });
    const set = vi.fn().mockReturnValue({ where });
    mockDb.update.mockReturnValue({ set });

    const result = await profilesService.update("u1", {
      theme: "custom",
      customTheme: DEFAULT_CUSTOM_THEME,
    });

    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({
        theme: "custom",
        customTheme: DEFAULT_CUSTOM_THEME,
      }),
    );
    expect(result.theme).toBe("custom");
    expect(result.customTheme).toEqual(DEFAULT_CUSTOM_THEME);
  });
});

describe("profileRoutes", () => {
  const createApp = () => {
    const app = new Hono();
    app.onError(errorHandler);
    app.route("/profile", profileRoutes);
    return app;
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockAuthState.user = { id: "u1", email: "u1@example.com", name: "User 1" };
  });

  it("rejects unauthenticated requests with 401", async () => {
    mockAuthState.user = null;
    const app = createApp();
    const res = await app.request("/profile");
    expect(res.status).toBe(401);
  });

  it("POST /profile/claim validates handle and returns 201", async () => {
    const claimSpy = vi.spyOn(profilesService, "claim").mockResolvedValue({
      id: 1,
      userId: "u1",
      username: "alex",
      displayName: "User 1",
      bio: "",
      avatarUrl: null,
      theme: "minimal",
      customTheme: null,
      buttonStyle: "rounded",
      socials: {},
      viewCount: 0,
      createdAt: now,
      updatedAt: now,
    });
    const app = createApp();

    const badRes = await app.request("/profile/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "dashboard" }),
    });
    expect(badRes.status).toBe(400);

    const okRes = await app.request("/profile/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "alex" }),
    });
    expect(okRes.status).toBe(201);
    expect(claimSpy).toHaveBeenCalledWith("u1", "User 1", { username: "alex" });
  });

  it("GET /profile/analytics maps NotFoundError to 404", async () => {
    vi.spyOn(profilesService, "getAnalytics").mockRejectedValue(
      new NotFoundError("Profile not found"),
    );
    const app = createApp();

    const res = await app.request("/profile/analytics");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Profile not found" });
  });
});
