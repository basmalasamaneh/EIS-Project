-- initial schema with ENUM types for dropdowns

-- Create ENUM types idempotently so migrations can be rerun safely.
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

CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  first_name text NOT NULL,
  last_name text NOT NULL,
  phone text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  photo_path text,
  dob date,
  gender user_gender,
  emergency_contact text,
  medical_conditions jsonb,
  vehicle_number text,
  gps_enabled boolean DEFAULT false,
  completed_steps text[] DEFAULT '{}',
  password_reset_token text,
  password_reset_expires timestamptz,
  role user_role DEFAULT 'user',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id serial PRIMARY KEY,
  user_id integer REFERENCES users(id) ON DELETE SET NULL,
  source report_source NOT NULL,
  description text,
  location jsonb,
  media jsonb,
  ai_results jsonb,
  severity report_severity,
  status report_status DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dispatches (
  id serial PRIMARY KEY,
  report_id integer REFERENCES reports(id) ON DELETE CASCADE,
  agency agency_type,
  status dispatch_status,
  notified_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS known_persons (
  id serial PRIMARY KEY,
  name text,
  external_id text,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);
