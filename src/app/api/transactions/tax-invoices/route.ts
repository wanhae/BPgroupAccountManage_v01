import { listTaxInvoiceTransactions } from "@/features/transactions/transaction-query-service"
import { queryParams, transactionJsonError } from "@/features/transactions/transaction-api"
import { taxInvoiceQuerySchema } from "@/features/transactions/transaction-query-schemas"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request): Promise<Response> {
  try {
    const query = taxInvoiceQuerySchema.parse(queryParams(request))
    const result = await listTaxInvoiceTransactions(query)
    return Response.json(result)
  } catch (error: unknown) {
    return transactionJsonError(error)
  }
}
