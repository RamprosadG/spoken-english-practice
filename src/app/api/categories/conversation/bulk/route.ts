import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkCategoryInputSchema } from "@/lib/validations/bulk-vocabulary";
import { createBulkConversationCategories } from "@/server/services/bulk-conversation.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkCategoryInputSchema.parse(rawJson);
    const result = await createBulkConversationCategories(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} categories.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
