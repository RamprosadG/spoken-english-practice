import prisma from "@/lib/prisma";
import { resolveSlug } from "@/lib/slug";

export interface BulkPresentationCreateData {
  title: string;
  text: string;
  categoryId: string;
  sequence: number;
  isPublished: boolean;
}

export async function createBulkPresentationRecords(items: BulkPresentationCreateData[]) {
  const existingSlugs = new Set(
    (
      await prisma.presentation.findMany({
        select: { slug: true },
      })
    ).map((p) => p.slug),
  );

  const itemsWithSlugs: Array<BulkPresentationCreateData & { slug: string }> = [];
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
        const record = await tx.presentation.create({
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
