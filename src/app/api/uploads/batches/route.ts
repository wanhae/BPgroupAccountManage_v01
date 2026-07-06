import { prisma } from "@/lib/db/prisma"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(): Promise<Response> {
  const batches = await prisma.uploadBatch.findMany({
    orderBy: { uploadedAt: "desc" },
    select: {
      id: true,
      organizationId: true,
      sourceType: true,
      fileName: true,
      fileHash: true,
      uploadedAt: true,
      status: true,
      totalRows: true,
      insertedRows: true,
      duplicateRows: true,
      errorRows: true
    }
  })
  return Response.json({ batches })
}
