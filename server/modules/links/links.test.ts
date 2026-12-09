import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { BadRequestError, errorHandler, NotFoundError } from "../../common/errors";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  transaction: vi.fn(),
}));

const mockAuthState = vi.hoisted(() => ({
  user: null as { id: string; email: string; name: string } | null,
}));

vi.mock("../../db", () => ({
  db: mockDb,
  profiles: {
    id: "profiles.id",
    userId: "profiles.user_id",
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

import { linkRoutes } from "./links.routes";
import { linkIdParamSchema } from "./links.schema";
import { linksService } from "./links.service";

const now = new Date("2026-12-09T12:00:00.000Z");

describe("linkIdParamSchema", () => {
  it("accepts positive integers and rejects invalid IDs", () => {
    expect(linkIdParamSchema.parse({ id: "12" })).toEqual({ id: 12 });
    expect(linkIdParamSchema.safeParse({ id: "0" }).success).toBe(false);
    expect(linkIdParamSchema.safeParse({ id: "abc" }).success).toBe(false);
  });
});

describe("linksService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("create computes next sortOrder and inserts link", async () => {
    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ id: 10 }]),
        }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ sortOrder: 0 }, { sortOrder: 1 }]),
        }),
      });

    const created = {
      id: 3,
      profileId: 10,
      title: "Blog",
      url: "https://example.com",
      sortOrder: 2,
      isActive: true,
      clickCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    const returning = vi.fn().mockResolvedValue([created]);
    const values = vi.fn().mockReturnValue({ returning });
    mockDb.insert.mockReturnValue({ values });

    const result = await linksService.create("u1", {
      title: "Blog",
      url: "https://example.com",
    });

    expect(result).toEqual(created);
    expect(values).toHaveBeenCalledWith({
      profileId: 10,
      title: "Blog",
      url: "https://example.com",
      isActive: true,
      sortOrder: 2,
    });
  });

  it("reorder rejects mismatched link IDs with BadRequestError", async () => {
    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ id: 10 }]),
        }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]),
        }),
      });

    await expect(linksService.reorder("u1", [1, 99])).rejects.toThrow(
      new BadRequestError("Invalid link order payload"),
    );
  });

  it("reorder updates sortOrder inside transaction and returns ordered links", async () => {
    const reorderedRows = [
      {
        id: 2,
        profileId: 10,
        title: "B",
        url: "https://b.com",
        sortOrder: 0,
        isActive: true,
        clickCount: 0,
      },
      {
        id: 1,
        profileId: 10,
        title: "A",
        url: "https://a.com",
        sortOrder: 1,
        isActive: true,
        clickCount: 0,
      },
    ];

    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: 10 }]) }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]),
        }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue(reorderedRows) }),
        }),
      });

    const txWhere = vi.fn().mockResolvedValue([]);
    const txSet = vi.fn().mockReturnValue({ where: txWhere });
    const txUpdate = vi.fn().mockReturnValue({ set: txSet });
    mockDb.transaction.mockImplementation(
      async (fn: (tx: { update: typeof txUpdate }) => Promise<void>) => {
        await fn({ update: txUpdate });
      },
    );

    const result = await linksService.reorder("u1", [2, 1]);
    expect(result).toEqual(reorderedRows);
    expect(txUpdate).toHaveBeenCalledTimes(2);
  });

  it("update throws NotFoundError when link is missing", async () => {
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: 10 }]) }),
    });
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({ returning: vi.fn().mockResolvedValue([]) }),
      }),
    });

    await expect(linksService.update("u1", 999, { isActive: false })).rejects.toThrow(
      new NotFoundError("Link not found"),
    );
  });
});

describe("linkRoutes", () => {
  const createApp = () => {
    const app = new Hono();
    app.onError(errorHandler);
    app.route("/links", linkRoutes);
    return app;
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockAuthState.user = { id: "u1", email: "u1@example.com", name: "User 1" };
  });

  it("PATCH /links/reorder hits reorder route instead of :id param route", async () => {
    const reorderSpy = vi.spyOn(linksService, "reorder").mockResolvedValue([]);
    const app = createApp();

    const res = await app.request("/links/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: [2, 1] }),
    });

    expect(res.status).toBe(200);
    expect(reorderSpy).toHaveBeenCalledWith("u1", [2, 1]);
  });

  it("POST /links validates URL and returns 201", async () => {
    vi.spyOn(linksService, "create").mockResolvedValue({
      id: 1,
      profileId: 10,
      title: "Site",
      url: "https://example.com",
      sortOrder: 0,
      isActive: true,
      clickCount: 0,
      createdAt: now,
      updatedAt: now,
    });
    const app = createApp();

    const badRes = await app.request("/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Bad", url: "javascript:alert(1)" }),
    });
    expect(badRes.status).toBe(400);

    const okRes = await app.request("/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Site", url: "https://example.com" }),
    });
    expect(okRes.status).toBe(201);
  });
});
