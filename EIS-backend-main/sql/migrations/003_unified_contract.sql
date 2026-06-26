-- Unified fields used by the backend, government web app, and mobile app.
-- JSON columns stay for flexible model/app details, while these columns support
-- reliable storage, filtering, and display across clients.

alter table users
  add column if not exists photo_url text,
  add column if not exists date_of_birth date,
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_phone text,
  add column if not exists emergency_contact_relationship text,
  add column if not exists blood_type text,
  add column if not exists chronic_disease text,
  add column if not exists medical_notes text,
  add column if not exists drug_allergies text,
  add column if not exists current_medications text,
  add column if not exists vehicle_plate text,
  add column if not exists vehicle_type text,
  add column if not exists vehicle_color text,
  add column if not exists vehicle_year text,
  add column if not exists account_activated boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

update users
set
  photo_url = coalesce(photo_url, photo_path),
  date_of_birth = coalesce(date_of_birth, dob),
  emergency_contact_phone = coalesce(emergency_contact_phone, emergency_contact),
  vehicle_plate = coalesce(vehicle_plate, vehicle_number),
  chronic_disease = coalesce(chronic_disease, medical_conditions->>'chronicDisease'),
  medical_notes = coalesce(medical_notes, medical_conditions->>'otherNotes'),
  account_activated = account_activated or completed_steps @> array['step1','step2','step3','step4']::text[];

alter table reports
  add column if not exists title text,
  add column if not exists address text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists media_urls jsonb not null default '[]'::jsonb,
  add column if not exists video_url text,
  add column if not exists damage_estimate text,
  add column if not exists accident_confidence numeric,
  add column if not exists detected_people jsonb not null default '[]'::jsonb,
  add column if not exists requester_snapshot jsonb,
  add column if not exists rejection_reason text,
  add column if not exists updated_at timestamptz not null default now();

update reports
set
  title = coalesce(title, description, 'Emergency incident'),
  address = coalesce(address, location->>'address'),
  latitude = coalesce(latitude, nullif(location->>'latitude', '')::double precision),
  longitude = coalesce(longitude, nullif(location->>'longitude', '')::double precision),
  media_urls = case
    when media_urls = '[]'::jsonb and media is not null then media
    else media_urls
  end,
  damage_estimate = coalesce(damage_estimate, ai_results->>'damageEstimate'),
  accident_confidence = coalesce(accident_confidence, nullif(ai_results->>'confidence', '')::numeric),
  detected_people = case
    when detected_people = '[]'::jsonb and ai_results ? 'detectedPeople' then ai_results->'detectedPeople'
    else detected_people
  end;

create index if not exists idx_users_phone on users (phone);
create index if not exists idx_users_vehicle_plate on users (vehicle_plate);
create index if not exists idx_reports_status_created_at_v2 on reports (status, created_at desc);
create index if not exists idx_reports_source_created_at_v2 on reports (source, created_at desc);
create index if not exists idx_reports_location on reports (latitude, longitude);
