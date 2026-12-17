-- ==============================================================================
-- Migration 07: Skills and Projects Enhancements
-- Digital Student Portfolio Platform - Phase 4
-- ==============================================================================

-- 1. Enhance PROJECTS table with type, contribution, and image references
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS type VARCHAR(100) DEFAULT 'personal',
  ADD COLUMN IF NOT EXISTS contribution TEXT,
  ADD COLUMN IF NOT EXISTS image_urls TEXT[] DEFAULT '{}';

-- Validation constraint for project type and input lengths
DO $$ BEGIN
  ALTER TABLE projects
    ADD CONSTRAINT check_project_type_length
    CHECK (type IS NULL OR (char_length(trim(type)) >= 2 AND char_length(trim(type)) <= 100));
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE projects
    ADD CONSTRAINT check_project_contribution_length
    CHECK (contribution IS NULL OR char_length(contribution) <= 1000);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Enhance SKILLS table category constraint
DO $$ BEGIN
  ALTER TABLE skills
    DROP CONSTRAINT IF EXISTS check_skill_category;
  ALTER TABLE skills
    ADD CONSTRAINT check_skill_category
    CHECK (category IN ('programming', 'frontend', 'backend', 'database', 'tools', 'soft skills'));
EXCEPTION
  WHEN others THEN null;
END $$;

-- 3. Additional Indexes
CREATE INDEX IF NOT EXISTS idx_projects_type ON projects (type);
CREATE INDEX IF NOT EXISTS idx_skills_category ON skills (category);
CREATE INDEX IF NOT EXISTS idx_skills_profile_category ON skills (profile_id, category);
