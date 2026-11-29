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

  return prisma.$transaction(async (tx) => {
    const created = [];

    for (const item of items) {
      const slug = await resolveSlug(item.title, async (candidate) => {
        if (existingSlugs.has(candidate)) return true;
        const found = await tx.story.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        return found !== null;
      });

      existingSlugs.add(slug);

      const record = await tx.story.create({
        data: {
          title: item.title,
          slug,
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
  });
}
