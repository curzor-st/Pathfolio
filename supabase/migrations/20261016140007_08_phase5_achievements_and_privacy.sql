-- ==============================================================================
-- Migration 08: Student Achievements, Credentials, and Privacy Fields
-- Digital Student Portfolio Platform - Phase 5
-- ==============================================================================

-- 1. Certificates enhancements
ALTER TABLE certificates
  ADD COLUMN IF NOT EXISTS document_reference TEXT,
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT TRUE;

-- 2. Internships enhancements
ALTER TABLE internships
  ADD COLUMN IF NOT EXISTS skills_gained TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT TRUE;

-- 3. Achievements enhancements
ALTER TABLE achievements
  ADD COLUMN IF NOT EXISTS evidence_reference TEXT,
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT TRUE;

-- 4. Publications enhancements
ALTER TABLE publications
  ADD COLUMN IF NOT EXISTS venue VARCHAR(255),
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT TRUE;

-- 5. Patents enhancements
ALTER TABLE patents
  ADD COLUMN IF NOT EXISTS official_reference TEXT,
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT TRUE;

-- 6. Indexes for privacy filtering and verification status queries
CREATE INDEX IF NOT EXISTS idx_certificates_privacy ON certificates (profile_id, is_private);
CREATE INDEX IF NOT EXISTS idx_internships_privacy ON internships (profile_id, is_private);
CREATE INDEX IF NOT EXISTS idx_achievements_privacy ON achievements (profile_id, is_private);
CREATE INDEX IF NOT EXISTS idx_publications_privacy ON publications (profile_id, is_private);
CREATE INDEX IF NOT EXISTS idx_patents_privacy ON patents (profile_id, is_private);
