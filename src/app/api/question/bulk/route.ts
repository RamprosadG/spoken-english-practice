import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkQuestionInputSchema } from "@/lib/validations/bulk-question";
import { createBulkQuestion } from "@/server/services/bulk-question.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkQuestionInputSchema.parse(rawJson);
    const result = await createBulkQuestion(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} questions.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
