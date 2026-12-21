-- Monetization enums
CREATE TYPE "payment_type" AS ENUM ('subscription', 'promotion', 'verification_badge', 'contact_plan');
CREATE TYPE "payment_method" AS ENUM ('jazzcash', 'easypaisa', 'bank_transfer', 'manual');
CREATE TYPE "payment_status" AS ENUM ('pending', 'completed', 'failed', 'refunded');
CREATE TYPE "subscription_status" AS ENUM ('active', 'cancelled', 'expired');
CREATE TYPE "promotion_package" AS ENUM ('basic_7d', 'standard_15d', 'premium_30d');
CREATE TYPE "contact_plan_type" AS ENUM ('per_view', 'monthly_unlimited');
CREATE TYPE "service_inquiry_status" AS ENUM ('pending', 'contacted', 'completed');

-- Add monetization fields to users
ALTER TABLE "users" ADD COLUMN "has_paid_badge" BOOLEAN NOT NULL DEFAULT false;

-- Add featured fields to properties
ALTER TABLE "properties" ADD COLUMN "is_featured" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "properties" ADD COLUMN "featured_until" TIMESTAMPTZ(3);

-- Subscription Plans
CREATE TABLE "subscription_plans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(40) NOT NULL,
    "display_name" VARCHAR(80) NOT NULL,
    "monthly_price_pkr" INTEGER NOT NULL,
    "max_listings" INTEGER NOT NULL,
    "featured_listings_per_month" INTEGER NOT NULL DEFAULT 0,
    "analytics_access" BOOLEAN NOT NULL DEFAULT false,
    "priority_support" BOOLEAN NOT NULL DEFAULT false,
    "bulk_upload" BOOLEAN NOT NULL DEFAULT false,
    "agent_branding" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "subscription_plans_name_key" ON "subscription_plans"("name");

-- User Subscriptions
CREATE TABLE "user_subscriptions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "status" "subscription_status" NOT NULL DEFAULT 'active',
    "start_date" TIMESTAMPTZ(3) NOT NULL,
    "end_date" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_subscriptions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "user_subscriptions_user_id_status_idx" ON "user_subscriptions"("user_id", "status");
CREATE INDEX "user_subscriptions_plan_id_idx" ON "user_subscriptions"("plan_id");
CREATE INDEX "user_subscriptions_end_date_idx" ON "user_subscriptions"("end_date");
ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Payments
CREATE TABLE "payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'PKR',
    "type" "payment_type" NOT NULL,
    "reference_id" UUID,
    "method" "payment_method" NOT NULL,
    "status" "payment_status" NOT NULL DEFAULT 'pending',
    "transaction_ref" VARCHAR(200),
    "admin_note" VARCHAR(500),
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "payments_user_id_created_at_idx" ON "payments"("user_id", "created_at");
CREATE INDEX "payments_status_created_at_idx" ON "payments"("status", "created_at");
CREATE INDEX "payments_type_status_idx" ON "payments"("type", "status");
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Promoted Listings
CREATE TABLE "promoted_listings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "property_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "package_type" "promotion_package" NOT NULL,
    "price_paid" INTEGER NOT NULL,
    "start_date" TIMESTAMPTZ(3) NOT NULL,
    "end_date" TIMESTAMPTZ(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "payment_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "promoted_listings_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "promoted_listings_property_id_is_active_idx" ON "promoted_listings"("property_id", "is_active");
CREATE INDEX "promoted_listings_user_id_created_at_idx" ON "promoted_listings"("user_id", "created_at");
CREATE INDEX "promoted_listings_end_date_is_active_idx" ON "promoted_listings"("end_date", "is_active");
ALTER TABLE "promoted_listings" ADD CONSTRAINT "promoted_listings_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "promoted_listings" ADD CONSTRAINT "promoted_listings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Verification Badge Purchases
CREATE TABLE "verification_badge_purchases" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "price_paid" INTEGER NOT NULL,
    "payment_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "verification_badge_purchases_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "verification_badge_purchases_user_id_idx" ON "verification_badge_purchases"("user_id");
ALTER TABLE "verification_badge_purchases" ADD CONSTRAINT "verification_badge_purchases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Tenant Contact Plans
CREATE TABLE "tenant_contact_plans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "type" "contact_plan_type" NOT NULL,
    "remaining_views" INTEGER,
    "start_date" TIMESTAMPTZ(3) NOT NULL,
    "end_date" TIMESTAMPTZ(3),
    "payment_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tenant_contact_plans_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "tenant_contact_plans_user_id_end_date_idx" ON "tenant_contact_plans"("user_id", "end_date");
ALTER TABLE "tenant_contact_plans" ADD CONSTRAINT "tenant_contact_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Property Views (Analytics)
CREATE TABLE "property_views" (
    "id" BIGSERIAL NOT NULL,
    "property_id" UUID NOT NULL,
    "viewer_session_id" VARCHAR(64) NOT NULL,
    "source" VARCHAR(40),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "property_views_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "property_views_property_id_created_at_idx" ON "property_views"("property_id", "created_at");
CREATE INDEX "property_views_viewer_session_id_idx" ON "property_views"("viewer_session_id");
ALTER TABLE "property_views" ADD CONSTRAINT "property_views_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Service Categories
CREATE TABLE "service_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(40) NOT NULL,
    "display_name" VARCHAR(80) NOT NULL,
    "icon" VARCHAR(40) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "service_categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "service_categories_name_key" ON "service_categories"("name");

-- Service Providers
CREATE TABLE "service_providers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "name" VARCHAR(120) NOT NULL,
    "phone" VARCHAR(16) NOT NULL,
    "city" VARCHAR(80) NOT NULL,
    "category_id" UUID NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "cover_image" TEXT,
    "rating" DECIMAL(2,1) NOT NULL DEFAULT 0,
    "review_count" INTEGER NOT NULL DEFAULT 0,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "service_providers_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "service_providers_category_id_city_is_active_idx" ON "service_providers"("category_id", "city", "is_active");
CREATE INDEX "service_providers_city_is_active_idx" ON "service_providers"("city", "is_active");
ALTER TABLE "service_providers" ADD CONSTRAINT "service_providers_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Service Inquiries
CREATE TABLE "service_inquiries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "property_id" UUID,
    "message" VARCHAR(2000) NOT NULL,
    "status" "service_inquiry_status" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "service_inquiries_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "service_inquiries_provider_id_created_at_idx" ON "service_inquiries"("provider_id", "created_at");
CREATE INDEX "service_inquiries_tenant_id_created_at_idx" ON "service_inquiries"("tenant_id", "created_at");
ALTER TABLE "service_inquiries" ADD CONSTRAINT "service_inquiries_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "service_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "service_inquiries" ADD CONSTRAINT "service_inquiries_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Update properties index for featured sorting
CREATE INDEX "properties_availability_status_is_featured_created_at_idx" ON "properties"("availability_status", "is_featured", "created_at");

-- Seed subscription plans
INSERT INTO "subscription_plans" ("name", "display_name", "monthly_price_pkr", "max_listings", "featured_listings_per_month", "analytics_access", "priority_support", "bulk_upload", "agent_branding")
VALUES
  ('free', 'Free', 0, 1, 0, false, false, false, false),
  ('silver', 'Silver', 1500, 5, 1, false, false, false, false),
  ('gold', 'Gold', 3500, 999999, 3, true, true, false, false),
  ('agent_pro', 'Agent Pro', 5000, 999999, 10, true, true, true, true);

-- Seed service categories
INSERT INTO "service_categories" ("name", "display_name", "icon")
VALUES
  ('moving', 'Movers & Packers', 'truck'),
  ('cleaning', 'Cleaning Services', 'sparkles'),
  ('painting', 'Painting Services', 'paint'),
  ('pest_control', 'Pest Control', 'bug'),
  ('security', 'Security Systems', 'shield'),
  ('plumbing', 'Plumbing Services', 'wrench'),
  ('electrical', 'Electrical Services', 'bolt'),
  ('furniture', 'Furniture & Carpentry', 'sofa');
