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
