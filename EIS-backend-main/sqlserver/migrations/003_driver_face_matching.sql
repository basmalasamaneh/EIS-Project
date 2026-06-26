-- =============================================================================
-- EIS Database — Driver Face Matching / Accident Linking
-- =============================================================================

-- Users face verification columns
IF COL_LENGTH('users', 'face_verified') IS NULL
BEGIN
  ALTER TABLE users ADD face_verified BIT NOT NULL CONSTRAINT df_users_face_verified DEFAULT 0;
  PRINT 'Added users.face_verified';
END
GO

IF COL_LENGTH('users', 'face_verified_at') IS NULL
BEGIN
  ALTER TABLE users ADD face_verified_at DATETIMEOFFSET NULL;
  PRINT 'Added users.face_verified_at';
END
GO

-- Driver face profiles
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'driver_face_profiles')
BEGIN
  CREATE TABLE driver_face_profiles (
    id                INT IDENTITY(1,1) PRIMARY KEY,
    user_id           INT NOT NULL
      CONSTRAINT fk_driver_face_profiles_user FOREIGN KEY REFERENCES users(id),
    face_photo_url    NVARCHAR(MAX) NULL,
    face_photo_path   NVARCHAR(MAX) NULL,
    face_embedding    NVARCHAR(MAX) NULL,
    embedding_model   NVARCHAR(100) NULL,
    face_verified     BIT NOT NULL CONSTRAINT df_driver_face_profiles_verified DEFAULT 0,
    face_verified_at  DATETIMEOFFSET NULL,
    created_at        DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
    updated_at        DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
  );
  PRINT 'Created table: driver_face_profiles';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_driver_face_profiles_user' AND object_id = OBJECT_ID('driver_face_profiles'))
  CREATE INDEX idx_driver_face_profiles_user ON driver_face_profiles(user_id);
GO

-- Driver sessions
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'driver_sessions')
BEGIN
  CREATE TABLE driver_sessions (
    id                 INT IDENTITY(1,1) PRIMARY KEY,
    user_id            INT NULL
      CONSTRAINT fk_driver_sessions_user FOREIGN KEY REFERENCES users(id),
    vehicle_plate      NVARCHAR(100) NULL,
    camera_id          NVARCHAR(100) NULL,
    confidence         DECIMAL(18,4) NULL,
    status             NVARCHAR(50) NOT NULL
      CONSTRAINT chk_driver_sessions_status CHECK (status IN ('ACTIVE', 'EXPIRED', 'UNKNOWN')),
    captured_face_url  NVARCHAR(MAX) NULL,
    captured_at        DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
    expires_at         DATETIMEOFFSET NULL,
    created_at         DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
  );
  PRINT 'Created table: driver_sessions';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_driver_sessions_camera' AND object_id = OBJECT_ID('driver_sessions'))
  CREATE INDEX idx_driver_sessions_camera ON driver_sessions(camera_id, status, captured_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_driver_sessions_vehicle' AND object_id = OBJECT_ID('driver_sessions'))
  CREATE INDEX idx_driver_sessions_vehicle ON driver_sessions(vehicle_plate, status, captured_at DESC);
GO

-- Driver identification audit events
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'driver_identification_events')
BEGIN
  CREATE TABLE driver_identification_events (
    id                 INT IDENTITY(1,1) PRIMARY KEY,
    user_id            INT NULL
      CONSTRAINT fk_driver_identification_events_user FOREIGN KEY REFERENCES users(id),
    vehicle_plate      NVARCHAR(100) NULL,
    camera_id          NVARCHAR(100) NULL,
    confidence         DECIMAL(18,4) NULL,
    result             NVARCHAR(50) NOT NULL
      CONSTRAINT chk_driver_identification_events_result CHECK (result IN ('MATCHED', 'NO_MATCH', 'LOW_CONFIDENCE', 'ERROR')),
    captured_face_url  NVARCHAR(MAX) NULL,
    created_at         DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
  );
  PRINT 'Created table: driver_identification_events';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_driver_identification_events_created' AND object_id = OBJECT_ID('driver_identification_events'))
  CREATE INDEX idx_driver_identification_events_created ON driver_identification_events(created_at DESC);
GO

-- Reports linkage fields
IF COL_LENGTH('reports', 'matched_driver_id') IS NULL
BEGIN
  ALTER TABLE reports ADD matched_driver_id INT NULL;
  ALTER TABLE reports ADD CONSTRAINT fk_reports_matched_driver FOREIGN KEY (matched_driver_id) REFERENCES users(id);
  PRINT 'Added reports.matched_driver_id';
END
GO

IF COL_LENGTH('reports', 'driver_session_id') IS NULL
BEGIN
  ALTER TABLE reports ADD driver_session_id INT NULL;
  ALTER TABLE reports ADD CONSTRAINT fk_reports_driver_session FOREIGN KEY (driver_session_id) REFERENCES driver_sessions(id);
  PRINT 'Added reports.driver_session_id';
END
GO

IF COL_LENGTH('reports', 'plate_number') IS NULL
BEGIN
  ALTER TABLE reports ADD plate_number NVARCHAR(100) NULL;
  PRINT 'Added reports.plate_number';
END
GO

IF COL_LENGTH('reports', 'camera_id') IS NULL
BEGIN
  ALTER TABLE reports ADD camera_id NVARCHAR(100) NULL;
  PRINT 'Added reports.camera_id';
END
GO

IF COL_LENGTH('reports', 'driver_match_confidence') IS NULL
BEGIN
  ALTER TABLE reports ADD driver_match_confidence DECIMAL(18,4) NULL;
  PRINT 'Added reports.driver_match_confidence';
END
GO

IF COL_LENGTH('reports', 'driver_identified_by') IS NULL
BEGIN
  ALTER TABLE reports ADD driver_identified_by NVARCHAR(50) NULL;
  PRINT 'Added reports.driver_identified_by';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_reports_matched_driver' AND object_id = OBJECT_ID('reports'))
  CREATE INDEX idx_reports_matched_driver ON reports(matched_driver_id, created_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_reports_camera' AND object_id = OBJECT_ID('reports'))
  CREATE INDEX idx_reports_camera ON reports(camera_id, created_at DESC);
GO

PRINT '=== Driver face matching schema applied successfully ===';
