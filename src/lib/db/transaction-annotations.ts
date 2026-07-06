import { z } from "zod"
import type { SourceType, TransactionAnnotation } from "@/generated/prisma/client/client"

import { prisma } from "@/lib/db/prisma"

const LOCAL_ACTOR = "local-editor"
const tagArraySchema = z.string().array()

export type TransactionAnnotationKey = {
  readonly sourceType: SourceType
  readonly sourceId: string
}

export type UpdateTransactionAnnotationTagsInput = TransactionAnnotationKey & {
  readonly tags: readonly string[]
  readonly actor?: string
}

export type BulkApplyTransactionAnnotationTagsInput = {
  readonly sourceType: SourceType
  readonly sourceIds: readonly string[]
  readonly tags: readonly string[]
  readonly actor?: string
}

export class TransactionAnnotationError extends Error {
  readonly name = "TransactionAnnotationError"

  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

export function normalizeTags(tags: readonly string[]): readonly string[] {
  const seen = new Set<string>()
  const normalized: string[] = []

  for (const tag of tags) {
    for (const tagPart of tag.split(",")) {
      const trimmedTag = tagPart.trim()
      if (trimmedTag.length > 0 && !seen.has(trimmedTag)) {
        seen.add(trimmedTag)
        normalized.push(trimmedTag)
      }
    }
  }

  return normalized
}

export function serializeTags(tags: readonly string[]): string {
  return JSON.stringify(normalizeTags(tags))
}

export function parseSerializedTags(tags: string): readonly string[] {
  try {
    return normalizeTags(tagArraySchema.parse(JSON.parse(tags)))
  } catch (error: unknown) {
    if (error instanceof SyntaxError || error instanceof z.ZodError) {
      return []
    }
    throw error
  }
}

export function listTransactionAnnotations(
  where: Partial<TransactionAnnotationKey> = {}
): Promise<readonly TransactionAnnotation[]> {
  return prisma.transactionAnnotation.findMany({
    where,
    orderBy: { updatedAt: "desc" }
  })
}

export function findTransactionAnnotation(
  key: TransactionAnnotationKey
): Promise<TransactionAnnotation | null> {
  return prisma.transactionAnnotation.findUnique({
    where: {
      sourceType_sourceId: key
    }
  })
}

export async function updateTransactionAnnotationTags(
  input: UpdateTransactionAnnotationTagsInput
): Promise<TransactionAnnotation> {
  const afterValue = serializeTags(input.tags)
  const actor = input.actor ?? LOCAL_ACTOR
  await assertSourceRowsExist(input.sourceType, [input.sourceId])

  return prisma.$transaction(async (tx) => {
    const existing = await tx.transactionAnnotation.findUnique({
      where: {
        sourceType_sourceId: {
          sourceType: input.sourceType,
          sourceId: input.sourceId
        }
      }
    })
    const annotation = await tx.transactionAnnotation.upsert({
      where: {
        sourceType_sourceId: {
          sourceType: input.sourceType,
          sourceId: input.sourceId
        }
      },
      create: {
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        tags: afterValue,
        confirmedBy: actor,
        confirmedAt: new Date()
      },
      update: {
        tags: afterValue,
        confirmedBy: actor,
        confirmedAt: new Date()
      }
    })

    await tx.annotationAuditLog.create({
      data: {
        annotationId: annotation.id,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        actor,
        fieldName: "tags",
        beforeValue: existing?.tags ?? null,
        afterValue
      }
    })

    return annotation
  })
}

export async function bulkApplyTransactionAnnotationTags(
  input: BulkApplyTransactionAnnotationTagsInput
): Promise<readonly TransactionAnnotation[]> {
  const actor = input.actor ?? LOCAL_ACTOR
  const sourceIds = normalizeSourceIds(input.sourceIds)
  if (sourceIds.length === 0) {
    return []
  }
  await assertSourceRowsExist(input.sourceType, sourceIds)

  return prisma.$transaction(async (tx) => {
    const annotations: TransactionAnnotation[] = []
    for (const sourceId of sourceIds) {
      const existing = await tx.transactionAnnotation.findUnique({
        where: {
          sourceType_sourceId: {
            sourceType: input.sourceType,
            sourceId
          }
        }
      })
      const beforeTags = existing === null ? [] : parseSerializedTags(existing.tags)
      const afterValue = serializeTags([...beforeTags, ...input.tags])
      const annotation = await tx.transactionAnnotation.upsert({
        where: {
          sourceType_sourceId: {
            sourceType: input.sourceType,
            sourceId
          }
        },
        create: {
          sourceType: input.sourceType,
          sourceId,
          tags: afterValue,
          confirmedBy: actor,
          confirmedAt: new Date()
        },
        update: {
          tags: afterValue,
          confirmedBy: actor,
          confirmedAt: new Date()
        }
      })
      await tx.annotationAuditLog.create({
        data: {
          annotationId: annotation.id,
          sourceType: input.sourceType,
          sourceId,
          actor,
          fieldName: "tags",
          beforeValue: existing?.tags ?? null,
          afterValue
        }
      })
      annotations.push(annotation)
    }
    return annotations
  })
}

function normalizeSourceIds(sourceIds: readonly string[]): readonly string[] {
  const seen = new Set<string>()
  const normalized: string[] = []
  for (const sourceId of sourceIds) {
    const trimmedSourceId = sourceId.trim()
    if (trimmedSourceId.length > 0 && !seen.has(trimmedSourceId)) {
      seen.add(trimmedSourceId)
      normalized.push(trimmedSourceId)
    }
  }
  return normalized
}

async function assertSourceRowsExist(sourceType: SourceType, sourceIds: readonly string[]): Promise<void> {
  const existingCount = await countSourceRows(sourceType, sourceIds)
  if (existingCount !== sourceIds.length) {
    throw new TransactionAnnotationError(404, "One or more annotation source rows were not found")
  }
}

function countSourceRows(sourceType: SourceType, sourceIds: readonly string[]): Promise<number> {
  switch (sourceType) {
    case "tax_invoice":
      return prisma.taxInvoice.count({ where: { id: { in: [...sourceIds] } } })
    case "bank_transaction":
      return prisma.bankTransaction.count({ where: { id: { in: [...sourceIds] } } })
  }
}
