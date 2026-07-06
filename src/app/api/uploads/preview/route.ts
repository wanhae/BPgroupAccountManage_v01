import { z } from "zod"

import { MissingRequiredColumnError, MissingWorksheetError } from "@/features/uploads/parse-workbook"
import { uploadJsonError, UploadApiError } from "@/features/uploads/upload-errors"
import { createUploadPreview } from "@/features/uploads/upload-preview-service"
import { uploadSourceTypeSchema } from "@/features/uploads/upload-schemas"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const previewFormSchema = z.object({
  organizationId: z.string().trim().min(1),
  sourceType: uploadSourceTypeSchema
})

export async function POST(request: Request): Promise<Response> {
  try {
    const formData = await request.formData()
    const parsed = previewFormSchema.parse({
      organizationId: formData.get("organizationId"),
      sourceType: formData.get("sourceType")
    })
    const file = formData.get("file")
    if (!(file instanceof File)) {
      throw new UploadApiError(400, "Excel file is required.")
    }
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      throw new UploadApiError(400, "Only .xlsx Excel workbooks are supported.")
    }
    const artifact = await createUploadPreview({
      organizationId: parsed.organizationId,
      sourceType: parsed.sourceType,
      fileName: file.name,
      fileBuffer: Buffer.from(await file.arrayBuffer())
    })
    return Response.json({
      previewId: artifact.previewId,
      counts: artifact.counts,
      rows: artifact.rows,
      rowErrors: artifact.rowErrors
    })
  } catch (error: unknown) {
    if (
      error instanceof UploadApiError ||
      error instanceof MissingRequiredColumnError ||
      error instanceof MissingWorksheetError ||
      error instanceof z.ZodError
    ) {
      return uploadJsonError(error)
    }
    throw error
  }
}
