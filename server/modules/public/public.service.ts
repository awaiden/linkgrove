import { and, asc, eq, sql } from "drizzle-orm";
import { validateUsernameFormat } from "../../../shared/schemas";
import { NotFoundError } from "../../common/errors";
import { analyticsEvents, db, links, profiles } from "../../db";

function sanitizeReferrer(referrer?: string): string | null {
  if (!referrer) return null;
  const trimmed = referrer.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 500);
}

/** Pure data-access service for public profile rendering and telemetry. */
export const publicService = {
  async checkUsername(rawUsername: string) {
    const { valid, normalized, reason } = validateUsernameFormat(rawUsername);
    if (!valid) {
      return {
        available: false,
        normalized,
        reason,
      };
    }

    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.username, normalized));

    return {
      available: !existing,
      normalized,
      reason: existing ? "Username is already taken" : undefined,
    };
  },

  async getPublicProfile(rawUsername: string) {
    const normalized = rawUsername.trim().toLowerCase();
    const [profile] = await db.select().from(profiles).where(eq(profiles.username, normalized));

    if (!profile) {
      throw new NotFoundError("Profile not found");
    }

    const activeLinks = await db
      .select({
        id: links.id,
        title: links.title,
        url: links.url,
        sortOrder: links.sortOrder,
      })
      .from(links)
      .where(and(eq(links.profileId, profile.id), eq(links.isActive, true)))
      .orderBy(asc(links.sortOrder), asc(links.id));

    return {
      profile: {
        id: profile.id,
        userId: profile.userId,
        username: profile.username,
        displayName: profile.displayName,
        bio: profile.bio,
        avatarUrl: profile.avatarUrl,
        theme: profile.theme,
        customTheme: profile.customTheme ?? null,
        buttonStyle: profile.buttonStyle,
        socials: profile.socials ?? {},
      },
      links: activeLinks,
    };
  },

  async recordView(rawUsername: string, referrer?: string) {
    const normalized = rawUsername.trim().toLowerCase();
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.username, normalized));

    if (!profile) {
      throw new NotFoundError("Profile not found");
    }

    await db
      .update(profiles)
      .set({ viewCount: sql`${profiles.viewCount} + 1` })
      .where(eq(profiles.id, profile.id));

    await db.insert(analyticsEvents).values({
      profileId: profile.id,
      eventType: "view",
      referrer: sanitizeReferrer(referrer),
    });

    return { ok: true };
  },

  async recordClick(rawUsername: string, linkId: number, referrer?: string) {
    const normalized = rawUsername.trim().toLowerCase();
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.username, normalized));

    if (!profile) {
      throw new NotFoundError("Profile not found");
    }

    const [updatedLink] = await db
      .update(links)
      .set({ clickCount: sql`${links.clickCount} + 1` })
      .where(and(eq(links.id, linkId), eq(links.profileId, profile.id), eq(links.isActive, true)))
      .returning({ id: links.id });

    if (!updatedLink) {
      throw new NotFoundError("Link not found");
    }

    await db.insert(analyticsEvents).values({
      profileId: profile.id,
      linkId: updatedLink.id,
      eventType: "click",
      referrer: sanitizeReferrer(referrer),
    });

    return { ok: true };
  },
};
