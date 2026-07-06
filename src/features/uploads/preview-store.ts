import { mkdir, open, readFile, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"

import { UploadApiError } from "./upload-errors"
import { previewIdSchema, uploadPreviewArtifactSchema } from "./upload-schemas"
import type { UploadPreviewArtifact } from "./upload-schemas"

const PREVIEW_DIR = ".data/upload-previews"
const DEFAULT_PREVIEW_TTL_MS = 30 * 60 * 1000

type PreviewLock = {
  readonly previewId: string
  readonly release: () => Promise<void>
}

export function previewTtlMs(): number {
  const override = process.env["PREVIEW_TTL_MS"]
  if (override === undefined) {
    return DEFAULT_PREVIEW_TTL_MS
  }
  const parsed = Number(override)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_PREVIEW_TTL_MS
}

export function previewArtifactPath(previewId: string): string {
  return join(PREVIEW_DIR, `${previewIdSchema.parse(previewId)}.json`)
}

function previewConsumedPath(previewId: string): string {
  return join(PREVIEW_DIR, `${previewIdSchema.parse(previewId)}.consumed.json`)
}

function previewLockPath(previewId: string): string {
  return join(PREVIEW_DIR, `${previewIdSchema.parse(previewId)}.lock`)
}

export async function savePreviewArtifact(artifact: UploadPreviewArtifact): Promise<void> {
  await mkdir(PREVIEW_DIR, { recursive: true })
  await writeFile(previewArtifactPath(artifact.previewId), JSON.stringify(artifact, null, 2), "utf8")
}

export async function readPreviewArtifact(previewId: string): Promise<UploadPreviewArtifact> {
  if (await fileExists(previewConsumedPath(previewId))) {
    throw new UploadApiError(409, "Preview has already been consumed.")
  }

  let payload: string
  try {
    payload = await readFile(previewArtifactPath(previewId), "utf8")
  } catch (error: unknown) {
    if (isNodeErrorCode(error, "ENOENT")) {
      throw new UploadApiError(404, "Preview was not found.")
    }
    throw error
  }

  const artifact = uploadPreviewArtifactSchema.parse(JSON.parse(payload))
  if (Date.now() >= new Date(artifact.expiresAt).getTime()) {
    throw new UploadApiError(410, "Preview has expired.")
  }
  return artifact
}

export async function acquirePreviewLock(previewId: string): Promise<PreviewLock> {
  await mkdir(PREVIEW_DIR, { recursive: true })
  let handle: Awaited<ReturnType<typeof open>>
  try {
    handle = await open(previewLockPath(previewId), "wx")
  } catch (error: unknown) {
    if (isNodeErrorCode(error, "EEXIST")) {
      throw new UploadApiError(409, "Preview confirmation is already in progress.")
    }
    throw error
  }
  await handle.close()
  return {
    previewId,
    release: async () => {
      await rm(previewLockPath(previewId), { force: true })
    }
  }
}

export async function markPreviewConsumed(artifact: UploadPreviewArtifact): Promise<void> {
  await writeFile(previewConsumedPath(artifact.previewId), JSON.stringify({ consumedAt: new Date().toISOString() }), "utf8")
  await rm(previewArtifactPath(artifact.previewId), { force: true })
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await readFile(path)
    return true
  } catch (error: unknown) {
    if (isNodeErrorCode(error, "ENOENT")) {
      return false
    }
    throw error
  }
}

function isNodeErrorCode(error: unknown, code: string): boolean {
  return error instanceof Error && "code" in error && error.code === code
}
