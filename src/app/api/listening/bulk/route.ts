import { NextResponse, connection } from "next/server";
import { handleApiError } from "@/lib/api-error";
import { bulkListeningInputSchema } from "@/lib/validations/bulk-listening";
import { createBulkListening } from "@/server/services/bulk-listening.service";

export async function POST(request: Request) {
  await connection();

  try {
    const rawJson = await request.json();
    const input = bulkListeningInputSchema.parse(rawJson);
    const result = await createBulkListening(input);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully created ${result.createdCount} listenings.`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
