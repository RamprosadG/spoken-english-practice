import prisma from "@/lib/prisma";
import { ApiError } from "@/lib/api-error";
import type {
  BulkCategoryInput,
  BulkVocabularyInput,
} from "@/lib/validations/bulk-vocabulary";
import {
  findNextCategorySequence,
  findCategoryRows,
} from "@/server/repositories/category.repository";
import { findNextVocabularySequence } from "@/server/repositories/vocabulary.repository";
import {
  createBulkVocabularyRecords,
  type BulkVocabularyCreateData,
} from "@/server/repositories/bulk-vocabulary.repository";
import { requireAdminUser } from "@/server/services/auth.service";
import type { VocabularyPartsOfSpeech } from "@/types/vocabulary";

export interface BulkCategoryResult {
  createdCount: number;
  items: { id: string; name: string; sequence: number }[];
}

export interface BulkVocabularyResult {
  createdCount: number;
  items: { id: string; text: string; slug: string; sequence: number }[];
}

/**
 * Bulk insert vocabulary categories.
 * Validates admin user, checks for duplicate category names, and assigns sequences.
 */
export async function createBulkCategories(
  inputs: BulkCategoryInput,
): Promise<BulkCategoryResult> {
  await requireAdminUser();

  // Check for duplicates inside the submission
  const submittedNames = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (submittedNames.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate category name in submitted JSON: "${trimmed}"`);
    }
    submittedNames.add(trimmed.toLowerCase());
  }

  // Check against existing database categories
  const existingCategories = await prisma.vocabularyCategory.findMany({
    select: { id: true, name: true },
  });
  const existingNames = new Set(existingCategories.map((c) => c.name.toLowerCase()));

  for (const item of inputs) {
    if (existingNames.has(item.name.trim().toLowerCase())) {
      throw new ApiError(409, `A vocabulary category named "${item.name.trim()}" already exists.`);
    }
  }

  let nextSequence = await findNextCategorySequence("vocabulary");

  // Run in a single transaction
  const created = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const item of inputs) {
      const sequence = item.sequence ?? nextSequence++;
      const category = await tx.vocabularyCategory.create({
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
 * Bulk insert vocabulary items.
 * Validates admin user, checks for duplicate words, resolves categoryId from ID or Name,
 * and creates all records transactionally.
 */
export async function createBulkVocabulary(
  inputs: BulkVocabularyInput,
): Promise<BulkVocabularyResult> {
  await requireAdminUser();

  // Check for duplicate words in submitted payload
  const submittedWords = new Set<string>();
  for (const item of inputs) {
    const wordKey = item.text.trim().toLowerCase();
    if (submittedWords.has(wordKey)) {
      throw new ApiError(400, `Duplicate vocabulary word in submitted JSON: "${item.text.trim()}"`);
    }
    submittedWords.add(wordKey);
  }

  // Check against existing vocabulary words in DB
  const existingWords = await prisma.vocabulary.findMany({
    where: {
      text: {
        in: Array.from(submittedWords),
        mode: "insensitive",
      },
    },
    select: { text: true },
  });

  if (existingWords.length > 0) {
    throw new ApiError(
      409,
      `Vocabulary word "${existingWords[0].text}" is already saved in the database.`,
    );
  }

  // Load existing vocabulary categories to resolve categoryId from categoryId or categoryName
  const categories = await findCategoryRows("vocabulary");
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const categoryByName = new Map(categories.map((c) => [c.name.trim().toLowerCase(), c]));

  let nextSequence = await findNextVocabularySequence();

  const preparedItems: BulkVocabularyCreateData[] = [];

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
        `Category "${identifier}" does not exist for vocabulary word "${item.text}". Please create or select a valid category first.`,
      );
    }

    const sequence = item.sequence ?? nextSequence++;

    preparedItems.push({
      text: item.text.trim(),
      meaning: item.meaning.trim(),
      sentence: item.sentence.trim(),
      sentenceMeaning: item.sentenceMeaning.trim(),
      categoryId: resolvedCategoryId,
      sequence,
      isPublished: item.isPublished ?? true,
      partsOfSpeech: (item.partsOfSpeech ?? "noun") as VocabularyPartsOfSpeech,
      synonyms: item.synonyms ?? [],
      antonyms: item.antonyms ?? [],
    });
  }

  const created = await createBulkVocabularyRecords(preparedItems);

  return {
    createdCount: created.length,
    items: created,
  };
}
