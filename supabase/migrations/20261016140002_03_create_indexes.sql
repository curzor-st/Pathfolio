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
