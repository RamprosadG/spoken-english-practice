import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkPresentationInputSchema } from "@/lib/validations/bulk-presentation";
import { createBulkPresentation } from "@/server/services/bulk-presentation.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkPresentationInputSchema.parse(rawJson);
    const result = await createBulkPresentation(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} presentations.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
