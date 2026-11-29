import { z } from "zod";
import { PARTS_OF_SPEECH } from "@/types/vocabulary";
import { isPublishedInputSchema } from "@/lib/validations/publishing";
import {
  VOCABULARY_MAX_RELATED_WORDS,
  VOCABULARY_RELATED_SENTENCE_MAX_LENGTH,
  VOCABULARY_WORD_MAX_LENGTH,
} from "@/lib/validations/vocabulary";

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} cannot exceed ${max.toLocaleString("en-US")} characters.`);

const bulkRelatedWordSchema = (label: string) =>
  z.object({
    word: requiredText(`${label} word`, VOCABULARY_WORD_MAX_LENGTH),
    sentence: requiredText(
      `${label} sentence`,
      VOCABULARY_RELATED_SENTENCE_MAX_LENGTH,
    ),
  });

const bulkRelatedWordListSchema = (label: string, plural: string) =>
  z
    .array(bulkRelatedWordSchema(label))
    .max(
      VOCABULARY_MAX_RELATED_WORDS,
      `A word cannot carry more than ${VOCABULARY_MAX_RELATED_WORDS} ${plural}.`,
    )
    .default([]);

/**
 * Validates a single item inside the bulk vocabulary array.
 * Note: `categoryId` or `categoryName` can be supplied.
 * `sequence` is optional: if omitted, it will automatically increment sequentially.
 * `isPublished` defaults to true.
 * `partsOfSpeech` defaults to "noun".
 */
export const bulkVocabularyItemSchema = z.object({
  text: requiredText("Word", VOCABULARY_WORD_MAX_LENGTH),
  meaning: requiredText("Bengali meaning", 500),
  sentence: requiredText("Example sentence", 1000),
  sentenceMeaning: requiredText("Example sentence meaning", 1000),
  categoryId: z.string().trim().min(1, "Category is required.").optional(),
  categoryName: z.string().trim().min(1, "Category name cannot be empty.").optional(),
  sequence: z.coerce
    .number()
    .int("Sequence must be a whole number.")
    .min(1, "Sequence must be at least 1.")
    .max(100000, "Sequence cannot exceed 100,000.")
    .optional(),
  isPublished: isPublishedInputSchema.optional().default(true),
  partsOfSpeech: z.enum(PARTS_OF_SPEECH).optional().default("noun"),
  synonyms: bulkRelatedWordListSchema("Synonym", "synonyms").optional().default([]),
  antonyms: bulkRelatedWordListSchema("Antonym", "antonyms").optional().default([]),
}).refine((item) => Boolean(item.categoryId || item.categoryName), {
  message: "Each vocabulary item must have either 'categoryId' or 'categoryName'.",
  path: ["categoryId"],
});

export const bulkVocabularyInputSchema = z
  .array(bulkVocabularyItemSchema)
  .min(1, "Please provide at least one vocabulary item.");

export type BulkVocabularyItemInput = z.infer<typeof bulkVocabularyItemSchema>;
export type BulkVocabularyInput = z.infer<typeof bulkVocabularyInputSchema>;

/**
 * Validates a single category item for bulk insertion.
 * `sequence` is optional: if omitted, it will be assigned sequentially.
 */
export const bulkCategoryItemSchema = z.object({
  name: requiredText("Category name", 100),
  sequence: z.coerce
    .number()
    .int("Sequence must be a whole number.")
    .min(1, "Sequence must be at least 1.")
    .max(100000, "Sequence cannot exceed 100,000.")
    .optional(),
});

export const bulkCategoryInputSchema = z
  .array(bulkCategoryItemSchema)
  .min(1, "Please provide at least one category item.");

export type BulkCategoryItemInput = z.infer<typeof bulkCategoryItemSchema>;
export type BulkCategoryInput = z.infer<typeof bulkCategoryInputSchema>;
