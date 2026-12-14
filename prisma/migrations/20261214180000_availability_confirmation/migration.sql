ALTER TABLE "properties"
  ADD COLUMN "availability_confirmed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "properties"
SET "availability_confirmed_at" = "created_at";
