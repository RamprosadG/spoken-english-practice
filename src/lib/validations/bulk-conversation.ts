import { z } from "zod";
import { isPublishedInputSchema } from "@/lib/validations/publishing";
import {
  CONVERSATION_LINE_MAX_LENGTH,
  CONVERSATION_MAX_LINES,
} from "@/lib/validations/conversation";

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} cannot exceed ${max.toLocaleString("en-US")} characters.`);

const lineText = z
  .string()
  .trim()
  .min(1, "Each conversation line is required.")
  .max(
    CONVERSATION_LINE_MAX_LENGTH,
    `A conversation line cannot exceed ${CONVERSATION_LINE_MAX_LENGTH.toLocaleString("en-US")} characters.`,
  );

export const bulkConversationItemSchema = z.object({
  title: requiredText("Title", 200),
  speaker1: requiredText("Speaker 1 name", 60),
  speaker2: requiredText("Speaker 2 name", 60),
  description: requiredText("Description", 500),
  categoryId: z.string().trim().min(1, "Category is required.").optional(),
  categoryName: z.string().trim().min(1, "Category name cannot be empty.").optional(),
  sequence: z.coerce
    .number()
    .int("Sequence must be a whole number.")
    .min(1, "Sequence must be at least 1.")
    .max(100000, "Sequence cannot exceed 100,000.")
    .optional(),
  isPublished: isPublishedInputSchema.optional().default(true),
  lines: z
    .array(lineText)
    .min(2, "A conversation needs at least two lines.")
    .max(CONVERSATION_MAX_LINES, `A conversation cannot exceed ${CONVERSATION_MAX_LINES} lines.`),
}).refine((item) => Boolean(item.categoryId || item.categoryName), {
  message: "Each conversation item must have either 'categoryId' or 'categoryName'.",
  path: ["categoryId"],
});

export const bulkConversationInputSchema = z
  .array(bulkConversationItemSchema)
  .min(1, "Please provide at least one conversation item.");

export type BulkConversationItemInput = z.infer<typeof bulkConversationItemSchema>;
export type BulkConversationInput = z.infer<typeof bulkConversationInputSchema>;
