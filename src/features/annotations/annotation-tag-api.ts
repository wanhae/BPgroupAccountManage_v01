import { z } from "zod"

import type { TransactionAnnotation } from "@/generated/prisma/client/client"
import {
  parseSerializedTags,
  TransactionAnnotationError
} from "@/lib/db/transaction-annotations"

export const annotationSourceTypeSchema = z.enum(["tax_invoice", "bank_transaction"])

export const tagUpdateBodySchema = z.object({
  sourceType: annotationSourceTypeSchema,
  sourceId: z.string().trim().min(1),
  tags: z.string().array()
}).strict()

export const bulkTagUpdateBodySchema = z.object({
  sourceType: annotationSourceTypeSchema,
  sourceIds: z.string().trim().min(1).array().min(1).max(100),
  tags: z.string().array()
}).strict()

export type AnnotationTagResponse = {
  readonly annotation: AnnotationTagView
}

export type BulkAnnotationTagResponse = {
  readonly annotations: readonly AnnotationTagView[]
}

type AnnotationTagView = {
  readonly sourceType: "tax_invoice" | "bank_transaction"
  readonly sourceId: string
  readonly tags: readonly string[]
}

export function annotationTagView(annotation: TransactionAnnotation): AnnotationTagView {
  return {
    sourceType: annotation.sourceType,
    sourceId: annotation.sourceId,
    tags: parseSerializedTags(annotation.tags)
  }
}

export function annotationJsonError(error: unknown): Response {
  if (error instanceof TransactionAnnotationError) {
    return Response.json({ error: error.message }, { status: error.status })
  }
  if (error instanceof z.ZodError) {
    return Response.json({ error: `Invalid annotation payload: ${z.prettifyError(error)}` }, { status: 400 })
  }
  if (error instanceof SyntaxError) {
    return Response.json({ error: "Invalid annotation payload: malformed JSON" }, { status: 400 })
  }
  throw error
}
