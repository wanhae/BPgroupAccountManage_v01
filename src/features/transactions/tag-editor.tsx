"use client"

import { Check, Pencil, Plus, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { bulkUpdateTags, updateTags, type SourceType } from "./tag-editor-api"

type TagEditorProps = {
  readonly sourceType: SourceType
  readonly sourceId: string
  readonly label: string
  readonly initialTags: readonly string[]
}

type BulkTagEditorProps = {
  readonly sourceType: SourceType
  readonly selectedIds: readonly string[]
}

export function TagEditor(props: TagEditorProps) {
  const router = useRouter()
  const [tags, setTags] = useState<readonly string[]>(props.initialTags)
  const [input, setInput] = useState("")
  const [editing, setEditing] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const commitTags = async (nextTags: readonly string[]) => {
    setStatus("Saving")
    const response = await updateTags({
      sourceType: props.sourceType,
      sourceId: props.sourceId,
      tags: nextTags
    })
    setTags(response.annotation.tags)
    setInput("")
    setStatus("Saved")
    router.refresh()
  }
  const addInputTags = async () => {
    const inputTags = splitTags(input)
    if (inputTags.length === 0) {
      return
    }
    await commitTags([...tags, ...inputTags])
  }
  const clearTags = async () => {
    await commitTags([])
  }
  return (
    <div className="tag-editor">
      <div className="tag-chip-list" aria-label={`Tags for ${props.label}`}>
        {tags.length === 0 ? <span className="tag-empty">No tags</span> : tags.map((tag) => <TagChip key={tag} tag={tag} />)}
      </div>
      {editing ? (
        <div className="tag-edit-row">
          <input
            aria-label={`Tag entry for ${props.label}`}
            className="tag-input"
            onChange={(event) => {
              setInput(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                void addInputTags()
              }
              if (event.key === ",") {
                event.preventDefault()
                void addInputTags()
              }
            }}
            placeholder="Add tag"
            value={input}
          />
          <button aria-label={`Save tags for ${props.label}`} className="icon-pill" onClick={() => void addInputTags()} type="button">
            <Check aria-hidden="true" size={16} />
          </button>
          <button aria-label={`Clear tags for ${props.label}`} className="icon-pill" onClick={() => void clearTags()} type="button">
            <X aria-hidden="true" size={16} />
          </button>
        </div>
      ) : null}
      <div className="tag-action-row">
        <button
          aria-expanded={editing}
          aria-label={`Edit tags for ${props.label}`}
          className="secondary-mini-pill"
          onClick={() => {
            setEditing((current) => !current)
          }}
          type="button"
        >
          <Pencil aria-hidden="true" size={14} />
          Edit
        </button>
        {status === null ? null : <span className="tag-status">{status}</span>}
      </div>
    </div>
  )
}

export function BulkTagEditor(props: BulkTagEditorProps) {
  const router = useRouter()
  const [input, setInput] = useState("")
  const [status, setStatus] = useState<string | null>(null)
  const selectedCount = props.selectedIds.length
  const applyTags = async () => {
    const tags = splitTags(input)
    if (selectedCount === 0 || tags.length === 0) {
      return
    }
    setStatus("Saving")
    await bulkUpdateTags({
      sourceType: props.sourceType,
      sourceIds: props.selectedIds,
      tags
    })
    setInput("")
    setStatus(`Applied to ${selectedCount}`)
    router.refresh()
  }
  return (
    <section aria-label="Bulk tag application" className="bulk-tag-editor">
      <label>
        <span>Bulk tags</span>
        <input
          aria-label={`Bulk tags for selected ${props.sourceType} rows`}
          disabled={selectedCount === 0}
          onChange={(event) => {
            setInput(event.target.value)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              void applyTags()
            }
          }}
          placeholder={selectedCount === 0 ? "Select rows first" : "Tag selected rows"}
          value={input}
        />
      </label>
      <button className="secondary-pill" disabled={selectedCount === 0} onClick={() => void applyTags()} type="button">
        <Plus aria-hidden="true" size={16} />
        Apply tags to selected rows
      </button>
      {status === null ? null : <span className="tag-status">{status}</span>}
    </section>
  )
}

function TagChip(props: { readonly tag: string }) {
  return <span className="tag-chip">{props.tag}</span>
}

function splitTags(input: string): readonly string[] {
  return input
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)
}
