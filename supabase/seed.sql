-- ==============================================================================
-- Development & Testing Seed Data
-- Digital Student Portfolio Platform
-- DO NOT EXECUTE IN PRODUCTION
-- ==============================================================================

-- 1. Create Mock Auth Users (if running in local Supabase / pg emulator)
INSERT INTO auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_user_meta_data
) VALUES
  (
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'alex.rivera@example.com',
    crypt('Password123!', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"first_name": "Alex", "last_name": "Rivera", "role": "student"}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'samantha.chen@example.com',
    crypt('Password123!', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"first_name": "Samantha", "last_name": "Chen", "role": "student"}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'recruiter@techcorp.example.com',
    crypt('Password123!', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"first_name": "Marcus", "last_name": "Vance", "role": "recruiter"}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'admin@platform.example.com',
    crypt('AdminPassword123!', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"first_name": "Sarah", "last_name": "Connor", "role": "admin"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- Note: The on_auth_user_created trigger automatically creates profiles and default portfolio_settings.
-- We update and enrich them with full mock attributes below.

-- 2. ENRICH PROFILES
UPDATE profiles
SET
  role = 'student',
  first_name = 'Alex',
  last_name = 'Rivera',
  headline = 'Full Stack Software Engineer & Cloud Enthusiast',
  bio = 'Final-year Computer Science student passionate about distributed systems, cloud computing, and developer tooling. Built open-source tools with over 5k downloads.',
  location = 'San Francisco, CA',
  website_url = 'https://alexrivera.dev',
  github_url = 'https://github.com/alexrivera-mock',
  linkedin_url = 'https://linkedin.com/in/alexrivera-mock',
  is_verified = TRUE
WHERE user_id = '00000000-0000-0000-0000-000000000001';

UPDATE profiles
SET
  role = 'student',
  first_name = 'Samantha',
  last_name = 'Chen',
  headline = 'AI & Machine Learning Researcher',
  bio = 'Graduate student researching deep learning models and edge optimization. Co-author of two international conference publications.',
  location = 'Boston, MA',
  website_url = 'https://samchen-ai.dev',
  github_url = 'https://github.com/samchen-mock',
  linkedin_url = 'https://linkedin.com/in/samchen-mock',
  is_verified = TRUE
WHERE user_id = '00000000-0000-0000-0000-000000000002';

UPDATE profiles
SET
  role = 'recruiter',
  first_name = 'Marcus',
  last_name = 'Vance',
  headline = 'Lead Technical Recruiter at CloudScale Labs',
  location = 'New York, NY',
  is_verified = TRUE
WHERE user_id = '00000000-0000-0000-0000-000000000003';

UPDATE profiles
SET
  role = 'admin',
  first_name = 'Sarah',
  last_name = 'Connor',
  headline = 'Platform Administrator & Trust Officer',
  location = 'Global Office',
  is_verified = TRUE
WHERE user_id = '00000000-0000-0000-0000-000000000004';

-- Retrieve Alex's and Samantha's profile IDs
DO $$
DECLARE
  v_alex_id uuid;
  v_sam_id uuid;
  v_proj_id uuid;
  v_cert_id uuid;
BEGIN
  SELECT id INTO v_alex_id FROM profiles WHERE user_id = '00000000-0000-0000-0000-000000000001';
  SELECT id INTO v_sam_id FROM profiles WHERE user_id = '00000000-0000-0000-0000-000000000002';

  -- 3. PORTFOLIO SETTINGS
  UPDATE portfolio_settings
  SET
    visibility = 'public',
    custom_slug = 'alex-rivera',
    show_email = TRUE,
    show_gpa = TRUE,
    show_resume = TRUE,
    allow_recruiter_contact = TRUE,
    theme = 'modern-dark'
  WHERE profile_id = v_alex_id;

  UPDATE portfolio_settings
  SET
    visibility = 'private',
    custom_slug = 'samantha-chen',
    show_email = FALSE,
    show_gpa = FALSE,
    show_resume = FALSE,
    theme = 'sleek-light'
  WHERE profile_id = v_sam_id;

  -- 4. EDUCATION
  INSERT INTO education (
    profile_id, institution, degree, field_of_study, start_date, end_date, is_current, gpa, max_gpa, description, verification_status
  ) VALUES
    (v_alex_id, 'Tech State University', 'bachelors', 'Computer Science & Engineering', '2022-09-01', '2026-06-01', TRUE, 3.85, 4.00, 'Dean’s Honor List. President of the Open Source Developers Club.', 'verified'),
    (v_sam_id, 'Massachusetts Institute of Technology', 'masters', 'Artificial Intelligence', '2023-09-01', '2025-06-01', FALSE, 3.95, 4.00, 'Focus on Computer Vision & Neural Architecture Search.', 'verified')
  ON CONFLICT DO NOTHING;

  -- 5. SKILLS
  INSERT INTO skills (profile_id, name, category, proficiency_level, years_of_experience, is_verified)
  VALUES
    (v_alex_id, 'Node.js', 'Backend', 'advanced', 3.5, TRUE),
    (v_alex_id, 'PostgreSQL', 'Database', 'advanced', 3.0, TRUE),
    (v_alex_id, 'React.js', 'Frontend', 'expert', 4.0, TRUE),
    (v_alex_id, 'Docker', 'DevOps', 'intermediate', 2.0, FALSE),
    (v_sam_id, 'Python', 'Machine Learning', 'expert', 5.0, TRUE),
    (v_sam_id, 'PyTorch', 'Machine Learning', 'expert', 4.0, TRUE),
    (v_sam_id, 'Data Visualization', 'Analytics', 'advanced', 3.0, TRUE)
  ON CONFLICT (profile_id, name) DO NOTHING;

  -- 6. PROJECTS
  INSERT INTO projects (
    profile_id, title, tagline, description, role, status, start_date, end_date, project_url, repository_url, is_featured, verification_status
  ) VALUES (
    v_alex_id,
    'Distributed Asynchronous Job Scheduler',
    'High-throughput distributed task runner built with Node.js and Redis streams',
    'Engineered a scalable job scheduling engine capable of handling 50,000 tasks/second with automatic backpressure and failure retries.',
    'Lead Backend Architect',
    'completed',
    '2024-01-15',
    '2024-06-30',
    'https://taskscheduler-demo.example.com',
    'https://github.com/alexrivera-mock/distributed-task-runner',
    TRUE,
    'verified'
  )
  RETURNING id INTO v_proj_id;

  -- 7. PROJECT TECHNOLOGIES
  IF v_proj_id IS NOT NULL THEN
    INSERT INTO project_technologies (project_id, technology_name)
    VALUES
      (v_proj_id, 'Node.js'),
      (v_proj_id, 'Redis'),
      (v_proj_id, 'PostgreSQL'),
      (v_proj_id, 'Docker')
    ON CONFLICT (project_id, technology_name) DO NOTHING;
  END IF;

  -- 8. CERTIFICATES
  INSERT INTO certificates (
    profile_id, title, issuing_organization, issue_date, does_not_expire, credential_id, credential_url, verification_status
  ) VALUES (
    v_alex_id,
    'AWS Certified Solutions Architect - Associate',
    'Amazon Web Services (AWS)',
    '2024-03-10',
    FALSE,
    'AWS-PSA-90281928',
    'https://aws.amazon.com/verification/mock-id',
    'verified'
  )
  RETURNING id INTO v_cert_id;

  -- 9. INTERNSHIPS
  INSERT INTO internships (
    profile_id, company_name, role_title, location, location_type, start_date, end_date, is_current, description, verification_status
  ) VALUES (
    v_alex_id,
    'CloudScale Labs',
    'Backend Engineering Intern',
    'San Francisco, CA',
    'hybrid',
    '2024-06-01',
    '2024-08-31',
    FALSE,
    'Optimized database query performance across 12 microservices, reducing p99 latency by 42%.',
    'verified'
  )
  ON CONFLICT DO NOTHING;

  -- 10. ACHIEVEMENTS
  INSERT INTO achievements (
    profile_id, title, category, issuer, date_awarded, description, verification_status
  ) VALUES (
    v_alex_id,
    '1st Place Winner - National Collegiate Cloud Hackathon',
    'hackathon',
    'National Science & Cloud Foundation',
    '2024-11-20',
    'Built an automated emergency dispatch coordination platform using real-time edge processing.',
    'verified'
  )
  ON CONFLICT DO NOTHING;

  -- 11. PUBLICATIONS
  INSERT INTO publications (
    profile_id, title, publisher_or_journal, publication_date, authors, doi_or_issn, publication_url, abstract, verification_status
  ) VALUES (
    v_sam_id,
    'Efficient Quantization for Edge Vision Transformers',
    'IEEE Transactions on Pattern Analysis and Machine Intelligence',
    '2025-02-15',
    'Samantha Chen, Dr. David Martinez, et al.',
    '10.1109/TPAMI.2025.001928',
    'https://doi.org/10.1109/TPAMI.2025.001928',
    'Proposes an 8-bit dynamic integer quantization schema achieving 3.8x inference speedup with <0.5% top-1 accuracy degradation.',
    'verified'
  )
  ON CONFLICT DO NOTHING;

  -- 12. PATENTS
  INSERT INTO patents (
    profile_id, title, patent_office, application_number, status, filing_date, inventors, description, verification_status
  ) VALUES (
    v_sam_id,
    'Method and Apparatus for Adaptive On-Device Model Pruning',
    'USPTO',
    'US-18/982,109',
    'pending',
    '2025-01-10',
    'Samantha Chen, Dr. David Martinez',
    'An automated system for dynamically pruning neural network layers based on available device battery and thermal thresholds.',
    'verified'
  )
  ON CONFLICT DO NOTHING;

  -- 13. RECRUITER PROFILES
  INSERT INTO recruiter_profiles (
    user_id, company_name, designation, company_website, company_industry, work_email, verification_status
  ) VALUES (
    '00000000-0000-0000-0000-000000000003',
    'CloudScale Labs',
    'Lead Technical Recruiter',
    'https://cloudscalelabs.example.com',
    'Enterprise Cloud Infrastructure',
    'marcus.vance@cloudscalelabs.example.com',
    'verified'
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- 14. VERIFICATION RECORDS (Restricted Data)
  IF v_cert_id IS NOT NULL THEN
    INSERT INTO verification_records (
      student_id, reviewer_id, target_type, target_id, status, reviewer_notes, evidence_document_url, reviewed_at
    ) VALUES (
      v_alex_id,
      '00000000-0000-0000-0000-000000000004',
      'certificate',
      v_cert_id,
      'verified',
      'AWS digital badge credentials validated through Credly API.',
      'https://evidence.example.com/aws-cert-alex.pdf',
      now()
    )
    ON CONFLICT DO NOTHING;
  END IF;

  -- 15. AUDIT LOGS (Restricted Data)
  INSERT INTO audit_logs (
    user_id, action, entity_type, entity_id, ip_address, changes
  ) VALUES
    ('00000000-0000-0000-0000-000000000004', 'VERIFICATION_APPROVED', 'verification_records', gen_random_uuid(), '127.0.0.1', '{"status": "verified"}'::jsonb),
    ('00000000-0000-0000-0000-000000000001', 'PROFILE_UPDATED', 'profiles', v_alex_id, '127.0.0.1', '{"headline": "Updated to Full Stack Software Engineer"}'::jsonb);

END $$;
