import { z } from "zod"

import { confirmUploadPreview } from "@/features/uploads/upload-confirm-service"
import { uploadJsonError, UploadApiError } from "@/features/uploads/upload-errors"
import { confirmRequestSchema } from "@/features/uploads/upload-schemas"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await request.json()
    const parsed = confirmRequestSchema.parse(body)
    const result = await confirmUploadPreview(parsed.previewId)
    return Response.json(result)
  } catch (error: unknown) {
    if (error instanceof UploadApiError || error instanceof z.ZodError) {
      return uploadJsonError(error)
    }
    throw error
  }
}
