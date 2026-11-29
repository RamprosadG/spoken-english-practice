import prisma from "@/lib/prisma";
import { ApiError } from "@/lib/api-error";
import type { BulkCategoryInput } from "@/lib/validations/bulk-vocabulary";
import type { BulkListeningInput } from "@/lib/validations/bulk-listening";
import {
  findNextCategorySequence,
  findCategoryRows,
} from "@/server/repositories/category.repository";
import { findNextListeningSequence } from "@/server/repositories/listening.repository";
import {
  createBulkListeningRecords,
  type BulkListeningCreateData,
} from "@/server/repositories/bulk-listening.repository";
import { requireAdminUser } from "@/server/services/auth.service";

export interface BulkListeningCategoryResult {
  createdCount: number;
  items: { id: string; name: string; sequence: number }[];
}

export interface BulkListeningResult {
  createdCount: number;
  items: { id: string; title: string; slug: string; sequence: number }[];
}

export async function createBulkListeningCategories(
  inputs: BulkCategoryInput,
): Promise<BulkListeningCategoryResult> {
  await requireAdminUser();

  const submittedNames = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (submittedNames.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate category name in submitted JSON: "${trimmed}"`);
    }
    submittedNames.add(trimmed.toLowerCase());
  }

  const existingCategories = await prisma.listeningCategory.findMany({
    select: { id: true, name: true },
  });
  const existingNames = new Set(existingCategories.map((c) => c.name.toLowerCase()));

  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (existingNames.has(trimmed.toLowerCase())) {
      throw new ApiError(409, `Category "${trimmed}" already exists in the database.`);
    }
  }

  let nextSequence = await findNextCategorySequence("listening");

  const createdItems = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const item of inputs) {
      const sequence = item.sequence ?? nextSequence++;
      const category = await tx.listeningCategory.create({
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
    createdCount: createdItems.length,
    items: createdItems,
  };
}

export async function createBulkListening(
  inputs: BulkListeningInput,
): Promise<BulkListeningResult> {
  await requireAdminUser();

  const submittedTitles = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.title.trim();
    if (submittedTitles.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate listening title in submitted JSON: "${trimmed}"`);
    }
    submittedTitles.add(trimmed.toLowerCase());
  }

  const existingCategories = await findCategoryRows("listening");
  const categoryById = new Map(existingCategories.map((c) => [c.id, c]));
  const categoryByName = new Map(existingCategories.map((c) => [c.name.toLowerCase(), c]));

  let nextSequence = await findNextListeningSequence();

  const itemsToCreate: BulkListeningCreateData[] = [];

  for (const item of inputs) {
    let categoryId = item.categoryId;

    if (!categoryId && item.categoryName) {
      const matched = categoryByName.get(item.categoryName.trim().toLowerCase());
      if (!matched) {
        throw new ApiError(
          400,
          `Category "${item.categoryName}" not found. Please create it first or check spelling.`,
        );
      }
      categoryId = matched.id;
    }

    if (!categoryId || !categoryById.has(categoryId)) {
      throw new ApiError(
        400,
        `Category ID "${categoryId}" is invalid or does not exist.`,
      );
    }

    const sequence = item.sequence ?? nextSequence++;

    itemsToCreate.push({
      title: item.title.trim(),
      categoryId,
      sequence,
      isPublished: item.isPublished ?? false,
      items: item.items.map((t) => t.trim()),
    });
  }

  const created = await createBulkListeningRecords(itemsToCreate);

  return {
    createdCount: created.length,
    items: created,
  };
}
