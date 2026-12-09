import { and, asc, eq } from "drizzle-orm";
import { BadRequestError, NotFoundError } from "../../common/errors";
import { db, links, profiles } from "../../db";
import type { CreateLinkInput, UpdateLinkInput } from "./links.schema";

async function requireUserProfile(userId: string) {
  const [profile] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.userId, userId));

  if (!profile) {
    throw new NotFoundError("Profile not found");
  }

  return profile;
}

/** Pure data-access service for creator links. */
export const linksService = {
  async listByUser(userId: string) {
    const profile = await requireUserProfile(userId);
    return db
      .select()
      .from(links)
      .where(eq(links.profileId, profile.id))
      .orderBy(asc(links.sortOrder), asc(links.id));
  },

  async create(userId: string, input: CreateLinkInput) {
    const profile = await requireUserProfile(userId);
    const existing = await db
      .select({ sortOrder: links.sortOrder })
      .from(links)
      .where(eq(links.profileId, profile.id));

    const nextOrder =
      existing.length === 0 ? 0 : Math.max(...existing.map((row) => row.sortOrder)) + 1;

    const [created] = await db
      .insert(links)
      .values({
        profileId: profile.id,
        title: input.title,
        url: input.url,
        isActive: input.isActive ?? true,
        sortOrder: nextOrder,
      })
      .returning();

    return created;
  },

  async reorder(userId: string, orderedIds: number[]) {
    const profile = await requireUserProfile(userId);
    const existing = await db
      .select({ id: links.id })
      .from(links)
      .where(eq(links.profileId, profile.id));

    const existingIds = new Set(existing.map((row) => row.id));
    if (existing.length !== orderedIds.length || orderedIds.some((id) => !existingIds.has(id))) {
      throw new BadRequestError("Invalid link order payload");
    }

    await db.transaction(async (tx) => {
      const now = new Date();
      for (const [index, id] of orderedIds.entries()) {
        await tx
          .update(links)
          .set({ sortOrder: index, updatedAt: now })
          .where(and(eq(links.id, id), eq(links.profileId, profile.id)));
      }
    });

    return db
      .select()
      .from(links)
      .where(eq(links.profileId, profile.id))
      .orderBy(asc(links.sortOrder), asc(links.id));
  },

  async update(userId: string, id: number, input: UpdateLinkInput) {
    const profile = await requireUserProfile(userId);
    const updates: Partial<typeof links.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.title !== undefined) updates.title = input.title;
    if (input.url !== undefined) updates.url = input.url;
    if (input.isActive !== undefined) updates.isActive = input.isActive;

    const [updated] = await db
      .update(links)
      .set(updates)
      .where(and(eq(links.id, id), eq(links.profileId, profile.id)))
      .returning();

    if (!updated) {
      throw new NotFoundError("Link not found");
    }

    return updated;
  },

  async remove(userId: string, id: number) {
    const profile = await requireUserProfile(userId);
    const [deleted] = await db
      .delete(links)
      .where(and(eq(links.id, id), eq(links.profileId, profile.id)))
      .returning();

    if (!deleted) {
      throw new NotFoundError("Link not found");
    }

    return deleted;
  },
};
