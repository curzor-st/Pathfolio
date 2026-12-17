-- >>> FILE: 20261016140000_01_extensions_and_enums.sql <<<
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


-- >>> FILE: 20261016140001_02_create_tables_and_constraints.sql <<<
-- ==============================================================================
-- Migration 02: Core Relational Tables and Constraints
-- Digital Student Portfolio Platform
-- ==============================================================================

-- 1. PROFILES
-- Stores basic identity, bio, contact links and user role.
-- Kept separate from auth credentials.
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'student',
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  headline VARCHAR(255),
  bio TEXT,
  avatar_url TEXT,
  phone VARCHAR(30),
  location VARCHAR(150),
  website_url TEXT,
  linkedin_url TEXT,
  github_url TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_first_name_not_empty CHECK (char_length(trim(first_name)) > 0),
  CONSTRAINT check_last_name_not_empty CHECK (char_length(trim(last_name)) > 0)
);

-- 2. PORTFOLIO_SETTINGS
-- Stores privacy, customization, and visibility preferences.
CREATE TABLE IF NOT EXISTS portfolio_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  visibility portfolio_visibility NOT NULL DEFAULT 'public',
  custom_slug VARCHAR(100) UNIQUE,
  show_email BOOLEAN NOT NULL DEFAULT FALSE,
  show_phone BOOLEAN NOT NULL DEFAULT FALSE,
  show_gpa BOOLEAN NOT NULL DEFAULT FALSE,
  show_resume BOOLEAN NOT NULL DEFAULT TRUE,
  allow_recruiter_contact BOOLEAN NOT NULL DEFAULT TRUE,
  theme VARCHAR(50) NOT NULL DEFAULT 'modern-dark',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_custom_slug_format CHECK (
    custom_slug IS NULL OR custom_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  )
);

-- 3. EDUCATION
-- Academic background, degree, marks/GPA, and institutional details.
CREATE TABLE IF NOT EXISTS education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  institution VARCHAR(255) NOT NULL,
  degree degree_type NOT NULL DEFAULT 'bachelors',
  field_of_study VARCHAR(200) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  gpa NUMERIC(4, 2),
  max_gpa NUMERIC(4, 2) DEFAULT 4.00,
  description TEXT,
  activities TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_education_dates CHECK (
    is_current = TRUE OR end_date IS NULL OR end_date >= start_date
  ),
  CONSTRAINT check_education_gpa CHECK (
    gpa IS NULL OR (gpa >= 0.00 AND (max_gpa IS NULL OR gpa <= max_gpa))
  )
);

-- 4. SKILLS
-- Technical and domain competencies categorized with proficiency.
CREATE TABLE IF NOT EXISTS skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'Technical',
  proficiency_level VARCHAR(50) NOT NULL DEFAULT 'intermediate',
  years_of_experience NUMERIC(3, 1),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_profile_skill_name UNIQUE (profile_id, name),
  CONSTRAINT check_skill_proficiency CHECK (
    proficiency_level IN ('beginner', 'intermediate', 'advanced', 'expert')
  ),
  CONSTRAINT check_skill_years CHECK (
    years_of_experience IS NULL OR years_of_experience >= 0.0
  )
);

-- 5. PROJECTS
-- Portfolios of work, open-source contributions, or capstone projects.
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  tagline VARCHAR(255),
  description TEXT NOT NULL,
  role VARCHAR(150),
  status project_status NOT NULL DEFAULT 'completed',
  start_date DATE,
  end_date DATE,
  project_url TEXT,
  repository_url TEXT,
  thumbnail_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_project_title_not_empty CHECK (char_length(trim(title)) > 0),
  CONSTRAINT check_project_dates CHECK (
    end_date IS NULL OR start_date IS NULL OR end_date >= start_date
  )
);

-- 6. PROJECT_TECHNOLOGIES
-- Normalized relational table linking projects to distinct technologies.
CREATE TABLE IF NOT EXISTS project_technologies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  technology_name VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_project_tech UNIQUE (project_id, technology_name),
  CONSTRAINT check_technology_not_empty CHECK (char_length(trim(technology_name)) > 0)
);

-- 7. CERTIFICATES
-- Professional, academic, or industry certifications.
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  issuing_organization VARCHAR(255) NOT NULL,
  issue_date DATE NOT NULL,
  expiration_date DATE,
  does_not_expire BOOLEAN NOT NULL DEFAULT FALSE,
  credential_id VARCHAR(255),
  credential_url TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_certificate_dates CHECK (
    does_not_expire = TRUE OR expiration_date IS NULL OR expiration_date >= issue_date
  )
);

-- 8. INTERNSHIPS
-- Practical work experience, co-ops, and apprenticeships.
CREATE TABLE IF NOT EXISTS internships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_name VARCHAR(255) NOT NULL,
  role_title VARCHAR(200) NOT NULL,
  location VARCHAR(150),
  location_type VARCHAR(50) NOT NULL DEFAULT 'on-site',
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT,
  certificate_url TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_internship_dates CHECK (
    is_current = TRUE OR end_date IS NULL OR end_date >= start_date
  ),
  CONSTRAINT check_internship_location_type CHECK (
    location_type IN ('on-site', 'hybrid', 'remote')
  )
);

-- 9. ACHIEVEMENTS
-- Honors, awards, hackathon rankings, and scholarships.
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'competition',
  issuer VARCHAR(255) NOT NULL,
  date_awarded DATE NOT NULL,
  description TEXT,
  proof_url TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. PUBLICATIONS
-- Research papers, conference proceedings, or technical articles.
CREATE TABLE IF NOT EXISTS publications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(300) NOT NULL,
  publisher_or_journal VARCHAR(255) NOT NULL,
  publication_date DATE NOT NULL,
  authors TEXT NOT NULL,
  doi_or_issn VARCHAR(100),
  publication_url TEXT,
  abstract TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. PATENTS
-- Intellectual property filings and granted patents.
CREATE TABLE IF NOT EXISTS patents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(300) NOT NULL,
  patent_office VARCHAR(150) NOT NULL,
  application_number VARCHAR(100) NOT NULL,
  patent_number VARCHAR(100),
  status patent_status NOT NULL DEFAULT 'applied',
  filing_date DATE NOT NULL,
  grant_date DATE,
  inventors TEXT NOT NULL,
  patent_url TEXT,
  description TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_patent_dates CHECK (
    grant_date IS NULL OR grant_date >= filing_date
  )
);

-- 12. RECRUITER_PROFILES
-- Employer/recruiter profile metadata and verification details.
CREATE TABLE IF NOT EXISTS recruiter_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name VARCHAR(255) NOT NULL,
  designation VARCHAR(150) NOT NULL,
  company_website TEXT,
  company_industry VARCHAR(150),
  work_email VARCHAR(255) NOT NULL,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_recruiter_company_not_empty CHECK (char_length(trim(company_name)) > 0)
);

-- 13. VERIFICATION_RECORDS
-- Audit and administrative workflow records for credential verification.
CREATE TABLE IF NOT EXISTS verification_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  target_type verification_target_type NOT NULL,
  target_id UUID NOT NULL,
  status verification_status NOT NULL DEFAULT 'pending',
  reviewer_notes TEXT,
  evidence_document_url TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. AUDIT_LOGS
-- Immutable activity log for sensitive actions, changes, and access.
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id UUID NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  changes JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- >>> FILE: 20261016140002_03_create_indexes.sql <<<
-- ==============================================================================
-- Migration 03: Database Indexes and Full-Text Search
-- Digital Student Portfolio Platform
-- ==============================================================================

-- 1. Profiles & Lookups
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles (role);
CREATE INDEX IF NOT EXISTS idx_profiles_active_verified ON profiles (is_active, is_verified);

-- GIN Full-Text Search Index on Profiles for Recruiter Discovery
CREATE INDEX IF NOT EXISTS idx_profiles_search_vector ON profiles USING GIN (
  to_tsvector('english',
    coalesce(first_name, '') || ' ' ||
    coalesce(last_name, '') || ' ' ||
    coalesce(headline, '') || ' ' ||
    coalesce(location, '') || ' ' ||
    coalesce(bio, '')
  )
);

-- 2. Portfolio Settings
CREATE INDEX IF NOT EXISTS idx_portfolio_settings_profile_id ON portfolio_settings (profile_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_settings_slug ON portfolio_settings (custom_slug);
CREATE INDEX IF NOT EXISTS idx_portfolio_settings_visibility ON portfolio_settings (visibility);

-- 3. Education
CREATE INDEX IF NOT EXISTS idx_education_profile_id ON education (profile_id);
CREATE INDEX IF NOT EXISTS idx_education_institution ON education (institution);
CREATE INDEX IF NOT EXISTS idx_education_field_of_study ON education (field_of_study);
CREATE INDEX IF NOT EXISTS idx_education_degree ON education (degree);
CREATE INDEX IF NOT EXISTS idx_education_verification ON education (verification_status);

-- 4. Skills (Critical for Recruiter Filtering)
CREATE INDEX IF NOT EXISTS idx_skills_profile_id ON skills (profile_id);
CREATE INDEX IF NOT EXISTS idx_skills_name ON skills (name);
CREATE INDEX IF NOT EXISTS idx_skills_category ON skills (category);
CREATE INDEX IF NOT EXISTS idx_skills_proficiency ON skills (proficiency_level);
CREATE INDEX IF NOT EXISTS idx_skills_name_lower ON skills (lower(name));

-- 5. Projects
CREATE INDEX IF NOT EXISTS idx_projects_profile_id ON projects (profile_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects (status);
CREATE INDEX IF NOT EXISTS idx_projects_featured ON projects (profile_id, is_featured);
CREATE INDEX IF NOT EXISTS idx_projects_verification ON projects (verification_status);

-- GIN Full-Text Search Index on Projects
CREATE INDEX IF NOT EXISTS idx_projects_search_vector ON projects USING GIN (
  to_tsvector('english',
    coalesce(title, '') || ' ' ||
    coalesce(tagline, '') || ' ' ||
    coalesce(description, '')
  )
);

-- 6. Project Technologies (for filtering portfolios by tech stack, e.g. React, Node.js)
CREATE INDEX IF NOT EXISTS idx_project_tech_project_id ON project_technologies (project_id);
CREATE INDEX IF NOT EXISTS idx_project_tech_name ON project_technologies (technology_name);
CREATE INDEX IF NOT EXISTS idx_project_tech_name_lower ON project_technologies (lower(technology_name));

-- 7. Certificates
CREATE INDEX IF NOT EXISTS idx_certificates_profile_id ON certificates (profile_id);
CREATE INDEX IF NOT EXISTS idx_certificates_org ON certificates (issuing_organization);
CREATE INDEX IF NOT EXISTS idx_certificates_verification ON certificates (verification_status);

-- 8. Internships
CREATE INDEX IF NOT EXISTS idx_internships_profile_id ON internships (profile_id);
CREATE INDEX IF NOT EXISTS idx_internships_company ON internships (company_name);
CREATE INDEX IF NOT EXISTS idx_internships_verification ON internships (verification_status);

-- 9. Achievements
CREATE INDEX IF NOT EXISTS idx_achievements_profile_id ON achievements (profile_id);
CREATE INDEX IF NOT EXISTS idx_achievements_category ON achievements (category);
CREATE INDEX IF NOT EXISTS idx_achievements_verification ON achievements (verification_status);

-- 10. Publications
CREATE INDEX IF NOT EXISTS idx_publications_profile_id ON publications (profile_id);
CREATE INDEX IF NOT EXISTS idx_publications_journal ON publications (publisher_or_journal);
CREATE INDEX IF NOT EXISTS idx_publications_verification ON publications (verification_status);

-- 11. Patents
CREATE INDEX IF NOT EXISTS idx_patents_profile_id ON patents (profile_id);
CREATE INDEX IF NOT EXISTS idx_patents_app_number ON patents (application_number);
CREATE INDEX IF NOT EXISTS idx_patents_status ON patents (status);
CREATE INDEX IF NOT EXISTS idx_patents_verification ON patents (verification_status);

-- 12. Recruiter Profiles
CREATE INDEX IF NOT EXISTS idx_recruiter_profiles_user_id ON recruiter_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_recruiter_company ON recruiter_profiles (company_name);
CREATE INDEX IF NOT EXISTS idx_recruiter_verification ON recruiter_profiles (verification_status);

-- 13. Verification Records
CREATE INDEX IF NOT EXISTS idx_verification_student_id ON verification_records (student_id);
CREATE INDEX IF NOT EXISTS idx_verification_reviewer_id ON verification_records (reviewer_id);
CREATE INDEX IF NOT EXISTS idx_verification_status ON verification_records (status);
CREATE INDEX IF NOT EXISTS idx_verification_target ON verification_records (target_type, target_id);

-- 14. Audit Logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at DESC);


-- >>> FILE: 20261016140003_04_create_triggers_and_functions.sql <<<
-- ==============================================================================
-- Migration 04: Database Functions, Triggers, and Constraints
-- Digital Student Portfolio Platform
-- ==============================================================================

-- 1. Automatic updated_at timestamp function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach updated_at triggers
DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'profiles',
    'portfolio_settings',
    'education',
    'skills',
    'projects',
    'certificates',
    'internships',
    'achievements',
    'publications',
    'patents',
    'recruiter_profiles',
    'verification_records'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('
      DROP TRIGGER IF EXISTS trg_update_%I_updated_at ON %I;
      CREATE TRIGGER trg_update_%I_updated_at
      BEFORE UPDATE ON %I
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    ', tbl, tbl, tbl, tbl);
  END LOOP;
END $$;

-- 2. Privilege Escalation Prevention Function
-- Prevents non-admin users from assigning or modifying their role to 'admin'.
CREATE OR REPLACE FUNCTION prevent_unauthorized_admin_escalation()
RETURNS TRIGGER AS $$
DECLARE
  is_caller_admin boolean := false;
BEGIN
  -- If role is not being set or changed to admin, permit
  IF NEW.role <> 'admin' THEN
    RETURN NEW;
  END IF;

  -- Allow PostgreSQL service role or superuser
  IF current_user IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Check if calling authenticated user is an existing confirmed admin
  SELECT (role = 'admin') INTO is_caller_admin
  FROM profiles
  WHERE user_id = auth.uid();

  IF is_caller_admin IS NOT TRUE THEN
    RAISE EXCEPTION 'Privilege escalation violation: users cannot assign themselves an admin role'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_admin_escalation ON profiles;
CREATE TRIGGER trg_prevent_admin_escalation
BEFORE INSERT OR UPDATE OF role ON profiles
FOR EACH ROW
EXECUTE FUNCTION prevent_unauthorized_admin_escalation();

-- 3. Automatic Profile & Settings Bootstrap on Auth User Creation
CREATE OR REPLACE FUNCTION handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  assigned_role user_role := 'student';
  requested_role text;
  new_profile_id uuid;
BEGIN
  -- Check user metadata for requested role
  requested_role := NEW.raw_user_meta_data->>'role';

  -- Only allow student or recruiter on self-registration; never admin
  IF requested_role = 'recruiter' THEN
    assigned_role := 'recruiter';
  ELSE
    assigned_role := 'student';
  END IF;

  -- Insert profile
  INSERT INTO public.profiles (
    user_id,
    role,
    first_name,
    last_name
  ) VALUES (
    NEW.id,
    assigned_role,
    coalesce(NEW.raw_user_meta_data->>'first_name', 'New'),
    coalesce(NEW.raw_user_meta_data->>'last_name', 'User')
  )
  RETURNING id INTO new_profile_id;

  -- Create default portfolio settings for the student
  IF assigned_role = 'student' THEN
    INSERT INTO public.portfolio_settings (
      profile_id,
      visibility,
      theme
    ) VALUES (
      new_profile_id,
      'public',
      'modern-dark'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Hook into auth.users (Supabase Auth)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION handle_new_auth_user();


-- >>> FILE: 20261016140004_05_row_level_security.sql <<<
-- ==============================================================================
-- Migration 05: Row Level Security (RLS) Policies
-- Digital Student Portfolio Platform
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Helper Security Functions (SECURITY DEFINER to avoid recursive RLS loops)
-- ------------------------------------------------------------------------------

-- Check if authenticated caller is an admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if authenticated caller owns a profile
CREATE OR REPLACE FUNCTION is_profile_owner(target_profile_id uuid)
RETURNS boolean AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = target_profile_id AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if a student portfolio is public/viewable
CREATE OR REPLACE FUNCTION is_portfolio_viewable(target_profile_id uuid)
RETURNS boolean AS $$
DECLARE
  v_visibility portfolio_visibility;
  v_active boolean;
BEGIN
  -- 1. Admins and profile owners can always view
  IF auth.uid() IS NOT NULL THEN
    IF is_admin() OR is_profile_owner(target_profile_id) THEN
      RETURN true;
    END IF;
  END IF;

  -- 2. Check public status and active state
  SELECT p.is_active, coalesce(s.visibility, 'public')
  INTO v_active, v_visibility
  FROM public.profiles p
  LEFT JOIN public.portfolio_settings s ON s.profile_id = p.id
  WHERE p.id = target_profile_id;

  RETURN (v_active IS TRUE AND v_visibility IN ('public', 'unlisted'));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ------------------------------------------------------------------------------
-- 2. Enable RLS on All Tables
-- ------------------------------------------------------------------------------
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE education ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE internships ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE patents ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruiter_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 3. PROFILES POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public and recruiters can view viewable profiles" ON profiles;
CREATE POLICY "Public and recruiters can view viewable profiles"
ON profiles FOR SELECT
USING (is_portfolio_viewable(id));

DROP POLICY IF EXISTS "Authenticated users can create their own profile" ON profiles;
CREATE POLICY "Authenticated users can create their own profile"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own profile or admins" ON profiles;
CREATE POLICY "Users can update their own profile or admins"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR is_admin())
WITH CHECK (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Only admins can delete profiles" ON profiles;
CREATE POLICY "Only admins can delete profiles"
ON profiles FOR DELETE
TO authenticated
USING (is_admin());

-- ------------------------------------------------------------------------------
-- 4. PORTFOLIO_SETTINGS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable portfolio settings" ON portfolio_settings;
CREATE POLICY "Viewable portfolio settings"
ON portfolio_settings FOR SELECT
USING (is_portfolio_viewable(profile_id));

DROP POLICY IF EXISTS "Owners can insert settings" ON portfolio_settings;
CREATE POLICY "Owners can insert settings"
ON portfolio_settings FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can update settings" ON portfolio_settings;
CREATE POLICY "Owners can update settings"
ON portfolio_settings FOR UPDATE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin())
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can delete settings" ON portfolio_settings;
CREATE POLICY "Owners can delete settings"
ON portfolio_settings FOR DELETE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin());

-- ------------------------------------------------------------------------------
-- 5. EDUCATION POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable education records" ON education;
CREATE POLICY "Viewable education records"
ON education FOR SELECT
USING (is_portfolio_viewable(profile_id));

DROP POLICY IF EXISTS "Owners can insert education" ON education;
CREATE POLICY "Owners can insert education"
ON education FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can update education" ON education;
CREATE POLICY "Owners can update education"
ON education FOR UPDATE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin())
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can delete education" ON education;
CREATE POLICY "Owners can delete education"
ON education FOR DELETE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin());

-- ------------------------------------------------------------------------------
-- 6. SKILLS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable skills" ON skills;
CREATE POLICY "Viewable skills"
ON skills FOR SELECT
USING (is_portfolio_viewable(profile_id));

DROP POLICY IF EXISTS "Owners can insert skills" ON skills;
CREATE POLICY "Owners can insert skills"
ON skills FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can update skills" ON skills;
CREATE POLICY "Owners can update skills"
ON skills FOR UPDATE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin())
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can delete skills" ON skills;
CREATE POLICY "Owners can delete skills"
ON skills FOR DELETE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin());

-- ------------------------------------------------------------------------------
-- 7. PROJECTS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable projects" ON projects;
CREATE POLICY "Viewable projects"
ON projects FOR SELECT
USING (is_portfolio_viewable(profile_id));

DROP POLICY IF EXISTS "Owners can insert projects" ON projects;
CREATE POLICY "Owners can insert projects"
ON projects FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can update projects" ON projects;
CREATE POLICY "Owners can update projects"
ON projects FOR UPDATE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin())
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can delete projects" ON projects;
CREATE POLICY "Owners can delete projects"
ON projects FOR DELETE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin());

-- ------------------------------------------------------------------------------
-- 8. PROJECT_TECHNOLOGIES POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable project technologies" ON project_technologies;
CREATE POLICY "Viewable project technologies"
ON project_technologies FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_technologies.project_id
    AND is_portfolio_viewable(p.profile_id)
  )
);

DROP POLICY IF EXISTS "Project owners can insert technologies" ON project_technologies;
CREATE POLICY "Project owners can insert technologies"
ON project_technologies FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_technologies.project_id
    AND (is_profile_owner(p.profile_id) OR is_admin())
  )
);

DROP POLICY IF EXISTS "Project owners can update technologies" ON project_technologies;
CREATE POLICY "Project owners can update technologies"
ON project_technologies FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_technologies.project_id
    AND (is_profile_owner(p.profile_id) OR is_admin())
  )
);

DROP POLICY IF EXISTS "Project owners can delete technologies" ON project_technologies;
CREATE POLICY "Project owners can delete technologies"
ON project_technologies FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_technologies.project_id
    AND (is_profile_owner(p.profile_id) OR is_admin())
  )
);

-- ------------------------------------------------------------------------------
-- 9. CERTIFICATES POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable certificates" ON certificates;
CREATE POLICY "Viewable certificates"
ON certificates FOR SELECT
USING (is_portfolio_viewable(profile_id));

DROP POLICY IF EXISTS "Owners can insert certificates" ON certificates;
CREATE POLICY "Owners can insert certificates"
ON certificates FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can update certificates" ON certificates;
CREATE POLICY "Owners can update certificates"
ON certificates FOR UPDATE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin())
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can delete certificates" ON certificates;
CREATE POLICY "Owners can delete certificates"
ON certificates FOR DELETE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin());

-- ------------------------------------------------------------------------------
-- 10. INTERNSHIPS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable internships" ON internships;
CREATE POLICY "Viewable internships"
ON internships FOR SELECT
USING (is_portfolio_viewable(profile_id));

DROP POLICY IF EXISTS "Owners can insert internships" ON internships;
CREATE POLICY "Owners can insert internships"
ON internships FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can update internships" ON internships;
CREATE POLICY "Owners can update internships"
ON internships FOR UPDATE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin())
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can delete internships" ON internships;
CREATE POLICY "Owners can delete internships"
ON internships FOR DELETE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin());

-- ------------------------------------------------------------------------------
-- 11. ACHIEVEMENTS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable achievements" ON achievements;
CREATE POLICY "Viewable achievements"
ON achievements FOR SELECT
USING (is_portfolio_viewable(profile_id));

DROP POLICY IF EXISTS "Owners can insert achievements" ON achievements;
CREATE POLICY "Owners can insert achievements"
ON achievements FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can update achievements" ON achievements;
CREATE POLICY "Owners can update achievements"
ON achievements FOR UPDATE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin())
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can delete achievements" ON achievements;
CREATE POLICY "Owners can delete achievements"
ON achievements FOR DELETE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin());

-- ------------------------------------------------------------------------------
-- 12. PUBLICATIONS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable publications" ON publications;
CREATE POLICY "Viewable publications"
ON publications FOR SELECT
USING (is_portfolio_viewable(profile_id));

DROP POLICY IF EXISTS "Owners can insert publications" ON publications;
CREATE POLICY "Owners can insert publications"
ON publications FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can update publications" ON publications;
CREATE POLICY "Owners can update publications"
ON publications FOR UPDATE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin())
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can delete publications" ON publications;
CREATE POLICY "Owners can delete publications"
ON publications FOR DELETE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin());

-- ------------------------------------------------------------------------------
-- 13. PATENTS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Viewable patents" ON patents;
CREATE POLICY "Viewable patents"
ON patents FOR SELECT
USING (is_portfolio_viewable(profile_id));

DROP POLICY IF EXISTS "Owners can insert patents" ON patents;
CREATE POLICY "Owners can insert patents"
ON patents FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can update patents" ON patents;
CREATE POLICY "Owners can update patents"
ON patents FOR UPDATE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin())
WITH CHECK (is_profile_owner(profile_id) OR is_admin());

DROP POLICY IF EXISTS "Owners can delete patents" ON patents;
CREATE POLICY "Owners can delete patents"
ON patents FOR DELETE
TO authenticated
USING (is_profile_owner(profile_id) OR is_admin());

-- ------------------------------------------------------------------------------
-- 14. RECRUITER_PROFILES POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Recruiter profiles visibility" ON recruiter_profiles;
CREATE POLICY "Recruiter profiles visibility"
ON recruiter_profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users can insert their recruiter profile" ON recruiter_profiles;
CREATE POLICY "Users can insert their recruiter profile"
ON recruiter_profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Recruiters can update own profile" ON recruiter_profiles;
CREATE POLICY "Recruiters can update own profile"
ON recruiter_profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR is_admin())
WITH CHECK (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Recruiters can delete own profile" ON recruiter_profiles;
CREATE POLICY "Recruiters can delete own profile"
ON recruiter_profiles FOR DELETE
TO authenticated
USING (auth.uid() = user_id OR is_admin());

-- ------------------------------------------------------------------------------
-- 15. VERIFICATION_RECORDS POLICIES (Restricted Administrative Data)
-- ------------------------------------------------------------------------------
-- Students can only view their own verification requests; Admins can view all.
DROP POLICY IF EXISTS "Students can view own verification records; admins view all" ON verification_records;
CREATE POLICY "Students can view own verification records; admins view all"
ON verification_records FOR SELECT
TO authenticated
USING (is_profile_owner(student_id) OR is_admin());

-- Students can submit verification requests for their own records
DROP POLICY IF EXISTS "Students can create verification requests" ON verification_records;
CREATE POLICY "Students can create verification requests"
ON verification_records FOR INSERT
TO authenticated
WITH CHECK (is_profile_owner(student_id) OR is_admin());

-- ONLY Admins can review, update, or resolve verification records
DROP POLICY IF EXISTS "Only admins can update verification records" ON verification_records;
CREATE POLICY "Only admins can update verification records"
ON verification_records FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- ONLY Admins can delete verification records
DROP POLICY IF EXISTS "Only admins can delete verification records" ON verification_records;
CREATE POLICY "Only admins can delete verification records"
ON verification_records FOR DELETE
TO authenticated
USING (is_admin());

-- ------------------------------------------------------------------------------
-- 16. AUDIT_LOGS POLICIES (Strictly Restricted Append-Only Security Trail)
-- ------------------------------------------------------------------------------
-- ONLY Admins can view audit logs
DROP POLICY IF EXISTS "Only admins can view audit logs" ON audit_logs;
CREATE POLICY "Only admins can view audit logs"
ON audit_logs FOR SELECT
TO authenticated
USING (is_admin());

-- Authenticated users or background workers can append audit logs
DROP POLICY IF EXISTS "Users and system can insert audit records" ON audit_logs;
CREATE POLICY "Users and system can insert audit records"
ON audit_logs FOR INSERT
TO authenticated
WITH CHECK (true);

-- NO ONE can update or delete audit logs (immutable)
-- (No UPDATE or DELETE policies are created)


-- >>> FILE: 20261016140005_06_add_profile_academic_fields.sql <<<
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


-- >>> FILE: 20261016140006_07_projects_and_skills_enhancements.sql <<<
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


-- >>> FILE: 20261016140007_08_phase5_achievements_and_privacy.sql <<<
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


-- >>> FILE: 20261016140008_09_storage_buckets_and_policies.sql <<<
-- ==============================================================================
-- Migration 09: Storage Buckets, Policies, and File Records Table
-- Digital Student Portfolio Platform - Phase 6
-- ==============================================================================

-- 1. FILE_RECORDS
-- Stores persistent metadata and references for uploaded media assets.
-- Replaces raw database binary blobs with structured references to Supabase Storage.
CREATE TABLE IF NOT EXISTS file_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  bucket VARCHAR(50) NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  file_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes BIGINT NOT NULL,
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  public_url TEXT,
  entity_type VARCHAR(50) DEFAULT 'general',
  entity_id UUID,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_file_bucket CHECK (bucket IN ('profile-images', 'project-images', 'certificates')),
  CONSTRAINT check_file_size_positive CHECK (size_bytes > 0)
);

-- 2. Indexes for fast query resolution and user isolation
CREATE INDEX IF NOT EXISTS idx_file_records_user_id ON file_records(user_id);
CREATE INDEX IF NOT EXISTS idx_file_records_profile_id ON file_records(profile_id);
CREATE INDEX IF NOT EXISTS idx_file_records_bucket_path ON file_records(bucket, storage_path);
CREATE INDEX IF NOT EXISTS idx_file_records_entity ON file_records(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_file_records_created_at ON file_records(created_at DESC);

-- 3. Enable Row Level Security (RLS) on file_records
ALTER TABLE file_records ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies on file_records

-- SELECT: Public files can be viewed by anyone; private files can only be viewed by owner or admin
CREATE POLICY select_file_records ON file_records
  FOR SELECT
  USING (
    is_private = FALSE
    OR auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- INSERT: Authenticated users can insert their own file records
CREATE POLICY insert_file_records ON file_records
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
  );

-- UPDATE: Only owner or admin can update file records
CREATE POLICY update_file_records ON file_records
  FOR UPDATE
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- DELETE: Only owner or admin can delete file records
CREATE POLICY delete_file_records ON file_records
  FOR DELETE
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- 5. Trigger for updated_at column
CREATE TRIGGER trg_file_records_updated_at
  BEFORE UPDATE ON file_records
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ==============================================================================
-- Supabase Storage Buckets Setup & Row-Level Security Policies
-- ==============================================================================

-- Create buckets in storage.buckets if storage schema exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'storage') THEN
    -- Bucket 1: profile-images (Public, 2MB max, images only)
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'profile-images',
      'profile-images',
      TRUE,
      2097152, -- 2MB
      ARRAY['image/jpeg', 'image/png', 'image/webp']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

    -- Bucket 2: project-images (Public, 5MB max, images & gif)
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'project-images',
      'project-images',
      TRUE,
      5242880, -- 5MB
      ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

    -- Bucket 3: certificates (Private, 10MB max, PDF & credential images)
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'certificates',
      'certificates',
      FALSE, -- Private by default
      10485760, -- 10MB
      ARRAY['application/pdf', 'image/jpeg', 'image/png']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

    -- Storage Objects RLS Policies:
    -- A) Public Read for Public Buckets
    DROP POLICY IF EXISTS "Public bucket read access" ON storage.objects;
    CREATE POLICY "Public bucket read access" ON storage.objects
      FOR SELECT
      USING (bucket_id IN ('profile-images', 'project-images'));

    -- B) Private Read for Certificates (Only owner or admin)
    DROP POLICY IF EXISTS "Private certificate read access" ON storage.objects;
    CREATE POLICY "Private certificate read access" ON storage.objects
      FOR SELECT
      TO authenticated
      USING (
        bucket_id = 'certificates'
        AND (
          auth.uid()::text = (storage.foldername(name))[1]
          OR EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'
          )
        )
      );

    -- C) Isolated Upload: Authenticated users can ONLY upload to their own user ID folder
    DROP POLICY IF EXISTS "Authenticated user isolated upload" ON storage.objects;
    CREATE POLICY "Authenticated user isolated upload" ON storage.objects
      FOR INSERT
      TO authenticated
      WITH CHECK (
        auth.uid()::text = (storage.foldername(name))[1]
      );

    -- D) Isolated Update: Users can only update their own objects
    DROP POLICY IF EXISTS "Authenticated user isolated update" ON storage.objects;
    CREATE POLICY "Authenticated user isolated update" ON storage.objects
      FOR UPDATE
      TO authenticated
      USING (
        auth.uid()::text = (storage.foldername(name))[1]
      );

    -- E) Isolated Delete: Users can delete their own files; Admins can delete any file
    DROP POLICY IF EXISTS "Authenticated user isolated delete" ON storage.objects;
    CREATE POLICY "Authenticated user isolated delete" ON storage.objects
      FOR DELETE
      TO authenticated
      USING (
        auth.uid()::text = (storage.foldername(name))[1]
        OR EXISTS (
          SELECT 1 FROM public.profiles
          WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'
        )
      );
  END IF;
END $$;

