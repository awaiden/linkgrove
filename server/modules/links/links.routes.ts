import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../middleware/auth";
import {
  createLinkSchema,
  linkIdParamSchema,
  reorderLinksSchema,
  updateLinkSchema,
} from "./links.schema";
import { linksService } from "./links.service";

export const linkRoutes = new Hono<{ Variables: AuthVariables }>()
  .use("*", requireAuth)
  .get("/", async (c) => {
    const user = c.get("user");
    const items = await linksService.listByUser(user.id);
    return c.json({ links: items });
  })
  .post("/", zValidator("json", createLinkSchema), async (c) => {
    const user = c.get("user");
    const input = c.req.valid("json");
    const link = await linksService.create(user.id, input);
    return c.json({ link }, 201);
  })
  .patch("/reorder", zValidator("json", reorderLinksSchema), async (c) => {
    const user = c.get("user");
    const { orderedIds } = c.req.valid("json");
    const items = await linksService.reorder(user.id, orderedIds);
    return c.json({ links: items });
  })
  .patch(
    "/:id",
    zValidator("param", linkIdParamSchema),
    zValidator("json", updateLinkSchema),
    async (c) => {
      const user = c.get("user");
      const { id } = c.req.valid("param");
      const updates = c.req.valid("json");
      const link = await linksService.update(user.id, id, updates);
      return c.json({ link });
    },
  )
  .delete("/:id", zValidator("param", linkIdParamSchema), async (c) => {
    const user = c.get("user");
    const { id } = c.req.valid("param");
    await linksService.remove(user.id, id);
    return c.json({ ok: true });
  });
