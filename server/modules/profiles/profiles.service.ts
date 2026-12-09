import { asc, desc, eq, and, gte } from "drizzle-orm";
import { BadRequestError, NotFoundError } from "../../common/errors";
import { analyticsEvents, db, links, profiles } from "../../db";
import type { ClaimProfileInput, UpdateProfileInput } from "./profiles.schema";

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: unknown; cause?: { code?: unknown } };
  return e.code === "23505" || e.cause?.code === "23505";
}

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Pure data-access service for creator profiles and analytics. */
export const profilesService = {
  async getByUserId(userId: string) {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    if (!profile) {
      return { profile: null, links: [] };
    }

    const profileLinks = await db
      .select()
      .from(links)
      .where(eq(links.profileId, profile.id))
      .orderBy(asc(links.sortOrder), asc(links.id));

    return { profile, links: profileLinks };
  },

  async claim(userId: string, defaultName: string, input: ClaimProfileInput) {
    const [existingForUser] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.userId, userId));

    if (existingForUser) {
      throw new BadRequestError("Profile already exists");
    }

    const [existingHandle] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.username, input.username));

    if (existingHandle) {
      throw new BadRequestError("Username is already taken");
    }

    const fallbackName = defaultName.trim() || input.username;
    const displayName = input.displayName?.trim() || fallbackName;

    try {
      const [created] = await db
        .insert(profiles)
        .values({
          userId,
          username: input.username,
          displayName,
          bio: input.bio ?? "",
        })
        .returning();

      return created;
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new BadRequestError("Username is already taken");
      }
      throw err;
    }
  },

  async update(userId: string, input: UpdateProfileInput) {
    const [existing] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    if (!existing) {
      throw new NotFoundError("Profile not found");
    }

    if (input.username !== undefined && input.username !== existing.username) {
      const [taken] = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.username, input.username));

      if (taken) {
        throw new BadRequestError("Username is already taken");
      }
    }

    const updates: Partial<typeof profiles.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.username !== undefined) updates.username = input.username;
    if (input.displayName !== undefined) updates.displayName = input.displayName;
    if (input.bio !== undefined) updates.bio = input.bio;
    if (input.avatarUrl !== undefined) updates.avatarUrl = input.avatarUrl;
    if (input.theme !== undefined) updates.theme = input.theme;
    if (input.customTheme !== undefined) updates.customTheme = input.customTheme;
    if (input.buttonStyle !== undefined) updates.buttonStyle = input.buttonStyle;
    if (input.socials !== undefined) updates.socials = input.socials;

    try {
      const [updated] = await db
        .update(profiles)
        .set(updates)
        .where(eq(profiles.id, existing.id))
        .returning();

      if (!updated) {
        throw new NotFoundError("Profile not found");
      }

      return updated;
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new BadRequestError("Username is already taken");
      }
      throw err;
    }
  },

  async getAnalytics(userId: string) {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    if (!profile) {
      throw new NotFoundError("Profile not found");
    }

    const profileLinks = await db
      .select()
      .from(links)
      .where(eq(links.profileId, profile.id))
      .orderBy(desc(links.clickCount), asc(links.sortOrder));

    const now = new Date();
    const startOfWindow = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6),
    );

    const events = await db
      .select({
        eventType: analyticsEvents.eventType,
        createdAt: analyticsEvents.createdAt,
      })
      .from(analyticsEvents)
      .where(
        and(
          eq(analyticsEvents.profileId, profile.id),
          gte(analyticsEvents.createdAt, startOfWindow),
        ),
      );

    const dailyMap = new Map<string, { date: string; views: number; clicks: number }>();
    for (let offset = 6; offset >= 0; offset--) {
      const day = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset),
      );
      const key = toUtcDateKey(day);
      dailyMap.set(key, { date: key, views: 0, clicks: 0 });
    }

    let last7DaysViews = 0;
    let last7DaysClicks = 0;
    for (const event of events) {
      const key = toUtcDateKey(new Date(event.createdAt));
      const bucket = dailyMap.get(key);
      if (event.eventType === "view") {
        last7DaysViews += 1;
        if (bucket) bucket.views += 1;
      } else if (event.eventType === "click") {
        last7DaysClicks += 1;
        if (bucket) bucket.clicks += 1;
      }
    }

    const totalViews = profile.viewCount;
    const totalClicks = profileLinks.reduce((sum, link) => sum + link.clickCount, 0);
    const ctr = totalViews > 0 ? Math.round((totalClicks / totalViews) * 1000) / 10 : 0;

    return {
      totalViews,
      totalClicks,
      ctr,
      last7DaysViews,
      last7DaysClicks,
      daily: Array.from(dailyMap.values()),
      linkStats: profileLinks.map((link) => ({
        id: link.id,
        title: link.title,
        url: link.url,
        isActive: link.isActive,
        clickCount: link.clickCount,
      })),
    };
  },
};
