import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

vi.hoisted(() => {
  process.env.DATABASE_URL ??= "postgres://postgres:postgres@localhost:5433/linktree_mvp";
  process.env.BETTER_AUTH_SECRET ??= "test-secret-with-at-least-32-characters";
});

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("./db", () => ({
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
    createdAt: "profiles.created_at",
    updatedAt: "profiles.updated_at",
  },
  links: {
    id: "links.id",
    profileId: "links.profile_id",
    title: "links.title",
    url: "links.url",
    sortOrder: "links.sort_order",
    isActive: "links.is_active",
    clickCount: "links.click_count",
    createdAt: "links.created_at",
    updatedAt: "links.updated_at",
  },
  analyticsEvents: {
    id: "analytics_events.id",
    profileId: "analytics_events.profile_id",
    linkId: "analytics_events.link_id",
    eventType: "analytics_events.event_type",
    referrer: "analytics_events.referrer",
    createdAt: "analytics_events.created_at",
  },
  user: {
    id: "user.id",
    name: "user.name",
    email: "user.email",
    emailVerified: "user.email_verified",
    image: "user.image",
    role: "user.role",
    createdAt: "user.created_at",
    updatedAt: "user.updated_at",
  },
}));

import { auth } from "./auth";
import app from "./index";

const now = new Date("2026-12-09T00:00:00.000Z");

const testSession: typeof auth.$Infer.Session = {
  user: {
    id: "user-1",
    name: "Test User",
    email: "test@example.com",
    emailVerified: true,
    image: null,
    role: "user",
    createdAt: now,
    updatedAt: now,
  },
  session: {
    id: "session-1",
    userId: "user-1",
    token: "test-token",
    expiresAt: new Date("2027-12-31T00:00:00.000Z"),
    ipAddress: null,
    userAgent: null,
    createdAt: now,
    updatedAt: now,
  },
};

const adminSession: typeof auth.$Infer.Session = {
  user: {
    ...testSession.user,
    id: "admin-1",
    name: "Admin User",
    email: "admin@example.com",
    role: "admin",
  },
  session: {
    ...testSession.session,
    id: "session-admin-1",
    userId: "admin-1",
    token: "admin-token",
  },
};

function jsonRequest(path: string, method: string, body?: unknown) {
  return app.request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe("Public health, fallback & rate-limit headers", () => {
  it("GET /api/health returns 200 ok with rate-limit headers", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("X-RateLimit-Limit")).toBe("100");
    expect(Number(res.headers.get("X-RateLimit-Remaining"))).toBeGreaterThanOrEqual(0);
    expect(Number(res.headers.get("X-RateLimit-Reset"))).toBeGreaterThan(0);
  });

  it("GET /api/does-not-exist returns 404 Not Found", async () => {
    const res = await app.request("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not Found" });
  });

  it("GET /api/public/check-username works without auth", async () => {
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }),
    });

    const res = await app.request("/api/public/check-username?username=freshhandle");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      available: true,
      normalized: "freshhandle",
    });
  });
});

describe("Unauthenticated requests return 401", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(auth.api, "getSession").mockResolvedValue(null);
  });

  it("rejects /api/me, /api/profile, /api/links, and /api/users with 401", async () => {
    expect((await app.request("/api/me")).status).toBe(401);
    expect((await app.request("/api/profile")).status).toBe(401);
    expect((await jsonRequest("/api/profile/claim", "POST", { username: "alex" })).status).toBe(
      401,
    );
    expect((await app.request("/api/links")).status).toBe(401);
    expect(
      (await jsonRequest("/api/links", "POST", { title: "A", url: "https://a.com" })).status,
    ).toBe(401);
    expect((await app.request("/api/users")).status).toBe(401);
  });
});

describe("Authenticated Linkgrove API integration", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.spyOn(auth.api, "getSession").mockResolvedValue(testSession);
  });

  it("GET /api/me returns current user", async () => {
    const res = await app.request("/api/me");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { user: { id: string; email: string } };
    expect(body.user.id).toBe("user-1");
  });

  it("GET /api/profile returns profile and links", async () => {
    const profileRow = {
      id: 1,
      userId: "user-1",
      username: "testuser",
      displayName: "Test User",
      bio: "Maker",
      avatarUrl: null,
      theme: "minimal",
      buttonStyle: "rounded",
      socials: {},
      viewCount: 3,
      createdAt: now,
      updatedAt: now,
    };
    const linkRows = [
      {
        id: 11,
        profileId: 1,
        title: "GitHub",
        url: "https://github.com",
        sortOrder: 0,
        isActive: true,
        clickCount: 2,
        createdAt: now,
        updatedAt: now,
      },
    ];

    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([profileRow]) }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue(linkRows) }),
        }),
      });

    const res = await app.request("/api/profile");
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      profile: { username: string };
      links: Array<{ id: number; title: string }>;
    };
    expect(body.profile.username).toBe("testuser");
    expect(body.links).toHaveLength(1);
    expect(body.links[0]?.title).toBe("GitHub");
  });

  it("PATCH /api/links/1 rejects empty body with 400", async () => {
    const res = await jsonRequest("/api/links/1", "PATCH", {});
    expect(res.status).toBe(400);
  });
});

describe("Admin user routes (/api/users)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("GET /api/users returns 403 for standard user and 200 for admin", async () => {
    vi.spyOn(auth.api, "getSession").mockResolvedValueOnce(testSession);
    const userRes = await app.request("/api/users");
    expect(userRes.status).toBe(403);

    vi.spyOn(auth.api, "getSession").mockResolvedValueOnce(adminSession);
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue([]) }),
    });
    const adminRes = await app.request("/api/users");
    expect(adminRes.status).toBe(200);
  });
});
