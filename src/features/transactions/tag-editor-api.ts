export type SourceType = "tax_invoice" | "bank_transaction"

export type AnnotationTagView = {
  readonly sourceType: SourceType
  readonly sourceId: string
  readonly tags: readonly string[]
}

export type AnnotationTagResponse = {
  readonly annotation: AnnotationTagView
}

export type BulkAnnotationTagResponse = {
  readonly annotations: readonly AnnotationTagView[]
}

export type TagUpdatePayload = {
  readonly sourceType: SourceType
  readonly sourceId: string
  readonly tags: readonly string[]
}

export type BulkTagUpdatePayload = {
  readonly sourceType: SourceType
  readonly sourceIds: readonly string[]
  readonly tags: readonly string[]
}

type RequestFailure = {
  readonly error: string
}

class TagRequestError extends Error {
  readonly name = "TagRequestError"
}

export function updateTags(payload: TagUpdatePayload): Promise<AnnotationTagResponse> {
  return postJson("/api/annotations/tags", payload, parseAnnotationTagResponse)
}

export function bulkUpdateTags(payload: BulkTagUpdatePayload): Promise<BulkAnnotationTagResponse> {
  return postJson("/api/annotations/tags/bulk", payload, parseBulkAnnotationTagResponse)
}

async function postJson<ResponseBody>(
  url: string,
  body: unknown,
  parseResponse: (body: unknown) => ResponseBody
): Promise<ResponseBody> {
  const abortController = new AbortController()
  const timeoutId = window.setTimeout(() => abortController.abort(), 10_000)
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: abortController.signal
    })
    const responseBody: unknown = await response.json()
    if (!response.ok) {
      const failure = parseRequestFailure(responseBody)
      throw new TagRequestError(failure.error)
    }
    return parseResponse(responseBody)
  } finally {
    window.clearTimeout(timeoutId)
  }
}

function parseAnnotationTagResponse(body: unknown): AnnotationTagResponse {
  if (!isRecord(body) || !("annotation" in body)) {
    throw new TagRequestError("Tag response did not include an annotation")
  }
  return { annotation: parseAnnotationTagView(body["annotation"]) }
}

function parseBulkAnnotationTagResponse(body: unknown): BulkAnnotationTagResponse {
  if (!isRecord(body) || !("annotations" in body) || !Array.isArray(body["annotations"])) {
    throw new TagRequestError("Bulk tag response did not include annotations")
  }
  return { annotations: body["annotations"].map(parseAnnotationTagView) }
}

function parseAnnotationTagView(body: unknown): AnnotationTagView {
  if (!isRecord(body)) {
    throw new TagRequestError("Tag response annotation was malformed")
  }
  return {
    sourceType: parseSourceType(body["sourceType"]),
    sourceId: parseString(body["sourceId"], "sourceId"),
    tags: parseStringArray(body["tags"])
  }
}

function parseSourceType(value: unknown): SourceType {
  if (value === "tax_invoice" || value === "bank_transaction") {
    return value
  }
  throw new TagRequestError("Tag response source type was malformed")
}

function parseString(value: unknown, fieldName: string): string {
  if (typeof value === "string") {
    return value
  }
  throw new TagRequestError(`Tag response ${fieldName} was malformed`)
}

function parseStringArray(value: unknown): readonly string[] {
  if (!Array.isArray(value)) {
    throw new TagRequestError("Tag response tags were malformed")
  }
  const tags: string[] = []
  for (const tag of value) {
    tags.push(parseString(tag, "tag"))
  }
  return tags
}

function parseRequestFailure(body: unknown): RequestFailure {
  if (isRecord(body) && "error" in body && typeof body["error"] === "string") {
    return { error: body["error"] }
  }
  return { error: "Tag update failed" }
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null
}
