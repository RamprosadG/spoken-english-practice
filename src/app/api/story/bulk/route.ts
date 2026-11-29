import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkStoryInputSchema } from "@/lib/validations/bulk-story";
import { createBulkStory } from "@/server/services/bulk-story.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkStoryInputSchema.parse(rawJson);
    const result = await createBulkStory(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} stories.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
