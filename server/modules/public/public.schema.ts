import { z } from "zod";

export const checkUsernameQuerySchema = z.object({
  username: z.string().min(1).max(60),
});

export const usernameParamSchema = z.object({
  username: z.string().trim().min(1).max(60),
});

export const trackClickParamSchema = z.object({
  username: z.string().trim().min(1).max(60),
  linkId: z.coerce.number().int().positive(),
});

export const trackEventBodySchema = z.object({
  referrer: z.string().max(500).optional(),
});
