-- Emergency alerts created by the EIS Driver App.
-- Safe to re-run in Supabase SQL Editor.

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

ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS driver_id integer REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS vehicle_id integer;
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS plate_number text;
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS request_type text NOT NULL DEFAULT 'INSTANT_EMERGENCY_ALERT';
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'EIS_DRIVER_APP';
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'PENDING';
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS latitude double precision;
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS longitude double precision;
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS resolved_at timestamptz;
ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS notes text;

CREATE INDEX IF NOT EXISTS idx_emergency_alerts_status_created_at
  ON emergency_alerts (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_emergency_alerts_driver_id
  ON emergency_alerts (driver_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_emergency_alerts_plate_number
  ON emergency_alerts (plate_number);
