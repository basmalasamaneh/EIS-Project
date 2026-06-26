-- =============================================================
-- EIS Full Schema — single idempotent setup file
-- Run this ONE file in Supabase SQL Editor (safe to re-run).
-- Combines 001 + 003 columns so all backend INSERTs succeed.
-- =============================================================

-- ─── ENUM TYPES ───────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE user_gender AS ENUM ('male', 'female', 'other');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('user', 'admin', 'dispatcher');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE report_source AS ENUM ('mobile', 'ai', 'mobile_emergency');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE report_severity AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE report_status AS ENUM ('pending', 'approved', 'rejected', 'dispatched');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE dispatch_status AS ENUM ('pending', 'notified', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE agency_type AS ENUM ('ambulance', 'fire', 'police', 'insurance', 'civil_defense');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ─── USERS TABLE ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id                             serial PRIMARY KEY,
  first_name                     text NOT NULL,
  last_name                      text NOT NULL,
  phone                          text NOT NULL UNIQUE,
  password_hash                  text NOT NULL,
  -- Photo (legacy path + unified public URL)
  photo_path                     text,
  photo_url                      text,
  -- Date of birth (legacy + unified)
  dob                            date,
  date_of_birth                  date,
  gender                         user_gender,
  -- Emergency contact (legacy single + unified fields)
  emergency_contact              text,
  emergency_contact_name         text,
  emergency_contact_phone        text,
  emergency_contact_relationship text,
  -- Medical (legacy JSONB + unified flat fields)
  medical_conditions             jsonb,
  blood_type                     text,
  chronic_disease                text,
  medical_notes                  text,
  drug_allergies                 text,
  current_medications            text,
  -- Vehicle (legacy number + unified fields)
  vehicle_number                 text,
  vehicle_plate                  text,
  vehicle_type                   text,
  vehicle_color                  text,
  vehicle_year                   text,
  -- Settings
  gps_enabled                    boolean DEFAULT false,
  completed_steps                text[] DEFAULT '{}',
  account_activated              boolean NOT NULL DEFAULT false,
  -- Password reset
  password_reset_token           text,
  password_reset_expires         timestamptz,
  -- Role
  role                           user_role DEFAULT 'user',
  -- Timestamps
  created_at                     timestamptz DEFAULT now(),
  updated_at                     timestamptz NOT NULL DEFAULT now()
);

-- ─── REPORTS TABLE ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reports (
  id                   serial PRIMARY KEY,
  user_id              integer REFERENCES users(id) ON DELETE SET NULL,
  source               report_source NOT NULL,
  title                text,
  description          text,
  -- Location (legacy JSONB + unified flat fields)
  location             jsonb,
  address              text,
  latitude             double precision,
  longitude            double precision,
  -- Media (legacy JSONB + unified arrays)
  media                jsonb,
  media_urls           jsonb NOT NULL DEFAULT '[]'::jsonb,
  video_url            text,
  -- AI analysis
  ai_results           jsonb,
  damage_estimate      text,
  accident_confidence  numeric,
  detected_people      jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Emergency help request snapshot
  requester_snapshot   jsonb,
  -- Status
  severity             report_severity,
  status               report_status DEFAULT 'pending',
  rejection_reason     text,
  -- Timestamps
  created_at           timestamptz DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

-- â”€â”€â”€ EMERGENCY ALERTS TABLE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
CREATE TABLE IF NOT EXISTS emergency_alerts (
  id            serial PRIMARY KEY,
  driver_id     integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_id    integer,
  plate_number  text NOT NULL,
  request_type  text NOT NULL DEFAULT 'INSTANT_EMERGENCY_ALERT',
  source        text NOT NULL DEFAULT 'EIS_DRIVER_APP',
  status        text NOT NULL DEFAULT 'PENDING',
  latitude      double precision,
  longitude     double precision,
  created_at    timestamptz NOT NULL DEFAULT now(),
  resolved_at   timestamptz,
  notes         text,
  CONSTRAINT emergency_alerts_status_check
    CHECK (status IN ('PENDING', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'))
);

-- ─── DISPATCHES TABLE ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dispatches (
  id           serial PRIMARY KEY,
  report_id    integer REFERENCES reports(id) ON DELETE CASCADE,
  agency       agency_type,
  status       dispatch_status,
  notified_at  timestamptz,
  created_at   timestamptz DEFAULT now()
);

-- ─── KNOWN PERSONS TABLE (face recognition DB) ────────────────
CREATE TABLE IF NOT EXISTS known_persons (
  id          serial PRIMARY KEY,
  name        text,
  external_id text,
  metadata    jsonb,
  created_at  timestamptz DEFAULT now()
);

-- ─── ADD MISSING COLUMNS (safe on existing databases) ─────────
-- Users - unified columns from migration 003
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_url                      text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS date_of_birth                  date;
ALTER TABLE users ADD COLUMN IF NOT EXISTS emergency_contact_name         text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS emergency_contact_phone        text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS emergency_contact_relationship text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS blood_type                     text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS chronic_disease                text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS medical_notes                  text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS drug_allergies                 text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS current_medications            text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS vehicle_plate                  text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS vehicle_type                   text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS vehicle_color                  text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS vehicle_year                   text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS account_activated              boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at                     timestamptz NOT NULL DEFAULT now();

-- Reports - unified columns from migration 003
ALTER TABLE reports ADD COLUMN IF NOT EXISTS title               text;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS address             text;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS latitude            double precision;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS longitude           double precision;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS media_urls          jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS video_url           text;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS damage_estimate     text;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS accident_confidence numeric;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS detected_people     jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS requester_snapshot  jsonb;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS rejection_reason    text;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS updated_at          timestamptz NOT NULL DEFAULT now();

-- ─── SUPABASE STORAGE BUCKET ──────────────────────────────────
-- Creates the "media" bucket (public). Safe to run if it already exists.
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO NOTHING;

-- Public read policy for the media bucket
DO $$ BEGIN
  CREATE POLICY "eis_public_read_media"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'media');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Authenticated upload policy (service role bypasses RLS, this covers anon)
DO $$ BEGIN
  CREATE POLICY "eis_upload_media"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'media');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Delete policy (service role only in practice)
DO $$ BEGIN
  CREATE POLICY "eis_delete_media"
    ON storage.objects FOR DELETE
    USING (bucket_id = 'media');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ─── INDEXES ──────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_phone          ON users (phone);
CREATE INDEX IF NOT EXISTS idx_users_vehicle_plate  ON users (vehicle_plate);
CREATE INDEX IF NOT EXISTS idx_reports_status       ON reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_source       ON reports (source, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_user_id      ON reports (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_location     ON reports (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_dispatches_report    ON dispatches (report_id);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_status_created_at ON emergency_alerts (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_driver_id         ON emergency_alerts (driver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_plate_number      ON emergency_alerts (plate_number);
