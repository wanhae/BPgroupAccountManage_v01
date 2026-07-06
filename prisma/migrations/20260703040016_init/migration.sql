-- CreateTable
CREATE TABLE "organizations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "business_number" TEXT,
    "is_consolidation_entity" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "upload_batches" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organization_id" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_hash" TEXT NOT NULL,
    "period_start" DATETIME,
    "period_end" DATETIME,
    "uploaded_by" TEXT NOT NULL,
    "uploaded_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'imported',
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "inserted_rows" INTEGER NOT NULL DEFAULT 0,
    "duplicate_rows" INTEGER NOT NULL DEFAULT 0,
    "error_rows" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "upload_batches_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tax_invoices" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "upload_batch_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "issue_date" DATETIME NOT NULL,
    "write_date" DATETIME NOT NULL,
    "invoice_direction" TEXT NOT NULL,
    "tax_type" TEXT,
    "counterparty_name_raw" TEXT NOT NULL,
    "counterparty_business_number" TEXT,
    "item_name" TEXT NOT NULL,
    "supply_amount" DECIMAL NOT NULL,
    "vat_amount" DECIMAL NOT NULL,
    "total_amount" DECIMAL NOT NULL,
    "row_hash" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tax_invoices_upload_batch_id_fkey" FOREIGN KEY ("upload_batch_id") REFERENCES "upload_batches" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "tax_invoices_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "bank_transactions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "upload_batch_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "transaction_at" DATETIME NOT NULL,
    "bank_name" TEXT NOT NULL,
    "account_number" TEXT NOT NULL,
    "account_name" TEXT,
    "account_alias" TEXT,
    "deposit_amount" DECIMAL NOT NULL DEFAULT 0,
    "withdrawal_amount" DECIMAL NOT NULL DEFAULT 0,
    "signed_amount" DECIMAL NOT NULL,
    "balance_after" DECIMAL,
    "summary" TEXT NOT NULL,
    "transaction_type" TEXT,
    "branch" TEXT,
    "memo_raw" TEXT,
    "row_hash" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "bank_transactions_upload_batch_id_fkey" FOREIGN KEY ("upload_batch_id") REFERENCES "upload_batches" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "bank_transactions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "transaction_annotations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "source_type" TEXT NOT NULL,
    "source_id" TEXT NOT NULL,
    "counterparty_id" TEXT,
    "business_number_override" TEXT,
    "business_segment_id" TEXT,
    "category_l1" TEXT,
    "category_l2" TEXT,
    "tags" TEXT NOT NULL DEFAULT '[]',
    "cashflow_class" TEXT,
    "is_intercompany" BOOLEAN NOT NULL DEFAULT false,
    "is_related_party" BOOLEAN NOT NULL DEFAULT false,
    "is_internal_transfer" BOOLEAN NOT NULL DEFAULT false,
    "consolidation_treatment" TEXT,
    "matching_status" TEXT,
    "memo" TEXT,
    "confirmed_by" TEXT,
    "confirmed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "annotation_audit_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "annotation_id" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_id" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "field_name" TEXT NOT NULL,
    "before_value" TEXT,
    "after_value" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "annotation_audit_logs_annotation_id_fkey" FOREIGN KEY ("annotation_id") REFERENCES "transaction_annotations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "organizations_name_key" ON "organizations"("name");

-- CreateIndex
CREATE INDEX "upload_batches_organization_id_source_type_idx" ON "upload_batches"("organization_id", "source_type");

-- CreateIndex
CREATE INDEX "tax_invoices_upload_batch_id_idx" ON "tax_invoices"("upload_batch_id");

-- CreateIndex
CREATE UNIQUE INDEX "tax_invoices_organization_id_row_hash_key" ON "tax_invoices"("organization_id", "row_hash");

-- CreateIndex
CREATE INDEX "bank_transactions_upload_batch_id_idx" ON "bank_transactions"("upload_batch_id");

-- CreateIndex
CREATE UNIQUE INDEX "bank_transactions_organization_id_row_hash_key" ON "bank_transactions"("organization_id", "row_hash");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_annotations_source_type_source_id_key" ON "transaction_annotations"("source_type", "source_id");

-- CreateIndex
CREATE INDEX "annotation_audit_logs_source_type_source_id_idx" ON "annotation_audit_logs"("source_type", "source_id");

-- CreateIndex
CREATE INDEX "annotation_audit_logs_annotation_id_idx" ON "annotation_audit_logs"("annotation_id");
