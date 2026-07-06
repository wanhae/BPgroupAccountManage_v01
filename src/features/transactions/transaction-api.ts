import { z } from "zod"

export class TransactionQueryError extends Error {
  readonly name = "TransactionQueryError"

  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

export function queryParams(request: Request): Record<string, string> {
  return Object.fromEntries(new URL(request.url).searchParams.entries())
}

export function transactionJsonError(error: unknown): Response {
  if (error instanceof TransactionQueryError) {
    return Response.json({ error: error.message }, { status: error.status })
  }
  if (error instanceof z.ZodError) {
    return Response.json({ error: `Invalid transaction query: ${z.prettifyError(error)}` }, { status: 400 })
  }
  throw error
}
