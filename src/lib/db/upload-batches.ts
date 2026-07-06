import type { Prisma, UploadBatch } from "@/generated/prisma/client/client"

import { prisma } from "@/lib/db/prisma"

export function insertUploadBatch(data: Prisma.UploadBatchUncheckedCreateInput): Promise<UploadBatch> {
  return prisma.uploadBatch.create({ data })
}

export function listUploadBatches(
  where: Prisma.UploadBatchWhereInput = {}
): Promise<readonly UploadBatch[]> {
  return prisma.uploadBatch.findMany({
    where,
    orderBy: { uploadedAt: "desc" }
  })
}

export function findUploadBatchById(id: string): Promise<UploadBatch | null> {
  return prisma.uploadBatch.findUnique({
    where: { id }
  })
}
