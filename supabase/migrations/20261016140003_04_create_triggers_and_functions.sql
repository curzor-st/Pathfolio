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
