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
 * Slugs are resolved BEFORE entering the transaction using pre-fetched existing slugs,
 * avoiding per-item DB roundtrips and transaction timeout (P2028).
 */
export async function createBulkSentenceRecords(items: BulkSentenceCreateData[]) {
  const existingSlugs = new Set(
    (
      await prisma.sentence.findMany({
        select: { slug: true },
      })
    ).map((s) => s.slug),
  );

  // Compute all slugs upfront outside the interactive transaction
  const itemsWithSlugs: Array<BulkSentenceCreateData & { slug: string }> = [];
  for (const item of items) {
    const slug = await resolveSlug(item.text, async (candidate) => {
      return existingSlugs.has(candidate);
    });
    existingSlugs.add(slug);
    itemsWithSlugs.push({ ...item, slug });
  }

  return prisma.$transaction(
    async (tx) => {
      const created = [];
      for (const item of itemsWithSlugs) {
        const record = await tx.sentence.create({
          data: {
            text: item.text,
            slug: item.slug,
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
    },
    {
      maxWait: 10000,
      timeout: 30000,
    },
  );
}
