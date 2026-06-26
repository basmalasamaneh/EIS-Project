-- =============================================================================
-- EIS Database — SQL Server Schema (Migration 001)
-- Compatible with: SQL Server 2019 / 2022, Azure SQL
-- Run via: npm run migrate:sqlserver
-- =============================================================================

-- ─── USERS TABLE ─────────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'users')
BEGIN
  CREATE TABLE users (
    id                             INT IDENTITY(1,1) PRIMARY KEY,
    first_name                     NVARCHAR(255) NULL,
    last_name                      NVARCHAR(255) NULL,
    phone                          NVARCHAR(50)  NOT NULL UNIQUE,
    password_hash                  NVARCHAR(MAX) NULL,

    -- Photo
    photo_path                     NVARCHAR(MAX) NULL,
    photo_url                      NVARCHAR(MAX) NULL,

    -- Date of birth (legacy + unified)
    dob                            DATETIME2     NULL,
    date_of_birth                  DATE          NULL,

    -- Gender
    gender                         NVARCHAR(50)  NULL
      CONSTRAINT chk_users_gender CHECK (gender IN ('male', 'female', 'other') OR gender IS NULL),

    -- Emergency contact
    emergency_contact              NVARCHAR(255) NULL,
    emergency_contact_name         NVARCHAR(255) NULL,
    emergency_contact_phone        NVARCHAR(50)  NULL,
    emergency_contact_relationship NVARCHAR(100) NULL,

    -- Medical (JSONB → NVARCHAR(MAX) JSON string)
    medical_conditions             NVARCHAR(MAX) NULL,
    blood_type                     NVARCHAR(10)  NULL,
    chronic_disease                NVARCHAR(MAX) NULL,
    medical_notes                  NVARCHAR(MAX) NULL,
    drug_allergies                 NVARCHAR(MAX) NULL,
    current_medications            NVARCHAR(MAX) NULL,

    -- Vehicle
    vehicle_number                 NVARCHAR(100) NULL,
    vehicle_plate                  NVARCHAR(100) NULL,
    vehicle_type                   NVARCHAR(255) NULL,
    vehicle_color                  NVARCHAR(100) NULL,
    vehicle_year                   NVARCHAR(20)  NULL,

    -- Settings
    gps_enabled                    BIT           NOT NULL DEFAULT 0,

    -- completed_steps stored as JSON array string e.g. '["step1","step2"]'
    completed_steps                NVARCHAR(MAX) NULL DEFAULT '[]',

    account_activated              BIT           NOT NULL DEFAULT 0,

    -- Password reset
    password_reset_token           NVARCHAR(MAX) NULL,
    password_reset_expires_at      DATETIMEOFFSET NULL,

    -- Role
    role                           NVARCHAR(50)  NOT NULL DEFAULT 'user'
      CONSTRAINT chk_users_role CHECK (role IN ('user', 'admin', 'dispatcher')),

    -- Timestamps
    created_at                     DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
    updated_at                     DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
  );
  PRINT 'Created table: users';
END
ELSE
BEGIN
  PRINT 'Table already exists: users';
END
GO

-- ─── REPORTS TABLE ───────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'reports')
BEGIN
  CREATE TABLE reports (
    id                   INT IDENTITY(1,1) PRIMARY KEY,
    user_id              INT           NULL
      CONSTRAINT fk_reports_user FOREIGN KEY REFERENCES users(id),

    -- Source
    source               NVARCHAR(50)  NULL
      CONSTRAINT chk_reports_source CHECK (source IN ('mobile', 'ai', 'mobile_emergency') OR source IS NULL),

    title                NVARCHAR(255) NULL,
    description          NVARCHAR(MAX) NULL,

    -- Location (JSON string + flat fields)
    location             NVARCHAR(MAX) NULL,
    address              NVARCHAR(MAX) NULL,
    latitude             FLOAT         NULL,
    longitude            FLOAT         NULL,

    -- Media (JSON strings)
    media                NVARCHAR(MAX) NULL,
    media_urls           NVARCHAR(MAX) NULL DEFAULT '[]',
    video_url            NVARCHAR(MAX) NULL,

    -- AI analysis
    ai_results           NVARCHAR(MAX) NULL,
    damage_estimate      NVARCHAR(MAX) NULL,
    accident_confidence  DECIMAL(18,4) NULL,
    detected_people      NVARCHAR(MAX) NULL DEFAULT '[]',

    -- Emergency snapshot
    requester_snapshot   NVARCHAR(MAX) NULL,

    -- Status
    severity             NVARCHAR(50)  NULL
      CONSTRAINT chk_reports_severity CHECK (severity IN ('low', 'medium', 'high', 'critical') OR severity IS NULL),
    status               NVARCHAR(50)  NULL DEFAULT 'pending'
      CONSTRAINT chk_reports_status CHECK (status IN ('pending', 'approved', 'rejected', 'dispatched') OR status IS NULL),
    rejection_reason     NVARCHAR(MAX) NULL,

    -- Timestamps
    created_at           DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
    updated_at           DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
  );
  PRINT 'Created table: reports';
END
ELSE
BEGIN
  PRINT 'Table already exists: reports';
END
GO

-- ─── DISPATCHES TABLE ────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'dispatches')
BEGIN
  CREATE TABLE dispatches (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    report_id    INT           NULL
      CONSTRAINT fk_dispatches_report FOREIGN KEY REFERENCES reports(id),

    agency       NVARCHAR(50)  NULL
      CONSTRAINT chk_dispatches_agency CHECK (agency IN ('ambulance', 'fire', 'police', 'insurance', 'civil_defense') OR agency IS NULL),
    status       NVARCHAR(50)  NULL
      CONSTRAINT chk_dispatches_status CHECK (status IN ('pending', 'notified', 'completed', 'failed') OR status IS NULL),

    notified_at  DATETIMEOFFSET NULL,
    created_at   DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
  );
  PRINT 'Created table: dispatches';
END
ELSE
BEGIN
  PRINT 'Table already exists: dispatches';
END
GO

-- ─── KNOWN PERSONS TABLE ─────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'known_persons')
BEGIN
  CREATE TABLE known_persons (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    name        NVARCHAR(255) NULL,
    external_id NVARCHAR(255) NULL,
    metadata    NVARCHAR(MAX) NULL,
    created_at  DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
  );
  PRINT 'Created table: known_persons';
END
ELSE
BEGIN
  PRINT 'Table already exists: known_persons';
END
GO

-- ─── EMERGENCY ALERTS TABLE ──────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'emergency_alerts')
BEGIN
  CREATE TABLE emergency_alerts (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    driver_id    INT           NULL
      CONSTRAINT fk_emergency_alerts_driver FOREIGN KEY REFERENCES users(id),
    vehicle_id   INT           NULL,

    plate_number NVARCHAR(100) NULL,
    request_type NVARCHAR(100) NOT NULL DEFAULT 'INSTANT_EMERGENCY_ALERT',
    source       NVARCHAR(100) NOT NULL DEFAULT 'EIS_DRIVER_APP',
    status       NVARCHAR(50)  NOT NULL DEFAULT 'PENDING'
      CONSTRAINT chk_emergency_alerts_status CHECK (status IN ('PENDING', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED')),

    latitude     FLOAT         NULL,
    longitude    FLOAT         NULL,
    notes        NVARCHAR(MAX) NULL,

    created_at   DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
    resolved_at  DATETIMEOFFSET NULL,
    updated_at   DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
  );
  PRINT 'Created table: emergency_alerts';
END
ELSE
BEGIN
  PRINT 'Table already exists: emergency_alerts';
END
GO

-- ─── INDEXES ─────────────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_users_phone' AND object_id = OBJECT_ID('users'))
  CREATE UNIQUE INDEX idx_users_phone ON users (phone);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_users_vehicle_plate' AND object_id = OBJECT_ID('users'))
  CREATE INDEX idx_users_vehicle_plate ON users (vehicle_plate);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_reports_status' AND object_id = OBJECT_ID('reports'))
  CREATE INDEX idx_reports_status ON reports (status, created_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_reports_source' AND object_id = OBJECT_ID('reports'))
  CREATE INDEX idx_reports_source ON reports (source, created_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_reports_user_id' AND object_id = OBJECT_ID('reports'))
  CREATE INDEX idx_reports_user_id ON reports (user_id, created_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_dispatches_report' AND object_id = OBJECT_ID('dispatches'))
  CREATE INDEX idx_dispatches_report ON dispatches (report_id);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_emergency_alerts_status' AND object_id = OBJECT_ID('emergency_alerts'))
  CREATE INDEX idx_emergency_alerts_status ON emergency_alerts (status, created_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_emergency_alerts_driver' AND object_id = OBJECT_ID('emergency_alerts'))
  CREATE INDEX idx_emergency_alerts_driver ON emergency_alerts (driver_id, created_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_emergency_alerts_plate' AND object_id = OBJECT_ID('emergency_alerts'))
  CREATE INDEX idx_emergency_alerts_plate ON emergency_alerts (plate_number);
GO

PRINT '=== EIS SQL Server Schema applied successfully ===';
