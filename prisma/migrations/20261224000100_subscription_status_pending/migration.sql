-- Add 'pending' value to subscription_status enum
ALTER TYPE "subscription_status" ADD VALUE IF NOT EXISTS 'pending' BEFORE 'active';
