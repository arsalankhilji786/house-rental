-- Trigram matching for fast partial search on area names.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('tenant', 'home_owner', 'agent', 'admin');

-- CreateEnum
CREATE TYPE "verification_status" AS ENUM ('unverified', 'pending', 'verified', 'rejected');

-- CreateEnum
CREATE TYPE "account_status" AS ENUM ('active', 'suspended');

-- CreateEnum
CREATE TYPE "submitter_role" AS ENUM ('home_owner', 'agent');

-- CreateEnum
CREATE TYPE "document_type" AS ENUM ('property_deed', 'fard', 'allotment_letter', 'utility_bill', 'agency_registration', 'ntn_certificate', 'visiting_card', 'cnic');

-- CreateEnum
CREATE TYPE "document_status" AS ENUM ('pending', 'approved', 'rejected', 'reupload_requested');

-- CreateEnum
CREATE TYPE "lister_type" AS ENUM ('home_owner', 'agent');

-- CreateEnum
CREATE TYPE "property_type" AS ENUM ('house', 'portion', 'apartment', 'villa');

-- CreateEnum
CREATE TYPE "availability_status" AS ENUM ('available', 'rented', 'hidden');

-- CreateEnum
CREATE TYPE "inquiry_status" AS ENUM ('unread', 'read', 'replied');

-- CreateEnum
CREATE TYPE "flag_reason" AS ENUM ('fake_listing', 'wrong_lister_type', 'already_rented', 'scam_or_fraud', 'abusive', 'other');

-- CreateEnum
CREATE TYPE "flag_status" AS ENUM ('open', 'actioned', 'dismissed');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(16) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "user_role" NOT NULL,
    "verification_status" "verification_status" NOT NULL DEFAULT 'unverified',
    "account_status" "account_status" NOT NULL DEFAULT 'active',
    "agency_name" VARCHAR(160),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "token_hash" CHAR(64) NOT NULL,
    "user_id" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("token_hash")
);

-- CreateTable
CREATE TABLE "verification_documents" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role_at_submission" "submitter_role" NOT NULL,
    "document_type" "document_type" NOT NULL,
    "document_number_enc" TEXT,
    "file_url" TEXT NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "sha256" CHAR(64) NOT NULL,
    "status" "document_status" NOT NULL DEFAULT 'pending',
    "rejection_reason" VARCHAR(500),
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_access_logs" (
    "id" BIGSERIAL NOT NULL,
    "document_id" UUID NOT NULL,
    "viewer_id" UUID NOT NULL,
    "viewed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_access_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "properties" (
    "id" UUID NOT NULL,
    "lister_id" UUID NOT NULL,
    "lister_type" "lister_type" NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "description" VARCHAR(5000) NOT NULL,
    "property_type" "property_type" NOT NULL,
    "city" VARCHAR(80) NOT NULL,
    "area" VARCHAR(120) NOT NULL,
    "address" VARCHAR(300) NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "monthly_rent" INTEGER NOT NULL,
    "security_deposit" INTEGER NOT NULL DEFAULT 0,
    "advance_amount" INTEGER NOT NULL DEFAULT 0,
    "advance_terms" VARCHAR(300),
    "bedrooms" SMALLINT NOT NULL,
    "bathrooms" SMALLINT NOT NULL,
    "area_sq_ft" INTEGER NOT NULL,
    "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "availability_status" "availability_status" NOT NULL DEFAULT 'hidden',
    "is_verified_lister" BOOLEAN NOT NULL DEFAULT false,
    "blocked_reason" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inquiries" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "receiver_id" UUID NOT NULL,
    "message" VARCHAR(2000) NOT NULL,
    "contact_shared" BOOLEAN NOT NULL DEFAULT false,
    "status" "inquiry_status" NOT NULL DEFAULT 'unread',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inquiry_replies" (
    "id" UUID NOT NULL,
    "inquiry_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "message" VARCHAR(2000) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inquiry_replies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_flags" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "reporter_id" UUID NOT NULL,
    "reason" "flag_reason" NOT NULL,
    "details" VARCHAR(1000),
    "status" "flag_status" NOT NULL DEFAULT 'open',
    "resolved_by" UUID,
    "resolved_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_flags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_views" (
    "id" BIGSERIAL NOT NULL,
    "property_id" UUID NOT NULL,
    "viewer_id" UUID NOT NULL,
    "viewed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_role_verification_status_idx" ON "users"("role", "verification_status");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "verification_documents_file_url_key" ON "verification_documents"("file_url");

-- CreateIndex
CREATE INDEX "verification_documents_user_id_document_type_created_at_idx" ON "verification_documents"("user_id", "document_type", "created_at");

-- CreateIndex
CREATE INDEX "verification_documents_status_created_at_idx" ON "verification_documents"("status", "created_at");

-- CreateIndex
CREATE INDEX "verification_documents_sha256_idx" ON "verification_documents"("sha256");

-- CreateIndex
CREATE INDEX "verification_documents_reviewed_by_idx" ON "verification_documents"("reviewed_by");

-- CreateIndex
CREATE INDEX "document_access_logs_document_id_viewed_at_idx" ON "document_access_logs"("document_id", "viewed_at");

-- CreateIndex
CREATE INDEX "document_access_logs_viewer_id_idx" ON "document_access_logs"("viewer_id");

-- CreateIndex
CREATE INDEX "properties_lister_id_created_at_idx" ON "properties"("lister_id", "created_at");

-- CreateIndex
CREATE INDEX "properties_availability_status_city_monthly_rent_idx" ON "properties"("availability_status", "city", "monthly_rent");

-- CreateIndex
CREATE INDEX "properties_availability_status_lister_type_created_at_idx" ON "properties"("availability_status", "lister_type", "created_at");

-- CreateIndex
CREATE INDEX "properties_availability_status_bedrooms_idx" ON "properties"("availability_status", "bedrooms");

-- CreateIndex
CREATE INDEX "properties_area_idx" ON "properties" USING GIN ("area" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "properties_amenities_idx" ON "properties" USING GIN ("amenities");

-- CreateIndex
CREATE INDEX "inquiries_receiver_id_status_created_at_idx" ON "inquiries"("receiver_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "inquiries_sender_id_created_at_idx" ON "inquiries"("sender_id", "created_at");

-- CreateIndex
CREATE INDEX "inquiries_property_id_created_at_idx" ON "inquiries"("property_id", "created_at");

-- CreateIndex
CREATE INDEX "inquiry_replies_inquiry_id_created_at_idx" ON "inquiry_replies"("inquiry_id", "created_at");

-- CreateIndex
CREATE INDEX "inquiry_replies_author_id_idx" ON "inquiry_replies"("author_id");

-- CreateIndex
CREATE INDEX "listing_flags_status_created_at_idx" ON "listing_flags"("status", "created_at");

-- CreateIndex
CREATE INDEX "listing_flags_reporter_id_idx" ON "listing_flags"("reporter_id");

-- CreateIndex
CREATE INDEX "listing_flags_resolved_by_idx" ON "listing_flags"("resolved_by");

-- CreateIndex
CREATE UNIQUE INDEX "listing_flags_property_id_reporter_id_key" ON "listing_flags"("property_id", "reporter_id");

-- CreateIndex
CREATE INDEX "contact_views_viewer_id_viewed_at_idx" ON "contact_views"("viewer_id", "viewed_at");

-- CreateIndex
CREATE INDEX "contact_views_property_id_idx" ON "contact_views"("property_id");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_documents" ADD CONSTRAINT "verification_documents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_documents" ADD CONSTRAINT "verification_documents_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_access_logs" ADD CONSTRAINT "document_access_logs_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "verification_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_access_logs" ADD CONSTRAINT "document_access_logs_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_lister_id_fkey" FOREIGN KEY ("lister_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_receiver_id_fkey" FOREIGN KEY ("receiver_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiry_replies" ADD CONSTRAINT "inquiry_replies_inquiry_id_fkey" FOREIGN KEY ("inquiry_id") REFERENCES "inquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiry_replies" ADD CONSTRAINT "inquiry_replies_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_flags" ADD CONSTRAINT "listing_flags_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_flags" ADD CONSTRAINT "listing_flags_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_flags" ADD CONSTRAINT "listing_flags_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_views" ADD CONSTRAINT "contact_views_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_views" ADD CONSTRAINT "contact_views_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

