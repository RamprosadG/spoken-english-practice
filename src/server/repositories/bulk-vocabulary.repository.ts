import prisma from "@/lib/prisma";
import { resolveSlug } from "@/lib/slug";
import type { VocabularyPartsOfSpeech } from "@/types/vocabulary";

export interface BulkRelatedWordData {
  word: string;
  sentence: string;
}

export interface BulkVocabularyCreateData {
  text: string;
  meaning: string;
  sentence: string;
  sentenceMeaning: string;
  categoryId: string;
  sequence: number;
  isPublished: boolean;
  partsOfSpeech: VocabularyPartsOfSpeech;
  synonyms: BulkRelatedWordData[];
  antonyms: BulkRelatedWordData[];
}

function toRelatedWordRows(words: BulkRelatedWordData[]) {
  return words.map((item, index) => ({
    word: item.word,
    sentence: item.sentence,
    sequence: index + 1,
  }));
}

/**
 * Creates multiple vocabulary records transactionally.
 * Generates unique slugs for each item and creates relational synonym/antonym children.
 */
export async function createBulkVocabularyRecords(items: BulkVocabularyCreateData[]) {
  const existingSlugs = new Set(
    (
      await prisma.vocabulary.findMany({
        select: { slug: true },
      })
    ).map((v) => v.slug),
  );

  return prisma.$transaction(async (tx) => {
    const created = [];

    for (const item of items) {
      const slug = await resolveSlug(item.text, async (candidate) => {
        if (existingSlugs.has(candidate)) return true;
        const found = await tx.vocabulary.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        return found !== null;
      });

      existingSlugs.add(slug);

      const record = await tx.vocabulary.create({
        data: {
          text: item.text,
          slug,
          meaning: item.meaning,
          sentence: item.sentence,
          sentenceMeaning: item.sentenceMeaning,
          categoryId: item.categoryId,
          sequence: item.sequence,
          isPublished: item.isPublished,
          partsOfSpeech: item.partsOfSpeech,
          synonyms: { create: toRelatedWordRows(item.synonyms) },
          antonyms: { create: toRelatedWordRows(item.antonyms) },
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
