import {
  annotationJsonError,
  annotationTagView,
  tagUpdateBodySchema
} from "@/features/annotations/annotation-tag-api"
import { updateTransactionAnnotationTags } from "@/lib/db/transaction-annotations"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request): Promise<Response> {
  try {
    const body = tagUpdateBodySchema.parse(await request.json())
    const annotation = await updateTransactionAnnotationTags(body)
    return Response.json({ annotation: annotationTagView(annotation) })
  } catch (error: unknown) {
    return annotationJsonError(error)
  }
}
