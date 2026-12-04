CREATE TYPE "viewing_slot_status" AS ENUM ('available', 'requested', 'booked');
CREATE TYPE "viewing_request_status" AS ENUM ('pending', 'confirmed', 'declined', 'cancelled');

CREATE TABLE "saved_properties" (
    "user_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_properties_pkey" PRIMARY KEY ("user_id", "property_id")
);

CREATE TABLE "saved_searches" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "query" VARCHAR(1000) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_searches_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "viewing_slots" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "start_at" TIMESTAMPTZ(3) NOT NULL,
    "end_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "viewing_slot_status" NOT NULL DEFAULT 'available',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "viewing_slots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "viewing_requests" (
    "id" UUID NOT NULL,
    "slot_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "message" VARCHAR(500),
    "status" "viewing_request_status" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "viewing_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "viewing_slots_property_id_start_at_key" ON "viewing_slots"("property_id", "start_at");
CREATE INDEX "saved_properties_property_id_idx" ON "saved_properties"("property_id");
CREATE INDEX "saved_properties_user_id_created_at_idx" ON "saved_properties"("user_id", "created_at");
CREATE INDEX "saved_searches_user_id_created_at_idx" ON "saved_searches"("user_id", "created_at");
CREATE INDEX "viewing_slots_property_id_status_start_at_idx" ON "viewing_slots"("property_id", "status", "start_at");
CREATE INDEX "viewing_requests_tenant_id_created_at_idx" ON "viewing_requests"("tenant_id", "created_at");
CREATE INDEX "viewing_requests_slot_id_status_idx" ON "viewing_requests"("slot_id", "status");

ALTER TABLE "saved_properties" ADD CONSTRAINT "saved_properties_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "saved_properties" ADD CONSTRAINT "saved_properties_property_id_fkey"
  FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "saved_searches" ADD CONSTRAINT "saved_searches_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "viewing_slots" ADD CONSTRAINT "viewing_slots_property_id_fkey"
  FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "viewing_requests" ADD CONSTRAINT "viewing_requests_slot_id_fkey"
  FOREIGN KEY ("slot_id") REFERENCES "viewing_slots"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "viewing_requests" ADD CONSTRAINT "viewing_requests_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
