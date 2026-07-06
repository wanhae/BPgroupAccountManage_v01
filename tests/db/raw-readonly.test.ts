import { describe, expect, it } from "vitest"

import * as annotations from "@/lib/db/transaction-annotations"
import * as bankTransactions from "@/lib/db/bank-transactions"
import * as taxInvoices from "@/lib/db/tax-invoices"

const MUTATION_WORDS = ["update", "delete", "remove", "patch", "mutate"] as const

function exportedMutationNames(moduleExports: Record<string, unknown>): readonly string[] {
  return Object.keys(moduleExports).filter((name) => {
    const lowerName = name.toLowerCase()
    return MUTATION_WORDS.some((word) => lowerName.includes(word))
  })
}

describe("raw transaction repository boundary", () => {
  it("does not export raw tax invoice or bank transaction update helpers", () => {
    // Given: the raw transaction repositories are imported through their public modules.
    const rawMutationExports = [
      ...exportedMutationNames(taxInvoices),
      ...exportedMutationNames(bankTransactions)
    ]

    // When: their exported helper names are inspected.
    rawMutationExports.sort()

    // Then: no raw field mutation helper is exposed.
    expect(rawMutationExports).toEqual([])
  })

  it("keeps annotation updates in the annotation helper boundary", () => {
    // Given: annotation helpers are imported through their public module.
    const annotationMutationExports = exportedMutationNames(annotations)

    // When: the mutation helper names are inspected.
    const sortedAnnotationMutationExports = [...annotationMutationExports].sort()

    // Then: annotation updates are available only from the annotation boundary.
    expect(sortedAnnotationMutationExports).toEqual(["updateTransactionAnnotationTags"])
  })
})
