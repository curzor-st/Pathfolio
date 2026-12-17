-- ==============================================================================
-- Migration 06: Student Profile Academic and Professional Metadata Fields
-- Digital Student Portfolio Platform
-- ==============================================================================

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS username VARCHAR(100) UNIQUE,
  ADD COLUMN IF NOT EXISTS college VARCHAR(255),
  ADD COLUMN IF NOT EXISTS department VARCHAR(200),
  ADD COLUMN IF NOT EXISTS degree VARCHAR(100),
  ADD COLUMN IF NOT EXISTS specialization VARCHAR(150),
  ADD COLUMN IF NOT EXISTS study_start_year INTEGER,
  ADD COLUMN IF NOT EXISTS expected_graduation_year INTEGER,
  ADD COLUMN IF NOT EXISTS career_interests TEXT;

-- Validation constraints
DO $$ BEGIN
  ALTER TABLE profiles
    ADD CONSTRAINT check_profile_username_format
    CHECK (username IS NULL OR username ~ '^[a-z0-9_.-]{3,30}$');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE profiles
    ADD CONSTRAINT check_graduation_year
    CHECK (
      study_start_year IS NULL OR
      expected_graduation_year IS NULL OR
      expected_graduation_year >= study_start_year
    );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Indexes for username lookups and college/degree searches
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles (lower(username));
CREATE INDEX IF NOT EXISTS idx_profiles_college ON profiles (college);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles (department);
