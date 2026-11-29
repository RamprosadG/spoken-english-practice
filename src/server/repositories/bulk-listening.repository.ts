import prisma from "@/lib/prisma";
import { resolveSlug } from "@/lib/slug";

export interface BulkListeningCreateData {
  title: string;
  categoryId: string;
  sequence: number;
  isPublished: boolean;
  items: string[];
}

function toItemRows(items: string[]) {
  return items.map((text, index) => ({ text, sequence: index + 1 }));
}

export async function createBulkListeningRecords(items: BulkListeningCreateData[]) {
  const existingSlugs = new Set(
    (
      await prisma.listening.findMany({
        select: { slug: true },
      })
    ).map((l) => l.slug),
  );

  const itemsWithSlugs: Array<BulkListeningCreateData & { slug: string }> = [];
  for (const item of items) {
    const slug = await resolveSlug(item.title, async (candidate) => {
      return existingSlugs.has(candidate);
    });
    existingSlugs.add(slug);
    itemsWithSlugs.push({ ...item, slug });
  }

  return prisma.$transaction(
    async (tx) => {
      const created = [];
      for (const item of itemsWithSlugs) {
        const record = await tx.listening.create({
          data: {
            title: item.title,
            slug: item.slug,
            categoryId: item.categoryId,
            sequence: item.sequence,
            isPublished: item.isPublished,
            items: { create: toItemRows(item.items) },
          },
          select: {
            id: true,
            title: true,
            slug: true,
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
