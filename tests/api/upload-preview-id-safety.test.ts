import { existsSync, rmSync } from "node:fs"

import { afterEach, describe, expect, it } from "vitest"

import { previewArtifactPath } from "@/features/uploads/preview-store"
import { confirmPreviewBody, readJson, resetUploadApiState } from "./upload-test-helpers"

const INVALID_PREVIEW_IDS = ["../x", "..%2Fx", "folder/x", "folder\\x", "not-a-uuid"] as const

afterEach(async () => {
  rmSync(".data/x.lock", { force: true })
  rmSync(".data/x.json", { force: true })
  await resetUploadApiState()
})

describe("upload previewId path safety", () => {
  it.each(INVALID_PREVIEW_IDS)("rejects unsafe previewId '%s' before building preview artifact paths", (previewId) => {
    // Given: an untrusted preview id containing traversal, separators, or non-UUID text.

    // When: code tries to build a filesystem path for that id.
    const buildPath = () => previewArtifactPath(previewId)

    // Then: the id is rejected before it can become a path component.
    expect(buildPath).toThrow()
  })

  it.each(INVALID_PREVIEW_IDS)("rejects unsafe confirm previewId '%s' without touching outside preview storage", async (previewId) => {
    // Given: an untrusted confirm request id and no existing preview artifact.
    rmSync(".data/x.lock", { force: true })
    rmSync(".data/x.json", { force: true })

    // When: the confirm route receives the unsafe preview id.
    const response = await confirmPreviewBody({ previewId })
    const body = await readJson<{ readonly error: string }>(response)

    // Then: validation rejects it as a bad request before path traversal can create sibling files.
    expect(response.status).toBe(400)
    expect(body.error.toLowerCase()).toContain("uuid")
    expect(existsSync(".data/x.lock")).toBe(false)
    expect(existsSync(".data/x.json")).toBe(false)
  })
})
