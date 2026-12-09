import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../middleware/auth";
import { claimProfileSchema, updateProfileSchema } from "./profiles.schema";
import { profilesService } from "./profiles.service";

export const profileRoutes = new Hono<{ Variables: AuthVariables }>()
  .use("*", requireAuth)
  .get("/", async (c) => {
    const user = c.get("user");
    const data = await profilesService.getByUserId(user.id);
    return c.json(data);
  })
  .post("/claim", zValidator("json", claimProfileSchema), async (c) => {
    const user = c.get("user");
    const input = c.req.valid("json");
    const profile = await profilesService.claim(user.id, user.name, input);
    return c.json({ profile }, 201);
  })
  .patch("/", zValidator("json", updateProfileSchema), async (c) => {
    const user = c.get("user");
    const input = c.req.valid("json");
    const profile = await profilesService.update(user.id, input);
    return c.json({ profile });
  })
  .get("/analytics", async (c) => {
    const user = c.get("user");
    const analytics = await profilesService.getAnalytics(user.id);
    return c.json(analytics);
  });
