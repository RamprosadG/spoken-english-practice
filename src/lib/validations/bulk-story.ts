import { z } from "zod";
import { isPublishedInputSchema } from "@/lib/validations/publishing";

export { isPublishedInputSchema };

export const bulkStoryItemSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required.")
      .max(200, "Title cannot exceed 200 characters."),
    text: z
      .string()
      .trim()
      .min(1, "Text is required.")
      .max(20000, "Text cannot exceed 20,000 characters."),
    categoryId: z.string().trim().min(1).optional(),
    categoryName: z.string().trim().min(1).optional(),
    sequence: z.coerce
      .number()
      .int("Sequence must be a whole number.")
      .min(1, "Sequence must be at least 1.")
      .max(100000, "Sequence cannot exceed 100,000.")
      .optional(),
    isPublished: isPublishedInputSchema.optional(),
  })
  .refine((v) => Boolean(v.categoryId || v.categoryName), {
    message: "Each story must have categoryId or categoryName.",
  });

export const bulkStoryInputSchema = z
  .array(bulkStoryItemSchema)
  .min(1, "At least one story is required.");

export type BulkStoryItem = z.infer<typeof bulkStoryItemSchema>;
export type BulkStoryInput = z.infer<typeof bulkStoryInputSchema>;
