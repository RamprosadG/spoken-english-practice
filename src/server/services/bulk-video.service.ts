import prisma from "@/lib/prisma";
import { ApiError } from "@/lib/api-error";
import type { BulkCategoryInput } from "@/lib/validations/bulk-vocabulary";
import type { BulkVideoInput } from "@/lib/validations/bulk-video";
import {
  findNextCategorySequence,
  findCategoryRows,
} from "@/server/repositories/category.repository";
import { findNextVideoSequence } from "@/server/repositories/video.repository";
import {
  createBulkVideoRecords,
  type BulkVideoCreateData,
} from "@/server/repositories/bulk-video.repository";
import { requireAdminUser } from "@/server/services/auth.service";

export interface BulkVideoCategoryResult {
  createdCount: number;
  items: { id: string; name: string; sequence: number }[];
}

export interface BulkVideoResult {
  createdCount: number;
  items: { id: string; title: string; slug: string; sequence: number }[];
}

export async function createBulkVideoCategories(
  inputs: BulkCategoryInput,
): Promise<BulkVideoCategoryResult> {
  await requireAdminUser();

  const submittedNames = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (submittedNames.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate category name in submitted JSON: "${trimmed}"`);
    }
    submittedNames.add(trimmed.toLowerCase());
  }

  const existingCategories = await prisma.videoCategory.findMany({
    select: { id: true, name: true },
  });
  const existingNames = new Set(existingCategories.map((c) => c.name.toLowerCase()));

  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (existingNames.has(trimmed.toLowerCase())) {
      throw new ApiError(409, `Category "${trimmed}" already exists in the database.`);
    }
  }

  let nextSequence = await findNextCategorySequence("video");

  const createdItems = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const item of inputs) {
      const sequence = item.sequence ?? nextSequence++;
      const category = await tx.videoCategory.create({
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

export async function createBulkVideo(
  inputs: BulkVideoInput,
): Promise<BulkVideoResult> {
  await requireAdminUser();

  const submittedTitles = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.title.trim();
    if (submittedTitles.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate video title in submitted JSON: "${trimmed}"`);
    }
    submittedTitles.add(trimmed.toLowerCase());
  }

  const existingCategories = await findCategoryRows("video");
  const categoryById = new Map(existingCategories.map((c) => [c.id, c]));
  const categoryByName = new Map(existingCategories.map((c) => [c.name.toLowerCase(), c]));

  let nextSequence = await findNextVideoSequence();

  const itemsToCreate: BulkVideoCreateData[] = [];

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
      link: item.link.trim(),
      categoryId,
      sequence,
      isPublished: item.isPublished ?? false,
    });
  }

  const created = await createBulkVideoRecords(itemsToCreate);

  return {
    createdCount: created.length,
    items: created,
  };
}
