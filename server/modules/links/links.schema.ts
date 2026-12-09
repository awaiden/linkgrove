import { z } from "zod";

export {
  createLinkSchema,
  reorderLinksSchema,
  updateLinkSchema,
  type CreateLinkInput,
  type ReorderLinksInput,
  type UpdateLinkInput,
} from "../../../shared/schemas";

export const linkIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
