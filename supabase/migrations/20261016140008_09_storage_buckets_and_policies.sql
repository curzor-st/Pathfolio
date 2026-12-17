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
