import { z } from "zod";
import { QUESTION_DIFFICULTIES } from "@/types/question";
import { isPublishedInputSchema } from "@/lib/validations/publishing";

export { isPublishedInputSchema };

export const bulkQuestionItemSchema = z
  .object({
    question: z
      .string()
      .trim()
      .min(1, "Question is required.")
      .max(500, "Question cannot exceed 500 characters."),
    answer: z
      .string()
      .trim()
      .min(1, "Answer is required.")
      .max(8000, "Answer cannot exceed 8,000 characters."),
    categoryId: z.string().trim().min(1).optional(),
    categoryName: z.string().trim().min(1).optional(),
    topicId: z.string().trim().min(1).optional(),
    topicName: z.string().trim().min(1).optional(),
    difficulty: z.enum(QUESTION_DIFFICULTIES).default("beginner").optional(),
    sequence: z.coerce
      .number()
      .int("Sequence must be a whole number.")
      .min(1, "Sequence must be at least 1.")
      .max(100000, "Sequence cannot exceed 100,000.")
      .optional(),
    isPublished: isPublishedInputSchema.optional(),
  })
  .refine((v) => Boolean(v.categoryId || v.categoryName), {
    message: "Each question must have categoryId or categoryName.",
  })
  .refine((v) => Boolean(v.topicId || v.topicName), {
    message: "Each question must have topicId or topicName.",
  });

export const bulkQuestionInputSchema = z
  .array(bulkQuestionItemSchema)
  .min(1, "At least one question is required.");

export type BulkQuestionItem = z.infer<typeof bulkQuestionItemSchema>;
export type BulkQuestionInput = z.infer<typeof bulkQuestionInputSchema>;
