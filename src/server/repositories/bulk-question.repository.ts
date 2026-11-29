import prisma from "@/lib/prisma";
import type { QuestionDifficulty } from "@/types/question";

export interface BulkQuestionCreateData {
  question: string;
  answer: string;
  difficulty: QuestionDifficulty;
  categoryId: string;
  topicId: string;
  sequence: number;
  isPublished: boolean;
}

export async function createBulkQuestionRecords(items: BulkQuestionCreateData[]) {
  return prisma.$transaction(
    async (tx) => {
      const created = [];

      for (const item of items) {
        const record = await tx.question.create({
          data: {
            question: item.question,
            answer: item.answer,
            difficulty: item.difficulty,
            categoryId: item.categoryId,
            topicId: item.topicId,
            sequence: item.sequence,
            isPublished: item.isPublished,
          },
          select: {
            id: true,
            question: true,
            sequence: true,
          },
        });

        created.push(record);
      }

      return created;
    },
    {
      maxWait: 10000,
      timeout: 30000,
    },
  );
}
