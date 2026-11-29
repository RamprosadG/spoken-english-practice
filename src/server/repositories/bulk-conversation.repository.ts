import prisma from "@/lib/prisma";
import { resolveSlug } from "@/lib/slug";

export interface BulkConversationCreateData {
  title: string;
  speaker1: string;
  speaker2: string;
  description: string;
  categoryId: string;
  sequence: number;
  isPublished: boolean;
  lines: string[];
}

function toLineRows(lines: string[]) {
  return lines.map((text, index) => ({
    text,
    sequence: index + 1,
  }));
}

export async function createBulkConversationRecords(items: BulkConversationCreateData[]) {
  const existingSlugs = new Set(
    (
      await prisma.conversation.findMany({
        select: { slug: true },
      })
    ).map((c) => c.slug),
  );

  const itemsWithSlugs: Array<BulkConversationCreateData & { slug: string }> = [];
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
        const record = await tx.conversation.create({
          data: {
            title: item.title,
            slug: item.slug,
            speaker1: item.speaker1,
            speaker2: item.speaker2,
            description: item.description,
            categoryId: item.categoryId,
            sequence: item.sequence,
            isPublished: item.isPublished,
            lines: { create: toLineRows(item.lines) },
          },
          select: {
            id: true,
            title: true,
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
