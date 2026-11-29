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

  return prisma.$transaction(async (tx) => {
    const created = [];

    for (const item of items) {
      const slug = await resolveSlug(item.title, async (candidate) => {
        if (existingSlugs.has(candidate)) return true;
        const found = await tx.video.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        return found !== null;
      });

      existingSlugs.add(slug);

      const record = await tx.video.create({
        data: {
          title: item.title,
          slug,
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
  });
}
