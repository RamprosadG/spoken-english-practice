import { z } from "zod";
import { isPublishedInputSchema } from "@/lib/validations/publishing";
import {
  LISTENING_ITEM_MAX_LENGTH,
  LISTENING_MAX_ITEMS,
} from "@/lib/validations/listening";

export { isPublishedInputSchema };

const itemText = z
  .string()
  .trim()
  .min(1, "Each listening sentence is required.")
  .max(
    LISTENING_ITEM_MAX_LENGTH,
    `A listening sentence cannot exceed ${LISTENING_ITEM_MAX_LENGTH.toLocaleString("en-US")} characters.`,
  );

export const bulkListeningItemSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required.")
      .max(200, "Title cannot exceed 200 characters."),
    categoryId: z.string().trim().min(1).optional(),
    categoryName: z.string().trim().min(1).optional(),
    sequence: z.coerce
      .number()
      .int("Sequence must be a whole number.")
      .min(1, "Sequence must be at least 1.")
      .max(100000, "Sequence cannot exceed 100,000.")
      .optional(),
    isPublished: isPublishedInputSchema.optional(),
    items: z
      .array(itemText)
      .min(1, "A listening needs at least one sentence.")
      .max(
        LISTENING_MAX_ITEMS,
        `A listening cannot exceed ${LISTENING_MAX_ITEMS} sentences.`,
      ),
  })
  .refine((v) => Boolean(v.categoryId || v.categoryName), {
    message: "Each listening must have categoryId or categoryName.",
  });

export const bulkListeningInputSchema = z
  .array(bulkListeningItemSchema)
  .min(1, "At least one listening entry is required.");

export type BulkListeningItem = z.infer<typeof bulkListeningItemSchema>;
export type BulkListeningInput = z.infer<typeof bulkListeningInputSchema>;
