import prisma from "@/lib/prisma";
import { ApiError } from "@/lib/api-error";
import type { BulkCategoryInput } from "@/lib/validations/bulk-vocabulary";
import type { BulkSentenceInput } from "@/lib/validations/bulk-sentence";
import {
  findNextCategorySequence,
  findCategoryRows,
} from "@/server/repositories/category.repository";
import { findNextSentenceSequence } from "@/server/repositories/sentence.repository";
import {
  createBulkSentenceRecords,
  type BulkSentenceCreateData,
} from "@/server/repositories/bulk-sentence.repository";
import { requireAdminUser } from "@/server/services/auth.service";

export interface BulkSentenceCategoryResult {
  createdCount: number;
  items: { id: string; name: string; sequence: number }[];
}

export interface BulkSentenceResult {
  createdCount: number;
  items: { id: string; text: string; slug: string; sequence: number }[];
}

/**
 * Bulk insert sentence categories.
 */
export async function createBulkSentenceCategories(
  inputs: BulkCategoryInput,
): Promise<BulkSentenceCategoryResult> {
  await requireAdminUser();

  const submittedNames = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (submittedNames.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate category name in submitted JSON: "${trimmed}"`);
    }
    submittedNames.add(trimmed.toLowerCase());
  }

  const existingCategories = await prisma.sentenceCategory.findMany({
    select: { id: true, name: true },
  });
  const existingNames = new Set(existingCategories.map((c) => c.name.toLowerCase()));

  for (const item of inputs) {
    if (existingNames.has(item.name.trim().toLowerCase())) {
      throw new ApiError(409, `A sentence category named "${item.name.trim()}" already exists.`);
    }
  }

  let nextSequence = await findNextCategorySequence("sentence");

  const created = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const item of inputs) {
      const sequence = item.sequence ?? nextSequence++;
      const category = await tx.sentenceCategory.create({
        data: {
          name: item.name.trim(),
          sequence,
        },
        select: {
          id: true,
          name: true,
          sequence: true,
        },
      });
      results.push(category);
    }
    return results;
  });

  return {
    createdCount: created.length,
    items: created,
  };
}

/**
 * Bulk insert sentence items.
 */
export async function createBulkSentence(
  inputs: BulkSentenceInput,
): Promise<BulkSentenceResult> {
  await requireAdminUser();

  const submittedTexts = new Set<string>();
  for (const item of inputs) {
    const textKey = item.text.trim().toLowerCase();
    if (submittedTexts.has(textKey)) {
      throw new ApiError(400, `Duplicate sentence in submitted JSON: "${item.text.trim()}"`);
    }
    submittedTexts.add(textKey);
  }

  const existingSentences = await prisma.sentence.findMany({
    where: {
      text: {
        in: Array.from(submittedTexts),
        mode: "insensitive",
      },
    },
    select: { text: true },
  });

  if (existingSentences.length > 0) {
    throw new ApiError(
      409,
      `Sentence "${existingSentences[0].text}" is already saved in the database.`,
    );
  }

  const categories = await findCategoryRows("sentence");
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const categoryByName = new Map(categories.map((c) => [c.name.trim().toLowerCase(), c]));

  let nextSequence = await findNextSentenceSequence();

  const preparedItems: BulkSentenceCreateData[] = [];

  for (const item of inputs) {
    let resolvedCategoryId: string | undefined;

    if (item.categoryId && categoryById.has(item.categoryId)) {
      resolvedCategoryId = item.categoryId;
    } else if (item.categoryName) {
      const matched = categoryByName.get(item.categoryName.trim().toLowerCase());
      if (matched) {
        resolvedCategoryId = matched.id;
      }
    }

    if (!resolvedCategoryId) {
      const identifier = item.categoryId || item.categoryName || "Unknown";
      throw new ApiError(
        400,
        `Category "${identifier}" does not exist for sentence "${item.text}". Please create or select a valid category first.`,
      );
    }

    const sequence = item.sequence ?? nextSequence++;

    preparedItems.push({
      text: item.text.trim(),
      meaning: item.meaning.trim(),
      whenToUse: item.whenToUse ?? null,
      categoryId: resolvedCategoryId,
      sequence,
      isPublished: item.isPublished ?? true,
      alternates: item.alternates ?? [],
    });
  }

  const created = await createBulkSentenceRecords(preparedItems);

  return {
    createdCount: created.length,
    items: created,
  };
}
