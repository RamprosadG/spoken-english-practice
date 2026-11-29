import prisma from "@/lib/prisma";
import { ApiError } from "@/lib/api-error";
import type { BulkCategoryInput } from "@/lib/validations/bulk-vocabulary";
import type { BulkConversationInput } from "@/lib/validations/bulk-conversation";
import {
  findNextCategorySequence,
  findCategoryRows,
} from "@/server/repositories/category.repository";
import { findNextConversationSequence } from "@/server/repositories/conversation.repository";
import {
  createBulkConversationRecords,
  type BulkConversationCreateData,
} from "@/server/repositories/bulk-conversation.repository";
import { requireAdminUser } from "@/server/services/auth.service";

export interface BulkConversationCategoryResult {
  createdCount: number;
  items: { id: string; name: string; sequence: number }[];
}

export interface BulkConversationResult {
  createdCount: number;
  items: { id: string; title: string; slug: string; sequence: number }[];
}

export async function createBulkConversationCategories(
  inputs: BulkCategoryInput,
): Promise<BulkConversationCategoryResult> {
  await requireAdminUser();

  const submittedNames = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (submittedNames.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate category name in submitted JSON: "${trimmed}"`);
    }
    submittedNames.add(trimmed.toLowerCase());
  }

  const existingCategories = await prisma.conversationCategory.findMany({
    select: { id: true, name: true },
  });
  const existingNames = new Set(existingCategories.map((c) => c.name.toLowerCase()));

  for (const item of inputs) {
    if (existingNames.has(item.name.trim().toLowerCase())) {
      throw new ApiError(409, `A conversation category named "${item.name.trim()}" already exists.`);
    }
  }

  let nextSequence = await findNextCategorySequence("conversation");

  const created = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const item of inputs) {
      const sequence = item.sequence ?? nextSequence++;
      const category = await tx.conversationCategory.create({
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

export async function createBulkConversation(
  inputs: BulkConversationInput,
): Promise<BulkConversationResult> {
  await requireAdminUser();

  const submittedTitles = new Set<string>();
  for (const item of inputs) {
    const titleKey = item.title.trim().toLowerCase();
    if (submittedTitles.has(titleKey)) {
      throw new ApiError(400, `Duplicate conversation title in submitted JSON: "${item.title.trim()}"`);
    }
    submittedTitles.add(titleKey);
  }

  const existingConversations = await prisma.conversation.findMany({
    where: {
      title: {
        in: Array.from(submittedTitles),
        mode: "insensitive",
      },
    },
    select: { title: true },
  });

  if (existingConversations.length > 0) {
    throw new ApiError(
      409,
      `A conversation with title "${existingConversations[0].title}" already exists.`,
    );
  }

  const categories = await findCategoryRows("conversation");
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const categoryByName = new Map(categories.map((c) => [c.name.trim().toLowerCase(), c]));

  let nextSequence = await findNextConversationSequence();

  const preparedItems: BulkConversationCreateData[] = [];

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
        `Category "${identifier}" does not exist for conversation "${item.title}". Please create or select a valid category first.`,
      );
    }

    const sequence = item.sequence ?? nextSequence++;

    preparedItems.push({
      title: item.title.trim(),
      speaker1: item.speaker1.trim(),
      speaker2: item.speaker2.trim(),
      description: item.description.trim(),
      categoryId: resolvedCategoryId,
      sequence,
      isPublished: item.isPublished ?? true,
      lines: item.lines,
    });
  }

  const created = await createBulkConversationRecords(preparedItems);

  return {
    createdCount: created.length,
    items: created,
  };
}
