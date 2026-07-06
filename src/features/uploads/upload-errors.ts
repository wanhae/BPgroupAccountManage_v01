export class UploadApiError extends Error {
  readonly name = "UploadApiError"

  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

export function uploadJsonError(error: unknown): Response {
  if (error instanceof UploadApiError) {
    return Response.json({ error: error.message }, { status: error.status })
  }
  if (error instanceof Error) {
    return Response.json({ error: error.message }, { status: 400 })
  }
  return Response.json({ error: "Unknown upload error." }, { status: 500 })
}
