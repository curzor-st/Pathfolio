-- ==============================================================================
-- Migration 01: Extensions and Domain Enums
-- Digital Student Portfolio Platform
-- ==============================================================================

-- Enable essential PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enum: User Roles
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('student', 'recruiter', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum: Verification Status for items and profiles
DO $$ BEGIN
  CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum: Target entities eligible for administrative verification
DO $$ BEGIN
  CREATE TYPE verification_target_type AS ENUM (
    'profile',
    'education',
    'project',
    'certificate',
    'internship',
    'achievement',
    'publication',
    'patent'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum: Portfolio Visibility
DO $$ BEGIN
  CREATE TYPE portfolio_visibility AS ENUM ('public', 'private', 'unlisted');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum: Degree Types for higher education
DO $$ BEGIN
  CREATE TYPE degree_type AS ENUM (
    'bachelors',
    'masters',
    'doctorate',
    'associate',
    'diploma',
    'certificate',
    'high_school',
    'other'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum: Project development status
DO $$ BEGIN
  CREATE TYPE project_status AS ENUM ('in_progress', 'completed', 'archived');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum: Patent filing status
DO $$ BEGIN
  CREATE TYPE patent_status AS ENUM ('applied', 'pending', 'granted', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
