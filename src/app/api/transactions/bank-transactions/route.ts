import { queryParams, transactionJsonError } from "@/features/transactions/transaction-api"
import { listBankTransactionRows } from "@/features/transactions/transaction-query-service"
import { bankTransactionQuerySchema } from "@/features/transactions/transaction-query-schemas"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request): Promise<Response> {
  try {
    const query = bankTransactionQuerySchema.parse(queryParams(request))
    const result = await listBankTransactionRows(query)
    return Response.json(result)
  } catch (error: unknown) {
    return transactionJsonError(error)
  }
}
