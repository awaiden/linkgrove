import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import type { Context } from "hono";
import {
  checkUsernameQuerySchema,
  trackClickParamSchema,
  trackEventBodySchema,
  usernameParamSchema,
} from "./public.schema";
import { publicService } from "./public.service";

async function parseOptionalReferrer(c: Context): Promise<string | undefined> {
  const contentType = c.req.header("content-type");
  if (!contentType || !contentType.includes("application/json")) {
    return undefined;
  }
  try {
    const raw: unknown = await c.req.json();
    const parsed = trackEventBodySchema.safeParse(raw);
    return parsed.success ? parsed.data.referrer : undefined;
  } catch {
    return undefined;
  }
}

export const publicRoutes = new Hono()
  .get("/check-username", zValidator("query", checkUsernameQuerySchema), async (c) => {
    const { username } = c.req.valid("query");
    const result = await publicService.checkUsername(username);
    return c.json(result);
  })
  .get("/profiles/:username", zValidator("param", usernameParamSchema), async (c) => {
    const { username } = c.req.valid("param");
    const data = await publicService.getPublicProfile(username);
    return c.json(data);
  })
  .post("/profiles/:username/view", zValidator("param", usernameParamSchema), async (c) => {
    const { username } = c.req.valid("param");
    const referrer = await parseOptionalReferrer(c);
    const result = await publicService.recordView(username, referrer);
    return c.json(result);
  })
  .post(
    "/profiles/:username/links/:linkId/click",
    zValidator("param", trackClickParamSchema),
    async (c) => {
      const { username, linkId } = c.req.valid("param");
      const referrer = await parseOptionalReferrer(c);
      const result = await publicService.recordClick(username, linkId, referrer);
      return c.json(result);
    },
  );
