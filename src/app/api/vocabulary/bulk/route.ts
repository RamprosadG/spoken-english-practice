import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkVocabularyInputSchema } from "@/lib/validations/bulk-vocabulary";
import { createBulkVocabulary } from "@/server/services/bulk-vocabulary.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkVocabularyInputSchema.parse(rawJson);
    const result = await createBulkVocabulary(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} vocabulary words.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
