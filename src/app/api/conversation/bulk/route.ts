import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkConversationInputSchema } from "@/lib/validations/bulk-conversation";
import { createBulkConversation } from "@/server/services/bulk-conversation.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkConversationInputSchema.parse(rawJson);
    const result = await createBulkConversation(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} conversations.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
