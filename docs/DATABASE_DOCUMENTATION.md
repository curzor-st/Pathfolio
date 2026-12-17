# Database Architecture & Schema Documentation
## Digital Student Portfolio Platform

This document describes the dual-database persistence architecture, relational PostgreSQL schemas, custom enums, indexes, triggers, Row Level Security (RLS) policies, and Mongoose document models.

---

## 📑 Table of Contents
1. [Persistence Architecture Overview](#1-persistence-architecture-overview)
2. [PostgreSQL Schema & Tables (Supabase)](#2-postgresql-schema--tables-supabase)
3. [Custom PostgreSQL Enums](#3-custom-postgresql-enums)
4. [Indexes & Performance Optimizations](#4-indexes--performance-optimizations)
5. [Database Triggers & Security Functions](#5-database-triggers--security-functions)
6. [Row Level Security (RLS) Policies](#6-row-level-security-rls-policies)
7. [MongoDB Document Models (Mongoose)](#7-mongodb-document-models-mongoose)
8. [Supabase Storage Buckets & Policies](#8-supabase-storage-buckets--policies)
9. [Data Migrations & Versioning](#9-data-migrations--versioning)

---

## 1. Persistence Architecture Overview

The platform uses a hybrid database design:
- **Primary Source of Truth**: Managed **PostgreSQL (Supabase)**. Enforces ACID guarantees, relational integrity, foreign key cascades, role escalation guards, and fine-grained Row Level Security (RLS).
- **Secondary / Cache Document Store**: **MongoDB (Mongoose)**. Provides flexible document caching, fast JSON resume rendering, and document aggregations.
- **Binary Object Storage**: **Supabase Storage**. High-durability S3-compatible asset store partitioned into public and private buckets.

```
┌────────────────────────────────────────────────────────┐
│             Digital Student Portfolio Platform         │
└───────────────┬────────────────────────┬───────────────┘
                │                        │
       Relational Engine          Document Engine
                │                        │
                ▼                        ▼
     PostgreSQL (Supabase)       MongoDB (Mongoose)
    - 14 Core Tables            - 7 Domain Models
    - Strict Foreign Keys       - Flexible Caching
    - Row Level Security        - Resume Projections
    - GIN Full-Text Indexes     - Fast Query Filtering
```

---

## 2. PostgreSQL Schema & Tables (Supabase)

The relational schema comprises 14 dedicated tables organized in `supabase/migrations/`:

### 1. `profiles`
Primary user profile, academic credentials, and privacy controls.
- `id` (UUID, PK, `gen_random_uuid()`): Profile record identifier.
- `user_id` (UUID, UNIQUE, FK -> `auth.users.id` ON DELETE CASCADE): Supabase auth identity.
- `role` (`user_role`, NOT NULL, DEFAULT `'student'`): Account role (`student`, `recruiter`, `admin`).
- `first_name` (VARCHAR(100), NOT NULL): First name.
- `last_name` (VARCHAR(100), NOT NULL): Last name.
- `username` (VARCHAR(50), UNIQUE): URL-friendly slug.
- `headline` (VARCHAR(200)): Professional title/tagline.
- `bio` (TEXT): Detailed biography.
- `department` (VARCHAR(100)): Academic department.
- `degree` (`degree_type`): Program level (`bachelors`, `masters`, `doctorate`, `associate`, `certificate`, `other`).
- `graduation_year` (INTEGER): Expected/completed graduation year.
- `gpa` (NUMERIC(3,2)): Cumulative grade point average (0.00 to 4.00).
- `avatar_url` (TEXT): Profile picture reference.
- `visibility` (`visibility_status`, DEFAULT `'public'`): Public, private, or unlisted.
- `show_email` (BOOLEAN, DEFAULT FALSE): Toggle for public email exposure.
- `show_phone` (BOOLEAN, DEFAULT FALSE): Toggle for public phone exposure.
- `allow_recruiter_contact` (BOOLEAN, DEFAULT TRUE): Toggle allowing recruiter discovery.
- `is_verified` (BOOLEAN, DEFAULT FALSE): Student identity verified flag.
- `is_suspended` (BOOLEAN, DEFAULT FALSE): Account administrative suspension flag.
- `created_at` (TIMESTAMPTZ, DEFAULT `now()`)
- `updated_at` (TIMESTAMPTZ, DEFAULT `now()`)

### 2. `skills`
Student technical competencies and soft skills.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `name` (VARCHAR(100), NOT NULL): Skill name (e.g., 'React', 'PostgreSQL').
- `category` (`skill_category`, NOT NULL): Category ('programming', 'frontend', 'backend', 'database', 'tools', 'soft_skills', 'other').
- `level` (`skill_level`, NOT NULL): Proficiency ('beginner', 'intermediate', 'advanced', 'expert').
- `years_of_experience` (NUMERIC(3,1), DEFAULT 0)
- `is_verified` (BOOLEAN, DEFAULT FALSE)
- Unique constraint: `(user_id, lower(name))` prevents duplicates per user.

### 3. `projects`
Showcase of student work and technical applications.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `title` (VARCHAR(200), NOT NULL)
- `description` (TEXT, NOT NULL)
- `project_type` (`project_type`, DEFAULT `'academic'`)
- `role_or_contribution` (TEXT)
- `repo_url` (TEXT)
- `demo_url` (TEXT)
- `is_featured` (BOOLEAN, DEFAULT FALSE)
- `is_private` (BOOLEAN, DEFAULT FALSE)
- `start_date` (DATE)
- `end_date` (DATE)

### 4. `project_technologies`
Relational join table associating projects with specific technologies.
- `id` (UUID, PK)
- `project_id` (UUID, FK -> `projects.id` ON DELETE CASCADE)
- `name` (VARCHAR(100), NOT NULL)

### 5. `project_images`
Screenshots and visual artifacts linked to projects.
- `id` (UUID, PK)
- `project_id` (UUID, FK -> `projects.id` ON DELETE CASCADE)
- `url` (TEXT, NOT NULL)
- `caption` (VARCHAR(255))
- `display_order` (INTEGER, DEFAULT 0)

### 6. `certificates`
Official certifications and licenses with verification workflow.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `title` (VARCHAR(200), NOT NULL)
- `issuer` (VARCHAR(200), NOT NULL)
- `issue_date` (DATE, NOT NULL)
- `expiry_date` (DATE)
- `credential_id` (VARCHAR(200))
- `credential_url` (TEXT)
- `document_reference` (TEXT): Safe path in private Supabase Storage bucket.
- `is_private` (BOOLEAN, DEFAULT TRUE): Private by default.
- `verification_status` (`verification_status`, DEFAULT `'pending'`)
- `verified_at` (TIMESTAMPTZ)
- `verified_by` (UUID, FK -> `auth.users.id`)

### 7. `internships`
Work experience, corporate internships, and co-ops.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `company` (VARCHAR(200), NOT NULL)
- `role` (VARCHAR(200), NOT NULL)
- `start_date` (DATE, NOT NULL)
- `end_date` (DATE)
- `is_current` (BOOLEAN, DEFAULT FALSE)
- `description` (TEXT)
- `skills_gained` (TEXT[])
- `is_private` (BOOLEAN, DEFAULT TRUE)
- `verification_status` (`verification_status`, DEFAULT `'pending'`)

### 8. `achievements`
Awards, honors, competitions, and hackathons.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `title` (VARCHAR(200), NOT NULL)
- `organization` (VARCHAR(200), NOT NULL)
- `issue_date` (DATE, NOT NULL)
- `description` (TEXT)
- `evidence_url` (TEXT)
- `is_private` (BOOLEAN, DEFAULT TRUE)
- `verification_status` (`verification_status`, DEFAULT `'pending'`)

### 9. `publications`
Peer-reviewed papers, conference proceedings, and journals.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `title` (VARCHAR(300), NOT NULL)
- `authors` (TEXT[], NOT NULL)
- `venue` (VARCHAR(200), NOT NULL)
- `publication_date` (DATE, NOT NULL)
- `doi` (VARCHAR(100))
- `abstract` (TEXT)
- `is_private` (BOOLEAN, DEFAULT TRUE)
- `verification_status` (`verification_status`, DEFAULT `'pending'`)

### 10. `patents`
Intellectual property, utility patents, and design filings.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `title` (VARCHAR(300), NOT NULL)
- `inventors` (TEXT[], NOT NULL)
- `patent_number` (VARCHAR(100), NOT NULL)
- `filing_date` (DATE, NOT NULL)
- `grant_date` (DATE)
- `status` (`patent_status`, DEFAULT `'pending'`)
- `official_url` (TEXT)
- `is_private` (BOOLEAN, DEFAULT TRUE)
- `verification_status` (`verification_status`, DEFAULT `'pending'`)

### 11. `education`
Institutional academic degrees and coursework records.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `institution` (VARCHAR(200), NOT NULL)
- `degree` (`degree_type`, NOT NULL)
- `field_of_study` (VARCHAR(150), NOT NULL)
- `start_date` (DATE, NOT NULL)
- `end_date` (DATE)
- `grade_point_average` (NUMERIC(3,2))

### 12. `file_records`
PostgreSQL metadata index for all assets stored in Supabase Storage.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `bucket_id` (VARCHAR(50), NOT NULL): `profile-images`, `project-images`, `certificates`.
- `storage_path` (TEXT, NOT NULL, UNIQUE): `<userId>/<uuid>.<ext>`.
- `original_name` (VARCHAR(255), NOT NULL)
- `mime_type` (VARCHAR(100), NOT NULL)
- `size_bytes` (BIGINT, NOT NULL)
- `is_public` (BOOLEAN, NOT NULL)
- `created_at` (TIMESTAMPTZ, DEFAULT `now()`)

### 13. `audit_logs`
Append-only system audit log tracking security mutations and admin interventions.
- `id` (UUID, PK)
- `actor_id` (UUID, FK -> `auth.users.id` ON DELETE SET NULL)
- `action` (VARCHAR(100), NOT NULL): e.g., `SUSPEND_USER`, `VERIFY_RECORD`.
- `entity_type` (VARCHAR(50), NOT NULL): `user`, `certificate`, `achievement`, etc.
- `entity_id` (VARCHAR(100), NOT NULL)
- `changes` (JSONB): Diff showing previous vs new state.
- `ip_address` (INET)
- `user_agent` (TEXT)
- `created_at` (TIMESTAMPTZ, DEFAULT `now()`)

### 14. `verification_requests`
Queue records coordinating multi-party institutional verifications.
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE)
- `record_type` (VARCHAR(50), NOT NULL)
- `record_id` (UUID, NOT NULL)
- `status` (`verification_status`, DEFAULT `'pending'`)
- `reviewer_notes` (TEXT)
- `created_at` (TIMESTAMPTZ, DEFAULT `now()`)

---

## 3. Custom PostgreSQL Enums

```sql
CREATE TYPE user_role AS ENUM ('student', 'recruiter', 'admin');
CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'rejected');
CREATE TYPE visibility_status AS ENUM ('public', 'private', 'unlisted');
CREATE TYPE skill_category AS ENUM ('programming', 'frontend', 'backend', 'database', 'tools', 'soft_skills', 'other');
CREATE TYPE skill_level AS ENUM ('beginner', 'intermediate', 'advanced', 'expert');
CREATE TYPE project_type AS ENUM ('academic', 'personal', 'open_source', 'hackathon', 'capstone', 'client');
CREATE TYPE degree_type AS ENUM ('bachelors', 'masters', 'doctorate', 'associate', 'certificate', 'other');
CREATE TYPE patent_status AS ENUM ('pending', 'granted', 'provisional', 'expired', 'abandoned');
```

---

## 4. Indexes & Performance Optimizations

### B-Tree Indexes
- `idx_profiles_user_id`: Fast join on `profiles.user_id`.
- `idx_profiles_username`: High-speed URL slug lookup.
- `idx_profiles_visibility`: Fast filtering for recruiter candidate queries.
- `idx_skills_user_category`: Composite index on `(user_id, category)`.
- `idx_projects_user_featured`: Composite index on `(user_id, is_featured)`.
- `idx_file_records_user_bucket`: Composite index on `(user_id, bucket_id)`.
- `idx_audit_logs_actor_action`: Composite index for administrative timeline queries.

### GIN Full-Text Search Indexes
- `idx_profiles_search`: GIN index on `to_tsvector('english', first_name || ' ' || last_name || ' ' || coalesce(headline, ''))`.
- `idx_projects_search`: GIN index on `to_tsvector('english', title || ' ' || description)`.

---

## 5. Database Triggers & Security Functions

### 1. Auto-updating Timestamps (`update_timestamp`)
Automatically sets `updated_at = now()` across all tables before updates.

### 2. Privilege Escalation Prevention (`prevent_role_escalation`)
PostgreSQL trigger function blocking standard users from changing their own `role` or `is_verified` flags:
```sql
CREATE OR REPLACE FUNCTION prevent_role_escalation()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.role != OLD.role OR NEW.is_verified != OLD.is_verified) THEN
    -- Check if calling user is an authorized platform administrator
    IF NOT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    ) THEN
      RAISE EXCEPTION 'Privilege escalation rejected: only administrators may alter role or verification status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 3. New User Onboarding Hook (`handle_new_user`)
Trigger bound to `auth.users` on `INSERT`: Automatically seeds a corresponding `public.profiles` row with default role `'student'`.

---

## 6. Row Level Security (RLS) Policies

All 14 tables enforce strict PostgreSQL Row Level Security:

| Table | SELECT Policy | INSERT / UPDATE / DELETE Policy |
|---|---|---|
| `profiles` | Public if `visibility = 'public'`, Owner can view own profile, Admins can view all | Owner can update own profile (non-privileged fields), Admins can update all |
| `skills` | Public if parent profile is public, Owner can view own | Owner only |
| `projects` | Public if parent profile is public AND `is_private = false`, Owner can view all own | Owner only |
| `certificates` | Public if parent profile is public AND `is_private = false`, Owner can view all own, Admins can view all | Owner can insert/update attributes (cannot self-verify), Admins can verify |
| `internships` | Public if parent profile is public AND `is_private = false`, Owner can view all own | Owner only (Admins can verify) |
| `achievements` | Public if parent profile is public AND `is_private = false`, Owner can view all own | Owner only (Admins can verify) |
| `publications` | Public if parent profile is public AND `is_private = false`, Owner can view all own | Owner only (Admins can verify) |
| `patents` | Public if parent profile is public AND `is_private = false`, Owner can view all own | Owner only (Admins can verify) |
| `file_records` | Owner can view own files, Admins can view all | Owner only |
| `audit_logs` | Admins only | System append-only (No updates or deletes permitted) |

---

## 7. MongoDB Document Models (Mongoose)

Mongoose schemas reside in `src/models/*.model.js` and provide document-level validation and projections:

- `SkillModel` (`src/models/skill.model.js`): Models student skills, proficiency tiers, and duplicate protection.
- `ProjectModel` (`src/models/project.model.js`): Models projects, embedded technology tags, URLs, and showcase attributes.
- `CertificateModel` (`src/models/certificate.model.js`): Models credentials, credential IDs, expiration locks, and pending verification status.
- `InternshipModel` (`src/models/internship.model.js`): Models workplace experiences and competencies gained.
- `AchievementModel` (`src/models/achievement.model.js`): Models honors and evidence links.
- `PublicationModel` (`src/models/publication.model.js`): Models research publications and author arrays.
- `PatentModel` (`src/models/patent.model.js`): Models patents and legal statuses.

### NoSQL Injection Defense
All requests processed by Express pass through `mongoSanitize` (`src/middleware/mongoSanitize.js`) which recursively strips keys starting with `$` or containing `.`, completely mitigating NoSQL operator injection.

---

## 8. Supabase Storage Buckets & Policies

Configured via `supabase/migrations/20261016140008_09_storage_buckets_and_policies.sql`:

1. **`profile-images`**
   - Visibility: `public: true`
   - Max file size: 2 MB (`2097152` bytes)
   - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`
   - Path constraint: `<auth.uid()>/<uuid>.<ext>`
2. **`project-images`**
   - Visibility: `public: true`
   - Max file size: 5 MB (`5242880` bytes)
   - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`
   - Path constraint: `<auth.uid()>/<uuid>.<ext>`
3. **`certificates`**
   - Visibility: `public: false` (**Private**)
   - Max file size: 10 MB (`10485760` bytes)
   - Allowed MIME types: `application/pdf`, `image/jpeg`, `image/png`
   - Path constraint: `<auth.uid()>/<uuid>.<ext>`
   - Access: Requires signed token generated via backend API.

---

## 9. Data Migrations & Versioning

Migrations are applied sequentially:
```bash
# Verify migrations directory
ls -la supabase/migrations/

# Push to linked Supabase database
supabase db push
```
All schema changes are tracked in git and must follow timestamped version prefixes (`YYYYMMDDHHMMSS_XX_description.sql`).
