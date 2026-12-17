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
