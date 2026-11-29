import { z } from "zod";
import { isPublishedInputSchema } from "@/lib/validations/publishing";
import {
  SENTENCE_ALTERNATE_MAX_LENGTH,
  SENTENCE_MAX_ALTERNATES,
  SENTENCE_WHEN_TO_USE_MAX_LENGTH,
} from "@/lib/validations/sentence";

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} cannot exceed ${max.toLocaleString("en-US")} characters.`);

const alternateText = z
  .string()
  .trim()
  .min(1, "Each alternate expression is required.")
  .max(
    SENTENCE_ALTERNATE_MAX_LENGTH,
    `An alternate expression cannot exceed ${SENTENCE_ALTERNATE_MAX_LENGTH.toLocaleString("en-US")} characters.`,
  );

/**
 * Validates a single item inside the bulk sentence array.
 * Either categoryId or categoryName must be provided.
 */
export const bulkSentenceItemSchema = z.object({
  text: requiredText("Sentence text", 1000),
  meaning: requiredText("Meaning", 1000),
  whenToUse: z
    .string()
    .trim()
    .max(
      SENTENCE_WHEN_TO_USE_MAX_LENGTH,
      `When to use cannot exceed ${SENTENCE_WHEN_TO_USE_MAX_LENGTH.toLocaleString("en-US")} characters.`,
    )
    .nullish()
    .transform((value) => (value?.trim() ? value.trim() : null)),
  categoryId: z.string().trim().min(1, "Category is required.").optional(),
  categoryName: z.string().trim().min(1, "Category name cannot be empty.").optional(),
  sequence: z.coerce
    .number()
    .int("Sequence must be a whole number.")
    .min(1, "Sequence must be at least 1.")
    .max(100000, "Sequence cannot exceed 100,000.")
    .optional(),
  isPublished: isPublishedInputSchema.optional().default(true),
  alternates: z
    .array(alternateText)
    .max(
      SENTENCE_MAX_ALTERNATES,
      `A sentence cannot carry more than ${SENTENCE_MAX_ALTERNATES} alternate expressions.`,
    )
    .optional()
    .default([]),
}).refine((item) => Boolean(item.categoryId || item.categoryName), {
  message: "Each sentence item must have either 'categoryId' or 'categoryName'.",
  path: ["categoryId"],
});

export const bulkSentenceInputSchema = z
  .array(bulkSentenceItemSchema)
  .min(1, "Please provide at least one sentence item.");

export type BulkSentenceItemInput = z.infer<typeof bulkSentenceItemSchema>;
export type BulkSentenceInput = z.infer<typeof bulkSentenceInputSchema>;
