import prisma from "@/lib/prisma";
import { resolveSlug } from "@/lib/slug";

export interface BulkVideoCreateData {
  title: string;
  link: string;
  categoryId: string;
  sequence: number;
  isPublished: boolean;
}

export async function createBulkVideoRecords(items: BulkVideoCreateData[]) {
  const existingSlugs = new Set(
    (
      await prisma.video.findMany({
        select: { slug: true },
      })
    ).map((v) => v.slug),
  );

  const itemsWithSlugs: Array<BulkVideoCreateData & { slug: string }> = [];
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
        const record = await tx.video.create({
          data: {
            title: item.title,
            slug: item.slug,
            link: item.link,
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
