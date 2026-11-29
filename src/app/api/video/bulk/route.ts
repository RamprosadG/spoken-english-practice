import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkVideoInputSchema } from "@/lib/validations/bulk-video";
import { createBulkVideo } from "@/server/services/bulk-video.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkVideoInputSchema.parse(rawJson);
    const result = await createBulkVideo(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} videos.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
