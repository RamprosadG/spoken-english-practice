import prisma from "@/lib/prisma";
import { ApiError } from "@/lib/api-error";
import type { BulkCategoryInput } from "@/lib/validations/bulk-vocabulary";
import type { BulkQuestionInput } from "@/lib/validations/bulk-question";
import {
  findNextCategorySequence,
  findCategoryRows,
} from "@/server/repositories/category.repository";
import { findNextQuestionSequence } from "@/server/repositories/question.repository";
import {
  createBulkQuestionRecords,
  type BulkQuestionCreateData,
} from "@/server/repositories/bulk-question.repository";
import { requireAdminUser } from "@/server/services/auth.service";
import type { QuestionDifficulty } from "@/types/question";

export interface BulkQuestionLookupResult {
  createdCount: number;
  items: { id: string; name: string; sequence: number }[];
}

export interface BulkQuestionResult {
  createdCount: number;
  items: { id: string; question: string; sequence: number }[];
}

export async function createBulkQuestionCategories(
  inputs: BulkCategoryInput,
): Promise<BulkQuestionLookupResult> {
  await requireAdminUser();

  const submittedNames = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (submittedNames.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate category name in submitted JSON: "${trimmed}"`);
    }
    submittedNames.add(trimmed.toLowerCase());
  }

  const existingCategories = await prisma.questionCategory.findMany({
    select: { id: true, name: true },
  });
  const existingNames = new Set(existingCategories.map((c) => c.name.toLowerCase()));

  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (existingNames.has(trimmed.toLowerCase())) {
      throw new ApiError(409, `Category "${trimmed}" already exists in the database.`);
    }
  }

  let nextSequence = await findNextCategorySequence("question");

  const createdItems = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const item of inputs) {
      const sequence = item.sequence ?? nextSequence++;
      const category = await tx.questionCategory.create({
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

export async function createBulkQuestionTopics(
  inputs: BulkCategoryInput,
): Promise<BulkQuestionLookupResult> {
  await requireAdminUser();

  const submittedNames = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (submittedNames.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate topic name in submitted JSON: "${trimmed}"`);
    }
    submittedNames.add(trimmed.toLowerCase());
  }

  const existingTopics = await prisma.questionTopic.findMany({
    select: { id: true, name: true },
  });
  const existingNames = new Set(existingTopics.map((t) => t.name.toLowerCase()));

  for (const item of inputs) {
    const trimmed = item.name.trim();
    if (existingNames.has(trimmed.toLowerCase())) {
      throw new ApiError(409, `Topic "${trimmed}" already exists in the database.`);
    }
  }

  let nextSequence = await findNextCategorySequence("topic");

  const createdItems = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const item of inputs) {
      const sequence = item.sequence ?? nextSequence++;
      const topic = await tx.questionTopic.create({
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
      results.push(topic);
    }
    return results;
  });

  return {
    createdCount: createdItems.length,
    items: createdItems,
  };
}

export async function createBulkQuestion(
  inputs: BulkQuestionInput,
): Promise<BulkQuestionResult> {
  await requireAdminUser();

  const submittedQuestions = new Set<string>();
  for (const item of inputs) {
    const trimmed = item.question.trim();
    if (submittedQuestions.has(trimmed.toLowerCase())) {
      throw new ApiError(400, `Duplicate question in submitted JSON: "${trimmed}"`);
    }
    submittedQuestions.add(trimmed.toLowerCase());
  }

  const [categoryRows, topicRows] = await Promise.all([
    findCategoryRows("question"),
    findCategoryRows("topic"),
  ]);

  const categoryById = new Map(categoryRows.map((c) => [c.id, c]));
  const categoryByName = new Map(categoryRows.map((c) => [c.name.toLowerCase(), c]));
  const topicById = new Map(topicRows.map((t) => [t.id, t]));
  const topicByName = new Map(topicRows.map((t) => [t.name.toLowerCase(), t]));

  let nextSequence = await findNextQuestionSequence();

  const itemsToCreate: BulkQuestionCreateData[] = [];

  for (const item of inputs) {
    let categoryId = item.categoryId;
    if (!categoryId && item.categoryName) {
      const matchedCat = categoryByName.get(item.categoryName.trim().toLowerCase());
      if (!matchedCat) {
        throw new ApiError(
          400,
          `Category "${item.categoryName}" not found. Please create it first or check spelling.`,
        );
      }
      categoryId = matchedCat.id;
    }

    if (!categoryId || !categoryById.has(categoryId)) {
      throw new ApiError(
        400,
        `Category ID "${categoryId}" is invalid or does not exist.`,
      );
    }

    let topicId = item.topicId;
    if (!topicId && item.topicName) {
      const matchedTop = topicByName.get(item.topicName.trim().toLowerCase());
      if (!matchedTop) {
        throw new ApiError(
          400,
          `Topic "${item.topicName}" not found. Please create it first or check spelling.`,
        );
      }
      topicId = matchedTop.id;
    }

    if (!topicId || !topicById.has(topicId)) {
      throw new ApiError(
        400,
        `Topic ID "${topicId}" is invalid or does not exist.`,
      );
    }

    const sequence = item.sequence ?? nextSequence++;
    const difficulty: QuestionDifficulty = item.difficulty ?? "beginner";

    itemsToCreate.push({
      question: item.question.trim(),
      answer: item.answer.trim(),
      difficulty,
      categoryId,
      topicId,
      sequence,
      isPublished: item.isPublished ?? false,
    });
  }

  const created = await createBulkQuestionRecords(itemsToCreate);

  return {
    createdCount: created.length,
    items: created,
  };
}
