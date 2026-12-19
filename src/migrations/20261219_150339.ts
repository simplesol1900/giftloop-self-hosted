import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('en');
  CREATE TYPE "public"."enum_users_member_status" AS ENUM('pending', 'active', 'suspended');
  CREATE TYPE "public"."enum__users_v_version_member_status" AS ENUM('pending', 'active', 'suspended');
  CREATE TYPE "public"."enum_memberships_status" AS ENUM('pending', 'active', 'completed', 'paused');
  CREATE TYPE "public"."enum_memberships_payment_status" AS ENUM('pending', 'submitted', 'paid', 'failed', 'refunded');
  CREATE TYPE "public"."enum_memberships_payment_provider" AS ENUM('manual', 'paystack', 'flutterwave', 'stripe');
  CREATE TYPE "public"."enum__memberships_v_version_status" AS ENUM('pending', 'active', 'completed', 'paused');
  CREATE TYPE "public"."enum__memberships_v_version_payment_status" AS ENUM('pending', 'submitted', 'paid', 'failed', 'refunded');
  CREATE TYPE "public"."enum__memberships_v_version_payment_provider" AS ENUM('manual', 'paystack', 'flutterwave', 'stripe');
  CREATE TYPE "public"."enum_cycle_events_status" AS ENUM('pending', 'approved', 'rejected');
  CREATE TYPE "public"."enum__cycle_events_v_version_status" AS ENUM('pending', 'approved', 'rejected');
  CREATE TYPE "public"."enum_reward_ledger_type" AS ENUM('cycle-reward', 'cashback', 'rejoin', 'maintenance', 'upgrade', 'adjustment');
  CREATE TYPE "public"."enum_reward_ledger_status" AS ENUM('pending', 'approved', 'reversed');
  CREATE TYPE "public"."enum__reward_ledger_v_version_type" AS ENUM('cycle-reward', 'cashback', 'rejoin', 'maintenance', 'upgrade', 'adjustment');
  CREATE TYPE "public"."enum__reward_ledger_v_version_status" AS ENUM('pending', 'approved', 'reversed');
  CREATE TYPE "public"."enum_payout_requests_status" AS ENUM('pending', 'approved', 'processing', 'paid', 'failed', 'rejected');
  CREATE TYPE "public"."enum_payout_requests_payout_method" AS ENUM('mobile-money', 'bank-transfer');
  CREATE TYPE "public"."enum__payout_requests_v_version_status" AS ENUM('pending', 'approved', 'processing', 'paid', 'failed', 'rejected');
  CREATE TYPE "public"."enum__payout_requests_v_version_payout_method" AS ENUM('mobile-money', 'bank-transfer');
  CREATE TYPE "public"."enum_payload_llm_instructions_entity_type" AS ENUM('collection', 'global');
  CREATE TABLE "admins_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "admins" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "admins_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"referral_code" varchar NOT NULL,
  	"sponsor_id" integer,
  	"member_status" "enum_users_member_status" DEFAULT 'pending' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "users_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_users_v_version_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "_users_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar NOT NULL,
  	"version_referral_code" varchar NOT NULL,
  	"version_sponsor_id" integer,
  	"version_member_status" "enum__users_v_version_member_status" DEFAULT 'pending' NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_email" varchar NOT NULL,
  	"version_reset_password_token" varchar,
  	"version_reset_password_expiration" timestamp(3) with time zone,
  	"version_salt" varchar,
  	"version_hash" varchar,
  	"version_reset_password_requested_at" timestamp(3) with time zone,
  	"version_login_attempts" numeric DEFAULT 0,
  	"version_lock_until" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_users_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "reward_packages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"name" varchar NOT NULL,
  	"code" varchar NOT NULL,
  	"entry_amount" numeric NOT NULL,
  	"cycle_size" numeric DEFAULT 10 NOT NULL,
  	"cycle_reward" numeric NOT NULL,
  	"rejoin_amount" numeric NOT NULL,
  	"maintenance_amount" numeric NOT NULL,
  	"cashback_amount" numeric NOT NULL,
  	"upgrade_amount" numeric NOT NULL,
  	"active" boolean DEFAULT true NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reward_packages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_reward_packages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_name" varchar NOT NULL,
  	"version_code" varchar NOT NULL,
  	"version_entry_amount" numeric NOT NULL,
  	"version_cycle_size" numeric DEFAULT 10 NOT NULL,
  	"version_cycle_reward" numeric NOT NULL,
  	"version_rejoin_amount" numeric NOT NULL,
  	"version_maintenance_amount" numeric NOT NULL,
  	"version_cashback_amount" numeric NOT NULL,
  	"version_upgrade_amount" numeric NOT NULL,
  	"version_active" boolean DEFAULT true NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_reward_packages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "memberships" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar NOT NULL,
  	"member_id" integer NOT NULL,
  	"package_id" integer NOT NULL,
  	"status" "enum_memberships_status" DEFAULT 'pending' NOT NULL,
  	"joined_at" timestamp(3) with time zone NOT NULL,
  	"completed_cycles" numeric DEFAULT 0 NOT NULL,
  	"amount_due" numeric NOT NULL,
  	"payment_status" "enum_memberships_payment_status" DEFAULT 'pending' NOT NULL,
  	"payment_provider" "enum_memberships_payment_provider",
  	"payment_reference" varchar,
  	"settlement_amount_minor" numeric,
  	"paid_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "memberships_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_memberships_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_reference" varchar NOT NULL,
  	"version_member_id" integer NOT NULL,
  	"version_package_id" integer NOT NULL,
  	"version_status" "enum__memberships_v_version_status" DEFAULT 'pending' NOT NULL,
  	"version_joined_at" timestamp(3) with time zone NOT NULL,
  	"version_completed_cycles" numeric DEFAULT 0 NOT NULL,
  	"version_amount_due" numeric NOT NULL,
  	"version_payment_status" "enum__memberships_v_version_payment_status" DEFAULT 'pending' NOT NULL,
  	"version_payment_provider" "enum__memberships_v_version_payment_provider",
  	"version_payment_reference" varchar,
  	"version_settlement_amount_minor" numeric,
  	"version_paid_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_memberships_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "cycle_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar NOT NULL,
  	"member_id" integer NOT NULL,
  	"membership_id" integer NOT NULL,
  	"package_id" integer NOT NULL,
  	"cycle_number" numeric NOT NULL,
  	"verified_positions" numeric NOT NULL,
  	"status" "enum_cycle_events_status" DEFAULT 'pending' NOT NULL,
  	"review_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cycle_events_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_cycle_events_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_reference" varchar NOT NULL,
  	"version_member_id" integer NOT NULL,
  	"version_membership_id" integer NOT NULL,
  	"version_package_id" integer NOT NULL,
  	"version_cycle_number" numeric NOT NULL,
  	"version_verified_positions" numeric NOT NULL,
  	"version_status" "enum__cycle_events_v_version_status" DEFAULT 'pending' NOT NULL,
  	"version_review_note" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_cycle_events_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "reward_ledger" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar NOT NULL,
  	"member_id" integer NOT NULL,
  	"membership_id" integer NOT NULL,
  	"source_member_id" integer,
  	"cycle_event_id" integer,
  	"type" "enum_reward_ledger_type" NOT NULL,
  	"amount" numeric NOT NULL,
  	"level" numeric,
  	"status" "enum_reward_ledger_status" DEFAULT 'pending' NOT NULL,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reward_ledger_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_reward_ledger_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_reference" varchar NOT NULL,
  	"version_member_id" integer NOT NULL,
  	"version_membership_id" integer NOT NULL,
  	"version_source_member_id" integer,
  	"version_cycle_event_id" integer,
  	"version_type" "enum__reward_ledger_v_version_type" NOT NULL,
  	"version_amount" numeric NOT NULL,
  	"version_level" numeric,
  	"version_status" "enum__reward_ledger_v_version_status" DEFAULT 'pending' NOT NULL,
  	"version_note" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_reward_ledger_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payout_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar NOT NULL,
  	"member_id" integer NOT NULL,
  	"amount" numeric NOT NULL,
  	"status" "enum_payout_requests_status" DEFAULT 'pending' NOT NULL,
  	"payout_method" "enum_payout_requests_payout_method" NOT NULL,
  	"account_name" varchar NOT NULL,
  	"account_reference" varchar NOT NULL,
  	"provider_code" varchar NOT NULL,
  	"settlement_amount_minor" numeric,
  	"transfer_recipient_code" varchar,
  	"transfer_code" varchar,
  	"review_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payout_requests_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_payout_requests_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_reference" varchar NOT NULL,
  	"version_member_id" integer NOT NULL,
  	"version_amount" numeric NOT NULL,
  	"version_status" "enum__payout_requests_v_version_status" DEFAULT 'pending' NOT NULL,
  	"version_payout_method" "enum__payout_requests_v_version_payout_method" NOT NULL,
  	"version_account_name" varchar NOT NULL,
  	"version_account_reference" varchar NOT NULL,
  	"version_provider_code" varchar NOT NULL,
  	"version_settlement_amount_minor" numeric,
  	"version_transfer_recipient_code" varchar,
  	"version_transfer_code" varchar,
  	"version_review_note" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_payout_requests_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"_h_folders_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"_stored" boolean,
  	"_transforms" jsonb,
  	"original_filename" varchar,
  	"original_url" varchar,
  	"original_mime_type" varchar,
  	"original_filesize" numeric,
  	"original_width" numeric,
  	"original_height" numeric,
  	"original_prefix" varchar,
  	"original__objectkey" varchar,
  	"original__stored" boolean,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "media_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"tags_id" integer,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_media_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_alt" varchar NOT NULL,
  	"version__h_folders_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_url" varchar,
  	"version_thumbnail_u_r_l" varchar,
  	"version_filename" varchar,
  	"version_mime_type" varchar,
  	"version_filesize" numeric,
  	"version_width" numeric,
  	"version_height" numeric,
  	"version__stored" boolean,
  	"version__transforms" jsonb,
  	"version_original_filename" varchar,
  	"version_original_url" varchar,
  	"version_original_mime_type" varchar,
  	"version_original_filesize" numeric,
  	"version_original_width" numeric,
  	"version_original_height" numeric,
  	"version_original_prefix" varchar,
  	"version_original__objectkey" varchar,
  	"version_original__stored" boolean,
  	"version_focal_x" numeric,
  	"version_focal_y" numeric,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_media_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"tags_id" integer,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "folders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_h_folders_id" integer,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "folders_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_folders_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__h_folders_id" integer,
  	"version_name" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_folders_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_h_tags_id" integer,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tags_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_tags_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__h_tags_id" integer,
  	"version_name" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_tags_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer,
  	"reward_packages_id" integer,
  	"memberships_id" integer,
  	"cycle_events_id" integer,
  	"reward_ledger_id" integer,
  	"payout_requests_id" integer,
  	"media_id" integer,
  	"folders_id" integer,
  	"tags_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions" (
  	"id" varchar PRIMARY KEY NOT NULL,
  	"entity_slug" varchar NOT NULL,
  	"entity_type" "enum_payload_llm_instructions_entity_type" NOT NULL,
  	"additional_instructions" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" varchar NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payment_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"usd_to_ghs_rate" numeric,
  	"payments_enabled" boolean DEFAULT false NOT NULL,
  	"payouts_enabled" boolean DEFAULT false NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "payment_settings_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_payment_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_usd_to_ghs_rate" numeric,
  	"version_payments_enabled" boolean DEFAULT false NOT NULL,
  	"version_payouts_enabled" boolean DEFAULT false NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_payment_settings_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  ALTER TABLE "admins_sessions" ADD CONSTRAINT "admins_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_sponsor_id_users_id_fk" FOREIGN KEY ("sponsor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_version_sessions" ADD CONSTRAINT "_users_v_version_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_users_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v" ADD CONSTRAINT "_users_v_parent_id_users_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_users_v" ADD CONSTRAINT "_users_v_version_sponsor_id_users_id_fk" FOREIGN KEY ("version_sponsor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_users_v_rels" ADD CONSTRAINT "_users_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_users_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_rels" ADD CONSTRAINT "_users_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_rels" ADD CONSTRAINT "_users_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reward_packages_rels" ADD CONSTRAINT "reward_packages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reward_packages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reward_packages_rels" ADD CONSTRAINT "reward_packages_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reward_packages_rels" ADD CONSTRAINT "reward_packages_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reward_packages_v" ADD CONSTRAINT "_reward_packages_v_parent_id_reward_packages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reward_packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_packages_v_rels" ADD CONSTRAINT "_reward_packages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_reward_packages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reward_packages_v_rels" ADD CONSTRAINT "_reward_packages_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reward_packages_v_rels" ADD CONSTRAINT "_reward_packages_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "memberships" ADD CONSTRAINT "memberships_member_id_users_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "memberships" ADD CONSTRAINT "memberships_package_id_reward_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."reward_packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "memberships_rels" ADD CONSTRAINT "memberships_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."memberships"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "memberships_rels" ADD CONSTRAINT "memberships_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "memberships_rels" ADD CONSTRAINT "memberships_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_memberships_v" ADD CONSTRAINT "_memberships_v_parent_id_memberships_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."memberships"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_memberships_v" ADD CONSTRAINT "_memberships_v_version_member_id_users_id_fk" FOREIGN KEY ("version_member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_memberships_v" ADD CONSTRAINT "_memberships_v_version_package_id_reward_packages_id_fk" FOREIGN KEY ("version_package_id") REFERENCES "public"."reward_packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_memberships_v_rels" ADD CONSTRAINT "_memberships_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_memberships_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_memberships_v_rels" ADD CONSTRAINT "_memberships_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_memberships_v_rels" ADD CONSTRAINT "_memberships_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cycle_events" ADD CONSTRAINT "cycle_events_member_id_users_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cycle_events" ADD CONSTRAINT "cycle_events_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cycle_events" ADD CONSTRAINT "cycle_events_package_id_reward_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."reward_packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cycle_events_rels" ADD CONSTRAINT "cycle_events_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cycle_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cycle_events_rels" ADD CONSTRAINT "cycle_events_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cycle_events_rels" ADD CONSTRAINT "cycle_events_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cycle_events_v" ADD CONSTRAINT "_cycle_events_v_parent_id_cycle_events_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cycle_events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cycle_events_v" ADD CONSTRAINT "_cycle_events_v_version_member_id_users_id_fk" FOREIGN KEY ("version_member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cycle_events_v" ADD CONSTRAINT "_cycle_events_v_version_membership_id_memberships_id_fk" FOREIGN KEY ("version_membership_id") REFERENCES "public"."memberships"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cycle_events_v" ADD CONSTRAINT "_cycle_events_v_version_package_id_reward_packages_id_fk" FOREIGN KEY ("version_package_id") REFERENCES "public"."reward_packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cycle_events_v_rels" ADD CONSTRAINT "_cycle_events_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_cycle_events_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cycle_events_v_rels" ADD CONSTRAINT "_cycle_events_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cycle_events_v_rels" ADD CONSTRAINT "_cycle_events_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reward_ledger" ADD CONSTRAINT "reward_ledger_member_id_users_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reward_ledger" ADD CONSTRAINT "reward_ledger_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reward_ledger" ADD CONSTRAINT "reward_ledger_source_member_id_users_id_fk" FOREIGN KEY ("source_member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reward_ledger" ADD CONSTRAINT "reward_ledger_cycle_event_id_cycle_events_id_fk" FOREIGN KEY ("cycle_event_id") REFERENCES "public"."cycle_events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reward_ledger_rels" ADD CONSTRAINT "reward_ledger_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reward_ledger"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reward_ledger_rels" ADD CONSTRAINT "reward_ledger_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reward_ledger_rels" ADD CONSTRAINT "reward_ledger_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reward_ledger_v" ADD CONSTRAINT "_reward_ledger_v_parent_id_reward_ledger_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reward_ledger"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_ledger_v" ADD CONSTRAINT "_reward_ledger_v_version_member_id_users_id_fk" FOREIGN KEY ("version_member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_ledger_v" ADD CONSTRAINT "_reward_ledger_v_version_membership_id_memberships_id_fk" FOREIGN KEY ("version_membership_id") REFERENCES "public"."memberships"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_ledger_v" ADD CONSTRAINT "_reward_ledger_v_version_source_member_id_users_id_fk" FOREIGN KEY ("version_source_member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_ledger_v" ADD CONSTRAINT "_reward_ledger_v_version_cycle_event_id_cycle_events_id_fk" FOREIGN KEY ("version_cycle_event_id") REFERENCES "public"."cycle_events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_ledger_v_rels" ADD CONSTRAINT "_reward_ledger_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_reward_ledger_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reward_ledger_v_rels" ADD CONSTRAINT "_reward_ledger_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reward_ledger_v_rels" ADD CONSTRAINT "_reward_ledger_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_member_id_users_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payout_requests_rels" ADD CONSTRAINT "payout_requests_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payout_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payout_requests_rels" ADD CONSTRAINT "payout_requests_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payout_requests_rels" ADD CONSTRAINT "payout_requests_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_payout_requests_v" ADD CONSTRAINT "_payout_requests_v_parent_id_payout_requests_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payout_requests"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_payout_requests_v" ADD CONSTRAINT "_payout_requests_v_version_member_id_users_id_fk" FOREIGN KEY ("version_member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_payout_requests_v_rels" ADD CONSTRAINT "_payout_requests_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_payout_requests_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_payout_requests_v_rels" ADD CONSTRAINT "_payout_requests_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_payout_requests_v_rels" ADD CONSTRAINT "_payout_requests_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media" ADD CONSTRAINT "media__h_folders_id_folders_id_fk" FOREIGN KEY ("_h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v" ADD CONSTRAINT "_media_v_parent_id_media_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_media_v" ADD CONSTRAINT "_media_v_version__h_folders_id_folders_id_fk" FOREIGN KEY ("version__h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_media_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "folders" ADD CONSTRAINT "folders__h_folders_id_folders_id_fk" FOREIGN KEY ("_h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "folders_rels" ADD CONSTRAINT "folders_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "folders_rels" ADD CONSTRAINT "folders_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "folders_rels" ADD CONSTRAINT "folders_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_folders_v" ADD CONSTRAINT "_folders_v_parent_id_folders_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_folders_v" ADD CONSTRAINT "_folders_v_version__h_folders_id_folders_id_fk" FOREIGN KEY ("version__h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_folders_v_rels" ADD CONSTRAINT "_folders_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_folders_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_folders_v_rels" ADD CONSTRAINT "_folders_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_folders_v_rels" ADD CONSTRAINT "_folders_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tags" ADD CONSTRAINT "tags__h_tags_id_tags_id_fk" FOREIGN KEY ("_h_tags_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tags_rels" ADD CONSTRAINT "tags_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tags_rels" ADD CONSTRAINT "tags_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tags_rels" ADD CONSTRAINT "tags_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tags_v" ADD CONSTRAINT "_tags_v_parent_id_tags_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tags_v" ADD CONSTRAINT "_tags_v_version__h_tags_id_tags_id_fk" FOREIGN KEY ("version__h_tags_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tags_v_rels" ADD CONSTRAINT "_tags_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_tags_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tags_v_rels" ADD CONSTRAINT "_tags_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tags_v_rels" ADD CONSTRAINT "_tags_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reward_packages_fk" FOREIGN KEY ("reward_packages_id") REFERENCES "public"."reward_packages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_memberships_fk" FOREIGN KEY ("memberships_id") REFERENCES "public"."memberships"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cycle_events_fk" FOREIGN KEY ("cycle_events_id") REFERENCES "public"."cycle_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reward_ledger_fk" FOREIGN KEY ("reward_ledger_id") REFERENCES "public"."reward_ledger"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payout_requests_fk" FOREIGN KEY ("payout_requests_id") REFERENCES "public"."payout_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_folders_fk" FOREIGN KEY ("folders_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_llm_instructions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payment_settings_rels" ADD CONSTRAINT "payment_settings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payment_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payment_settings_rels" ADD CONSTRAINT "payment_settings_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payment_settings_rels" ADD CONSTRAINT "payment_settings_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_payment_settings_v_rels" ADD CONSTRAINT "_payment_settings_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_payment_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_payment_settings_v_rels" ADD CONSTRAINT "_payment_settings_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_payment_settings_v_rels" ADD CONSTRAINT "_payment_settings_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admins_sessions_order_idx" ON "admins_sessions" USING btree ("_order");
  CREATE INDEX "admins_sessions_parent_id_idx" ON "admins_sessions" USING btree ("_parent_id");
  CREATE INDEX "admins_updated_at_idx" ON "admins" USING btree ("updated_at");
  CREATE INDEX "admins_created_at_idx" ON "admins" USING btree ("created_at");
  CREATE UNIQUE INDEX "admins_email_idx" ON "admins" USING btree ("email");
  CREATE INDEX "admins_rels_order_idx" ON "admins_rels" USING btree ("order");
  CREATE INDEX "admins_rels_parent_idx" ON "admins_rels" USING btree ("parent_id");
  CREATE INDEX "admins_rels_path_idx" ON "admins_rels" USING btree ("path");
  CREATE INDEX "admins_rels_admins_id_idx" ON "admins_rels" USING btree ("admins_id");
  CREATE INDEX "admins_rels_users_id_idx" ON "admins_rels" USING btree ("users_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "users_referral_code_idx" ON "users" USING btree ("referral_code");
  CREATE INDEX "users_sponsor_idx" ON "users" USING btree ("sponsor_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "users_rels_order_idx" ON "users_rels" USING btree ("order");
  CREATE INDEX "users_rels_parent_idx" ON "users_rels" USING btree ("parent_id");
  CREATE INDEX "users_rels_path_idx" ON "users_rels" USING btree ("path");
  CREATE INDEX "users_rels_admins_id_idx" ON "users_rels" USING btree ("admins_id");
  CREATE INDEX "users_rels_users_id_idx" ON "users_rels" USING btree ("users_id");
  CREATE INDEX "_users_v_version_sessions_order_idx" ON "_users_v_version_sessions" USING btree ("_order");
  CREATE INDEX "_users_v_version_sessions_parent_id_idx" ON "_users_v_version_sessions" USING btree ("_parent_id");
  CREATE INDEX "_users_v_parent_idx" ON "_users_v" USING btree ("parent_id");
  CREATE INDEX "_users_v_version_version_referral_code_idx" ON "_users_v" USING btree ("version_referral_code");
  CREATE INDEX "_users_v_version_version_sponsor_idx" ON "_users_v" USING btree ("version_sponsor_id");
  CREATE INDEX "_users_v_version_version_updated_at_idx" ON "_users_v" USING btree ("version_updated_at");
  CREATE INDEX "_users_v_version_version_created_at_idx" ON "_users_v" USING btree ("version_created_at");
  CREATE INDEX "_users_v_version_version_email_idx" ON "_users_v" USING btree ("version_email");
  CREATE INDEX "_users_v_created_at_idx" ON "_users_v" USING btree ("created_at");
  CREATE INDEX "_users_v_updated_at_idx" ON "_users_v" USING btree ("updated_at");
  CREATE INDEX "_users_v_rels_order_idx" ON "_users_v_rels" USING btree ("order");
  CREATE INDEX "_users_v_rels_parent_idx" ON "_users_v_rels" USING btree ("parent_id");
  CREATE INDEX "_users_v_rels_path_idx" ON "_users_v_rels" USING btree ("path");
  CREATE INDEX "_users_v_rels_admins_id_idx" ON "_users_v_rels" USING btree ("admins_id");
  CREATE INDEX "_users_v_rels_users_id_idx" ON "_users_v_rels" USING btree ("users_id");
  CREATE INDEX "reward_packages__order_idx" ON "reward_packages" USING btree ("_order");
  CREATE UNIQUE INDEX "reward_packages_code_idx" ON "reward_packages" USING btree ("code");
  CREATE INDEX "reward_packages_updated_at_idx" ON "reward_packages" USING btree ("updated_at");
  CREATE INDEX "reward_packages_created_at_idx" ON "reward_packages" USING btree ("created_at");
  CREATE INDEX "reward_packages_rels_order_idx" ON "reward_packages_rels" USING btree ("order");
  CREATE INDEX "reward_packages_rels_parent_idx" ON "reward_packages_rels" USING btree ("parent_id");
  CREATE INDEX "reward_packages_rels_path_idx" ON "reward_packages_rels" USING btree ("path");
  CREATE INDEX "reward_packages_rels_admins_id_idx" ON "reward_packages_rels" USING btree ("admins_id");
  CREATE INDEX "reward_packages_rels_users_id_idx" ON "reward_packages_rels" USING btree ("users_id");
  CREATE INDEX "_reward_packages_v_parent_idx" ON "_reward_packages_v" USING btree ("parent_id");
  CREATE INDEX "_reward_packages_v_version_version__order_idx" ON "_reward_packages_v" USING btree ("version__order");
  CREATE INDEX "_reward_packages_v_version_version_code_idx" ON "_reward_packages_v" USING btree ("version_code");
  CREATE INDEX "_reward_packages_v_version_version_updated_at_idx" ON "_reward_packages_v" USING btree ("version_updated_at");
  CREATE INDEX "_reward_packages_v_version_version_created_at_idx" ON "_reward_packages_v" USING btree ("version_created_at");
  CREATE INDEX "_reward_packages_v_created_at_idx" ON "_reward_packages_v" USING btree ("created_at");
  CREATE INDEX "_reward_packages_v_updated_at_idx" ON "_reward_packages_v" USING btree ("updated_at");
  CREATE INDEX "_reward_packages_v_rels_order_idx" ON "_reward_packages_v_rels" USING btree ("order");
  CREATE INDEX "_reward_packages_v_rels_parent_idx" ON "_reward_packages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_reward_packages_v_rels_path_idx" ON "_reward_packages_v_rels" USING btree ("path");
  CREATE INDEX "_reward_packages_v_rels_admins_id_idx" ON "_reward_packages_v_rels" USING btree ("admins_id");
  CREATE INDEX "_reward_packages_v_rels_users_id_idx" ON "_reward_packages_v_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "memberships_reference_idx" ON "memberships" USING btree ("reference");
  CREATE INDEX "memberships_member_idx" ON "memberships" USING btree ("member_id");
  CREATE INDEX "memberships_package_idx" ON "memberships" USING btree ("package_id");
  CREATE INDEX "memberships_payment_reference_idx" ON "memberships" USING btree ("payment_reference");
  CREATE INDEX "memberships_updated_at_idx" ON "memberships" USING btree ("updated_at");
  CREATE INDEX "memberships_created_at_idx" ON "memberships" USING btree ("created_at");
  CREATE INDEX "memberships_rels_order_idx" ON "memberships_rels" USING btree ("order");
  CREATE INDEX "memberships_rels_parent_idx" ON "memberships_rels" USING btree ("parent_id");
  CREATE INDEX "memberships_rels_path_idx" ON "memberships_rels" USING btree ("path");
  CREATE INDEX "memberships_rels_admins_id_idx" ON "memberships_rels" USING btree ("admins_id");
  CREATE INDEX "memberships_rels_users_id_idx" ON "memberships_rels" USING btree ("users_id");
  CREATE INDEX "_memberships_v_parent_idx" ON "_memberships_v" USING btree ("parent_id");
  CREATE INDEX "_memberships_v_version_version_reference_idx" ON "_memberships_v" USING btree ("version_reference");
  CREATE INDEX "_memberships_v_version_version_member_idx" ON "_memberships_v" USING btree ("version_member_id");
  CREATE INDEX "_memberships_v_version_version_package_idx" ON "_memberships_v" USING btree ("version_package_id");
  CREATE INDEX "_memberships_v_version_version_payment_reference_idx" ON "_memberships_v" USING btree ("version_payment_reference");
  CREATE INDEX "_memberships_v_version_version_updated_at_idx" ON "_memberships_v" USING btree ("version_updated_at");
  CREATE INDEX "_memberships_v_version_version_created_at_idx" ON "_memberships_v" USING btree ("version_created_at");
  CREATE INDEX "_memberships_v_created_at_idx" ON "_memberships_v" USING btree ("created_at");
  CREATE INDEX "_memberships_v_updated_at_idx" ON "_memberships_v" USING btree ("updated_at");
  CREATE INDEX "_memberships_v_rels_order_idx" ON "_memberships_v_rels" USING btree ("order");
  CREATE INDEX "_memberships_v_rels_parent_idx" ON "_memberships_v_rels" USING btree ("parent_id");
  CREATE INDEX "_memberships_v_rels_path_idx" ON "_memberships_v_rels" USING btree ("path");
  CREATE INDEX "_memberships_v_rels_admins_id_idx" ON "_memberships_v_rels" USING btree ("admins_id");
  CREATE INDEX "_memberships_v_rels_users_id_idx" ON "_memberships_v_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "cycle_events_reference_idx" ON "cycle_events" USING btree ("reference");
  CREATE INDEX "cycle_events_member_idx" ON "cycle_events" USING btree ("member_id");
  CREATE INDEX "cycle_events_membership_idx" ON "cycle_events" USING btree ("membership_id");
  CREATE INDEX "cycle_events_package_idx" ON "cycle_events" USING btree ("package_id");
  CREATE INDEX "cycle_events_updated_at_idx" ON "cycle_events" USING btree ("updated_at");
  CREATE INDEX "cycle_events_created_at_idx" ON "cycle_events" USING btree ("created_at");
  CREATE INDEX "cycle_events_rels_order_idx" ON "cycle_events_rels" USING btree ("order");
  CREATE INDEX "cycle_events_rels_parent_idx" ON "cycle_events_rels" USING btree ("parent_id");
  CREATE INDEX "cycle_events_rels_path_idx" ON "cycle_events_rels" USING btree ("path");
  CREATE INDEX "cycle_events_rels_admins_id_idx" ON "cycle_events_rels" USING btree ("admins_id");
  CREATE INDEX "cycle_events_rels_users_id_idx" ON "cycle_events_rels" USING btree ("users_id");
  CREATE INDEX "_cycle_events_v_parent_idx" ON "_cycle_events_v" USING btree ("parent_id");
  CREATE INDEX "_cycle_events_v_version_version_reference_idx" ON "_cycle_events_v" USING btree ("version_reference");
  CREATE INDEX "_cycle_events_v_version_version_member_idx" ON "_cycle_events_v" USING btree ("version_member_id");
  CREATE INDEX "_cycle_events_v_version_version_membership_idx" ON "_cycle_events_v" USING btree ("version_membership_id");
  CREATE INDEX "_cycle_events_v_version_version_package_idx" ON "_cycle_events_v" USING btree ("version_package_id");
  CREATE INDEX "_cycle_events_v_version_version_updated_at_idx" ON "_cycle_events_v" USING btree ("version_updated_at");
  CREATE INDEX "_cycle_events_v_version_version_created_at_idx" ON "_cycle_events_v" USING btree ("version_created_at");
  CREATE INDEX "_cycle_events_v_created_at_idx" ON "_cycle_events_v" USING btree ("created_at");
  CREATE INDEX "_cycle_events_v_updated_at_idx" ON "_cycle_events_v" USING btree ("updated_at");
  CREATE INDEX "_cycle_events_v_rels_order_idx" ON "_cycle_events_v_rels" USING btree ("order");
  CREATE INDEX "_cycle_events_v_rels_parent_idx" ON "_cycle_events_v_rels" USING btree ("parent_id");
  CREATE INDEX "_cycle_events_v_rels_path_idx" ON "_cycle_events_v_rels" USING btree ("path");
  CREATE INDEX "_cycle_events_v_rels_admins_id_idx" ON "_cycle_events_v_rels" USING btree ("admins_id");
  CREATE INDEX "_cycle_events_v_rels_users_id_idx" ON "_cycle_events_v_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "reward_ledger_reference_idx" ON "reward_ledger" USING btree ("reference");
  CREATE INDEX "reward_ledger_member_idx" ON "reward_ledger" USING btree ("member_id");
  CREATE INDEX "reward_ledger_membership_idx" ON "reward_ledger" USING btree ("membership_id");
  CREATE INDEX "reward_ledger_source_member_idx" ON "reward_ledger" USING btree ("source_member_id");
  CREATE INDEX "reward_ledger_cycle_event_idx" ON "reward_ledger" USING btree ("cycle_event_id");
  CREATE INDEX "reward_ledger_updated_at_idx" ON "reward_ledger" USING btree ("updated_at");
  CREATE INDEX "reward_ledger_created_at_idx" ON "reward_ledger" USING btree ("created_at");
  CREATE INDEX "reward_ledger_rels_order_idx" ON "reward_ledger_rels" USING btree ("order");
  CREATE INDEX "reward_ledger_rels_parent_idx" ON "reward_ledger_rels" USING btree ("parent_id");
  CREATE INDEX "reward_ledger_rels_path_idx" ON "reward_ledger_rels" USING btree ("path");
  CREATE INDEX "reward_ledger_rels_admins_id_idx" ON "reward_ledger_rels" USING btree ("admins_id");
  CREATE INDEX "reward_ledger_rels_users_id_idx" ON "reward_ledger_rels" USING btree ("users_id");
  CREATE INDEX "_reward_ledger_v_parent_idx" ON "_reward_ledger_v" USING btree ("parent_id");
  CREATE INDEX "_reward_ledger_v_version_version_reference_idx" ON "_reward_ledger_v" USING btree ("version_reference");
  CREATE INDEX "_reward_ledger_v_version_version_member_idx" ON "_reward_ledger_v" USING btree ("version_member_id");
  CREATE INDEX "_reward_ledger_v_version_version_membership_idx" ON "_reward_ledger_v" USING btree ("version_membership_id");
  CREATE INDEX "_reward_ledger_v_version_version_source_member_idx" ON "_reward_ledger_v" USING btree ("version_source_member_id");
  CREATE INDEX "_reward_ledger_v_version_version_cycle_event_idx" ON "_reward_ledger_v" USING btree ("version_cycle_event_id");
  CREATE INDEX "_reward_ledger_v_version_version_updated_at_idx" ON "_reward_ledger_v" USING btree ("version_updated_at");
  CREATE INDEX "_reward_ledger_v_version_version_created_at_idx" ON "_reward_ledger_v" USING btree ("version_created_at");
  CREATE INDEX "_reward_ledger_v_created_at_idx" ON "_reward_ledger_v" USING btree ("created_at");
  CREATE INDEX "_reward_ledger_v_updated_at_idx" ON "_reward_ledger_v" USING btree ("updated_at");
  CREATE INDEX "_reward_ledger_v_rels_order_idx" ON "_reward_ledger_v_rels" USING btree ("order");
  CREATE INDEX "_reward_ledger_v_rels_parent_idx" ON "_reward_ledger_v_rels" USING btree ("parent_id");
  CREATE INDEX "_reward_ledger_v_rels_path_idx" ON "_reward_ledger_v_rels" USING btree ("path");
  CREATE INDEX "_reward_ledger_v_rels_admins_id_idx" ON "_reward_ledger_v_rels" USING btree ("admins_id");
  CREATE INDEX "_reward_ledger_v_rels_users_id_idx" ON "_reward_ledger_v_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "payout_requests_reference_idx" ON "payout_requests" USING btree ("reference");
  CREATE INDEX "payout_requests_member_idx" ON "payout_requests" USING btree ("member_id");
  CREATE INDEX "payout_requests_updated_at_idx" ON "payout_requests" USING btree ("updated_at");
  CREATE INDEX "payout_requests_created_at_idx" ON "payout_requests" USING btree ("created_at");
  CREATE INDEX "payout_requests_rels_order_idx" ON "payout_requests_rels" USING btree ("order");
  CREATE INDEX "payout_requests_rels_parent_idx" ON "payout_requests_rels" USING btree ("parent_id");
  CREATE INDEX "payout_requests_rels_path_idx" ON "payout_requests_rels" USING btree ("path");
  CREATE INDEX "payout_requests_rels_admins_id_idx" ON "payout_requests_rels" USING btree ("admins_id");
  CREATE INDEX "payout_requests_rels_users_id_idx" ON "payout_requests_rels" USING btree ("users_id");
  CREATE INDEX "_payout_requests_v_parent_idx" ON "_payout_requests_v" USING btree ("parent_id");
  CREATE INDEX "_payout_requests_v_version_version_reference_idx" ON "_payout_requests_v" USING btree ("version_reference");
  CREATE INDEX "_payout_requests_v_version_version_member_idx" ON "_payout_requests_v" USING btree ("version_member_id");
  CREATE INDEX "_payout_requests_v_version_version_updated_at_idx" ON "_payout_requests_v" USING btree ("version_updated_at");
  CREATE INDEX "_payout_requests_v_version_version_created_at_idx" ON "_payout_requests_v" USING btree ("version_created_at");
  CREATE INDEX "_payout_requests_v_created_at_idx" ON "_payout_requests_v" USING btree ("created_at");
  CREATE INDEX "_payout_requests_v_updated_at_idx" ON "_payout_requests_v" USING btree ("updated_at");
  CREATE INDEX "_payout_requests_v_rels_order_idx" ON "_payout_requests_v_rels" USING btree ("order");
  CREATE INDEX "_payout_requests_v_rels_parent_idx" ON "_payout_requests_v_rels" USING btree ("parent_id");
  CREATE INDEX "_payout_requests_v_rels_path_idx" ON "_payout_requests_v_rels" USING btree ("path");
  CREATE INDEX "_payout_requests_v_rels_admins_id_idx" ON "_payout_requests_v_rels" USING btree ("admins_id");
  CREATE INDEX "_payout_requests_v_rels_users_id_idx" ON "_payout_requests_v_rels" USING btree ("users_id");
  CREATE INDEX "media__h_folders_idx" ON "media" USING btree ("_h_folders_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_original_original_filename_idx" ON "media" USING btree ("original_filename");
  CREATE INDEX "media_rels_order_idx" ON "media_rels" USING btree ("order");
  CREATE INDEX "media_rels_parent_idx" ON "media_rels" USING btree ("parent_id");
  CREATE INDEX "media_rels_path_idx" ON "media_rels" USING btree ("path");
  CREATE INDEX "media_rels_tags_id_idx" ON "media_rels" USING btree ("tags_id");
  CREATE INDEX "media_rels_admins_id_idx" ON "media_rels" USING btree ("admins_id");
  CREATE INDEX "media_rels_users_id_idx" ON "media_rels" USING btree ("users_id");
  CREATE INDEX "_media_v_parent_idx" ON "_media_v" USING btree ("parent_id");
  CREATE INDEX "_media_v_version_version__h_folders_idx" ON "_media_v" USING btree ("version__h_folders_id");
  CREATE INDEX "_media_v_version_version_updated_at_idx" ON "_media_v" USING btree ("version_updated_at");
  CREATE INDEX "_media_v_version_version_created_at_idx" ON "_media_v" USING btree ("version_created_at");
  CREATE INDEX "_media_v_version_version_filename_idx" ON "_media_v" USING btree ("version_filename");
  CREATE INDEX "_media_v_version_original_version_original_filename_idx" ON "_media_v" USING btree ("version_original_filename");
  CREATE INDEX "_media_v_created_at_idx" ON "_media_v" USING btree ("created_at");
  CREATE INDEX "_media_v_updated_at_idx" ON "_media_v" USING btree ("updated_at");
  CREATE INDEX "_media_v_rels_order_idx" ON "_media_v_rels" USING btree ("order");
  CREATE INDEX "_media_v_rels_parent_idx" ON "_media_v_rels" USING btree ("parent_id");
  CREATE INDEX "_media_v_rels_path_idx" ON "_media_v_rels" USING btree ("path");
  CREATE INDEX "_media_v_rels_tags_id_idx" ON "_media_v_rels" USING btree ("tags_id");
  CREATE INDEX "_media_v_rels_admins_id_idx" ON "_media_v_rels" USING btree ("admins_id");
  CREATE INDEX "_media_v_rels_users_id_idx" ON "_media_v_rels" USING btree ("users_id");
  CREATE INDEX "folders__h_folders_idx" ON "folders" USING btree ("_h_folders_id");
  CREATE INDEX "folders_updated_at_idx" ON "folders" USING btree ("updated_at");
  CREATE INDEX "folders_created_at_idx" ON "folders" USING btree ("created_at");
  CREATE INDEX "folders_rels_order_idx" ON "folders_rels" USING btree ("order");
  CREATE INDEX "folders_rels_parent_idx" ON "folders_rels" USING btree ("parent_id");
  CREATE INDEX "folders_rels_path_idx" ON "folders_rels" USING btree ("path");
  CREATE INDEX "folders_rels_admins_id_idx" ON "folders_rels" USING btree ("admins_id");
  CREATE INDEX "folders_rels_users_id_idx" ON "folders_rels" USING btree ("users_id");
  CREATE INDEX "_folders_v_parent_idx" ON "_folders_v" USING btree ("parent_id");
  CREATE INDEX "_folders_v_version_version__h_folders_idx" ON "_folders_v" USING btree ("version__h_folders_id");
  CREATE INDEX "_folders_v_version_version_updated_at_idx" ON "_folders_v" USING btree ("version_updated_at");
  CREATE INDEX "_folders_v_version_version_created_at_idx" ON "_folders_v" USING btree ("version_created_at");
  CREATE INDEX "_folders_v_created_at_idx" ON "_folders_v" USING btree ("created_at");
  CREATE INDEX "_folders_v_updated_at_idx" ON "_folders_v" USING btree ("updated_at");
  CREATE INDEX "_folders_v_rels_order_idx" ON "_folders_v_rels" USING btree ("order");
  CREATE INDEX "_folders_v_rels_parent_idx" ON "_folders_v_rels" USING btree ("parent_id");
  CREATE INDEX "_folders_v_rels_path_idx" ON "_folders_v_rels" USING btree ("path");
  CREATE INDEX "_folders_v_rels_admins_id_idx" ON "_folders_v_rels" USING btree ("admins_id");
  CREATE INDEX "_folders_v_rels_users_id_idx" ON "_folders_v_rels" USING btree ("users_id");
  CREATE INDEX "tags__h_tags_idx" ON "tags" USING btree ("_h_tags_id");
  CREATE INDEX "tags_updated_at_idx" ON "tags" USING btree ("updated_at");
  CREATE INDEX "tags_created_at_idx" ON "tags" USING btree ("created_at");
  CREATE INDEX "tags_rels_order_idx" ON "tags_rels" USING btree ("order");
  CREATE INDEX "tags_rels_parent_idx" ON "tags_rels" USING btree ("parent_id");
  CREATE INDEX "tags_rels_path_idx" ON "tags_rels" USING btree ("path");
  CREATE INDEX "tags_rels_admins_id_idx" ON "tags_rels" USING btree ("admins_id");
  CREATE INDEX "tags_rels_users_id_idx" ON "tags_rels" USING btree ("users_id");
  CREATE INDEX "_tags_v_parent_idx" ON "_tags_v" USING btree ("parent_id");
  CREATE INDEX "_tags_v_version_version__h_tags_idx" ON "_tags_v" USING btree ("version__h_tags_id");
  CREATE INDEX "_tags_v_version_version_updated_at_idx" ON "_tags_v" USING btree ("version_updated_at");
  CREATE INDEX "_tags_v_version_version_created_at_idx" ON "_tags_v" USING btree ("version_created_at");
  CREATE INDEX "_tags_v_created_at_idx" ON "_tags_v" USING btree ("created_at");
  CREATE INDEX "_tags_v_updated_at_idx" ON "_tags_v" USING btree ("updated_at");
  CREATE INDEX "_tags_v_rels_order_idx" ON "_tags_v_rels" USING btree ("order");
  CREATE INDEX "_tags_v_rels_parent_idx" ON "_tags_v_rels" USING btree ("parent_id");
  CREATE INDEX "_tags_v_rels_path_idx" ON "_tags_v_rels" USING btree ("path");
  CREATE INDEX "_tags_v_rels_admins_id_idx" ON "_tags_v_rels" USING btree ("admins_id");
  CREATE INDEX "_tags_v_rels_users_id_idx" ON "_tags_v_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_admins_id_idx" ON "payload_locked_documents_rels" USING btree ("admins_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_reward_packages_id_idx" ON "payload_locked_documents_rels" USING btree ("reward_packages_id");
  CREATE INDEX "payload_locked_documents_rels_memberships_id_idx" ON "payload_locked_documents_rels" USING btree ("memberships_id");
  CREATE INDEX "payload_locked_documents_rels_cycle_events_id_idx" ON "payload_locked_documents_rels" USING btree ("cycle_events_id");
  CREATE INDEX "payload_locked_documents_rels_reward_ledger_id_idx" ON "payload_locked_documents_rels" USING btree ("reward_ledger_id");
  CREATE INDEX "payload_locked_documents_rels_payout_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("payout_requests_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_folders_id_idx" ON "payload_locked_documents_rels" USING btree ("folders_id");
  CREATE INDEX "payload_locked_documents_rels_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("tags_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_admins_id_idx" ON "payload_preferences_rels" USING btree ("admins_id");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_entity_slug_idx" ON "payload_llm_instructions" USING btree ("entity_slug");
  CREATE INDEX "payload_llm_instructions_updated_at_idx" ON "payload_llm_instructions" USING btree ("updated_at");
  CREATE INDEX "payload_llm_instructions_created_at_idx" ON "payload_llm_instructions" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_rels_order_idx" ON "payload_llm_instructions_rels" USING btree ("order");
  CREATE INDEX "payload_llm_instructions_rels_parent_idx" ON "payload_llm_instructions_rels" USING btree ("parent_id");
  CREATE INDEX "payload_llm_instructions_rels_path_idx" ON "payload_llm_instructions_rels" USING btree ("path");
  CREATE INDEX "payload_llm_instructions_rels_admins_id_idx" ON "payload_llm_instructions_rels" USING btree ("admins_id");
  CREATE INDEX "payload_llm_instructions_rels_users_id_idx" ON "payload_llm_instructions_rels" USING btree ("users_id");
  CREATE INDEX "payment_settings_rels_order_idx" ON "payment_settings_rels" USING btree ("order");
  CREATE INDEX "payment_settings_rels_parent_idx" ON "payment_settings_rels" USING btree ("parent_id");
  CREATE INDEX "payment_settings_rels_path_idx" ON "payment_settings_rels" USING btree ("path");
  CREATE INDEX "payment_settings_rels_admins_id_idx" ON "payment_settings_rels" USING btree ("admins_id");
  CREATE INDEX "payment_settings_rels_users_id_idx" ON "payment_settings_rels" USING btree ("users_id");
  CREATE INDEX "_payment_settings_v_created_at_idx" ON "_payment_settings_v" USING btree ("created_at");
  CREATE INDEX "_payment_settings_v_updated_at_idx" ON "_payment_settings_v" USING btree ("updated_at");
  CREATE INDEX "_payment_settings_v_rels_order_idx" ON "_payment_settings_v_rels" USING btree ("order");
  CREATE INDEX "_payment_settings_v_rels_parent_idx" ON "_payment_settings_v_rels" USING btree ("parent_id");
  CREATE INDEX "_payment_settings_v_rels_path_idx" ON "_payment_settings_v_rels" USING btree ("path");
  CREATE INDEX "_payment_settings_v_rels_admins_id_idx" ON "_payment_settings_v_rels" USING btree ("admins_id");
  CREATE INDEX "_payment_settings_v_rels_users_id_idx" ON "_payment_settings_v_rels" USING btree ("users_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "admins_sessions" CASCADE;
  DROP TABLE "admins" CASCADE;
  DROP TABLE "admins_rels" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "users_rels" CASCADE;
  DROP TABLE "_users_v_version_sessions" CASCADE;
  DROP TABLE "_users_v" CASCADE;
  DROP TABLE "_users_v_rels" CASCADE;
  DROP TABLE "reward_packages" CASCADE;
  DROP TABLE "reward_packages_rels" CASCADE;
  DROP TABLE "_reward_packages_v" CASCADE;
  DROP TABLE "_reward_packages_v_rels" CASCADE;
  DROP TABLE "memberships" CASCADE;
  DROP TABLE "memberships_rels" CASCADE;
  DROP TABLE "_memberships_v" CASCADE;
  DROP TABLE "_memberships_v_rels" CASCADE;
  DROP TABLE "cycle_events" CASCADE;
  DROP TABLE "cycle_events_rels" CASCADE;
  DROP TABLE "_cycle_events_v" CASCADE;
  DROP TABLE "_cycle_events_v_rels" CASCADE;
  DROP TABLE "reward_ledger" CASCADE;
  DROP TABLE "reward_ledger_rels" CASCADE;
  DROP TABLE "_reward_ledger_v" CASCADE;
  DROP TABLE "_reward_ledger_v_rels" CASCADE;
  DROP TABLE "payout_requests" CASCADE;
  DROP TABLE "payout_requests_rels" CASCADE;
  DROP TABLE "_payout_requests_v" CASCADE;
  DROP TABLE "_payout_requests_v_rels" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "media_rels" CASCADE;
  DROP TABLE "_media_v" CASCADE;
  DROP TABLE "_media_v_rels" CASCADE;
  DROP TABLE "folders" CASCADE;
  DROP TABLE "folders_rels" CASCADE;
  DROP TABLE "_folders_v" CASCADE;
  DROP TABLE "_folders_v_rels" CASCADE;
  DROP TABLE "tags" CASCADE;
  DROP TABLE "tags_rels" CASCADE;
  DROP TABLE "_tags_v" CASCADE;
  DROP TABLE "_tags_v_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "payload_llm_instructions" CASCADE;
  DROP TABLE "payload_llm_instructions_rels" CASCADE;
  DROP TABLE "payment_settings" CASCADE;
  DROP TABLE "payment_settings_rels" CASCADE;
  DROP TABLE "_payment_settings_v" CASCADE;
  DROP TABLE "_payment_settings_v_rels" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_users_member_status";
  DROP TYPE "public"."enum__users_v_version_member_status";
  DROP TYPE "public"."enum_memberships_status";
  DROP TYPE "public"."enum_memberships_payment_status";
  DROP TYPE "public"."enum_memberships_payment_provider";
  DROP TYPE "public"."enum__memberships_v_version_status";
  DROP TYPE "public"."enum__memberships_v_version_payment_status";
  DROP TYPE "public"."enum__memberships_v_version_payment_provider";
  DROP TYPE "public"."enum_cycle_events_status";
  DROP TYPE "public"."enum__cycle_events_v_version_status";
  DROP TYPE "public"."enum_reward_ledger_type";
  DROP TYPE "public"."enum_reward_ledger_status";
  DROP TYPE "public"."enum__reward_ledger_v_version_type";
  DROP TYPE "public"."enum__reward_ledger_v_version_status";
  DROP TYPE "public"."enum_payout_requests_status";
  DROP TYPE "public"."enum_payout_requests_payout_method";
  DROP TYPE "public"."enum__payout_requests_v_version_status";
  DROP TYPE "public"."enum__payout_requests_v_version_payout_method";
  DROP TYPE "public"."enum_payload_llm_instructions_entity_type";`)
}
