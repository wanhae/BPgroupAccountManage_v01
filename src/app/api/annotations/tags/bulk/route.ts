import {
  annotationJsonError,
  annotationTagView,
  bulkTagUpdateBodySchema
} from "@/features/annotations/annotation-tag-api"
import { bulkApplyTransactionAnnotationTags } from "@/lib/db/transaction-annotations"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request): Promise<Response> {
  try {
    const body = bulkTagUpdateBodySchema.parse(await request.json())
    const annotations = await bulkApplyTransactionAnnotationTags(body)
    return Response.json({ annotations: annotations.map(annotationTagView) })
  } catch (error: unknown) {
    return annotationJsonError(error)
  }
}
