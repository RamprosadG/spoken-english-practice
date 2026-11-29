import prisma from "@/lib/prisma";
import { resolveSlug } from "@/lib/slug";

export interface BulkStoryCreateData {
  title: string;
  text: string;
  categoryId: string;
  sequence: number;
  isPublished: boolean;
}

export async function createBulkStoryRecords(items: BulkStoryCreateData[]) {
  const existingSlugs = new Set(
    (
      await prisma.story.findMany({
        select: { slug: true },
      })
    ).map((s) => s.slug),
  );

  const itemsWithSlugs: Array<BulkStoryCreateData & { slug: string }> = [];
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
        const record = await tx.story.create({
          data: {
            title: item.title,
            slug: item.slug,
            text: item.text,
            categoryId: item.categoryId,
            sequence: item.sequence,
            isPublished: item.isPublished,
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
