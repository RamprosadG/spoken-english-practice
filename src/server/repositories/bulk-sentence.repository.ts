import prisma from "@/lib/prisma";
import { resolveSlug } from "@/lib/slug";

export interface BulkSentenceCreateData {
  text: string;
  meaning: string;
  whenToUse: string | null;
  categoryId: string;
  sequence: number;
  isPublished: boolean;
  alternates: string[];
}

function toAlternateRows(alternates: string[]) {
  return alternates.map((text, index) => ({
    text,
    sequence: index + 1,
  }));
}

/**
 * Creates multiple sentence records transactionally.
 * Generates unique slugs for each item and creates relational alternate children.
 */
export async function createBulkSentenceRecords(items: BulkSentenceCreateData[]) {
  const existingSlugs = new Set(
    (
      await prisma.sentence.findMany({
        select: { slug: true },
      })
    ).map((s) => s.slug),
  );

  return prisma.$transaction(async (tx) => {
    const created = [];

    for (const item of items) {
      const slug = await resolveSlug(item.text, async (candidate) => {
        if (existingSlugs.has(candidate)) return true;
        const found = await tx.sentence.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        return found !== null;
      });

      existingSlugs.add(slug);

      const record = await tx.sentence.create({
        data: {
          text: item.text,
          slug,
          meaning: item.meaning,
          whenToUse: item.whenToUse,
          categoryId: item.categoryId,
          sequence: item.sequence,
          isPublished: item.isPublished,
          alternates: { create: toAlternateRows(item.alternates) },
        },
        select: {
          id: true,
          text: true,
          slug: true,
          sequence: true,
          categoryId: true,
        },
      });

      created.push(record);
    }

    return created;
  });
}
