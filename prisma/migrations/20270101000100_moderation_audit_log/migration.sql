-- Phase 1.5: Moderation accountability
-- Additive only: three new columns and one new table.
-- All ALTER TABLE ADD COLUMN operations are metadata-only on PostgreSQL 11+
-- (zero table rewrite, zero downtime).

-- 1. Store admin resolution notes on listing flags
ALTER TABLE "listing_flags" ADD COLUMN "resolution_note" VARCHAR(500);

-- 2. Record which admin approved or rejected a payment
ALTER TABLE "payments" ADD COLUMN "reviewed_by" UUID REFERENCES "users"("id") ON DELETE SET NULL;
CREATE INDEX "idx_payments_reviewed_by" ON "payments"("reviewed_by");

-- 3. Moderation audit log table
CREATE TABLE "moderation_audit_logs" (
    "id"          BIGSERIAL PRIMARY KEY,
    "admin_id"    UUID,
    "actor_name"  VARCHAR(120) NOT NULL,
    "action"      VARCHAR(50) NOT NULL,
    "target_type" VARCHAR(20) NOT NULL,
    "target_id"   UUID NOT NULL,
    "from_status" VARCHAR(50),
    "to_status"   VARCHAR(50),
    "note"        VARCHAR(500),
    "created_at"  TIMESTAMPTZ(3) NOT NULL DEFAULT NOW()
);

CREATE INDEX "idx_audit_admin_created" ON "moderation_audit_logs"("admin_id", "created_at" DESC);
CREATE INDEX "idx_audit_target_created" ON "moderation_audit_logs"("target_type", "target_id", "created_at" DESC);

-- 4. Immutability trigger: audit records cannot be modified or deleted.
--    The trigger must be dropped by a DBA to change any row.
CREATE OR REPLACE FUNCTION fn_prevent_audit_modification()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'moderation_audit_logs is append-only';
END;
$$;

CREATE TRIGGER tg_audit_immutable
  BEFORE UPDATE OR DELETE ON "moderation_audit_logs"
  FOR EACH ROW EXECUTE FUNCTION fn_prevent_audit_modification();
