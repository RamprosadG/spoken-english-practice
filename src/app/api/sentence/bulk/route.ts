import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkSentenceInputSchema } from "@/lib/validations/bulk-sentence";
import { createBulkSentence } from "@/server/services/bulk-sentence.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkSentenceInputSchema.parse(rawJson);
    const result = await createBulkSentence(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} sentences.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
