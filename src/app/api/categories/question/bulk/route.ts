import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkCategoryInputSchema } from "@/lib/validations/bulk-vocabulary";
import { createBulkQuestionCategories } from "@/server/services/bulk-question.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkCategoryInputSchema.parse(rawJson);
    const result = await createBulkQuestionCategories(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} question categories.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
