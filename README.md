# Digital Student Portfolio Platform - Backend

A robust, secure, and maintainable backend REST API for a digital student portfolio platform built with Node.js, Express.js, Supabase, and modern ES modules.

---

## 🏛 Layered Architecture

```
src/
├── app.js                 # Express application configuration & middleware pipeline
├── server.js              # Server lifecycle bootstrap & graceful shutdown
├── config/
│   ├── env.js             # Zod environment variable validation
│   ├── logger.js          # Pino structured logger with credential redaction
│   ├── supabase.js        # Supabase client setup & connection check
│   └── swagger.js         # OpenAPI 3.0 specification & Swagger UI
├── constants/
│   ├── errorCodes.js      # Standardized domain error codes
│   ├── httpStatusCodes.js # HTTP status codes enum
│   └── roles.js           # User roles (student, recruiter, admin)
├── controllers/
│   └── health.controller.js # Health probe controller
├── middleware/
│   ├── errorHandler.js    # Centralized error handler (ApiError, Zod, uncaught)
│   ├── notFoundHandler.js # 404 route handler
│   ├── rateLimiter.js     # IP-based rate limiting (general & auth)
│   ├── requestLogger.js   # HTTP request logging with x-request-id correlation
│   └── validate.js        # Zod schema validation middleware
├── models/                # Schema definitions & database mappings
├── repositories/          # Data access layer & persistence queries
├── routes/
│   ├── index.js           # Versioned API router (/api/v1)
│   └── health.routes.js   # Health & readiness probe routes
├── services/              # Business logic & domain orchestrations
├── utils/
│   ├── apiError.js        # Standardized ApiError class hierarchy
│   └── apiResponse.js     # Standardized JSON response envelope
└── validators/
    └── common.validators.js # Reusable validation schemas (UUID, pagination)
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js >= 18.0.0 (v24.x recommended)
- npm >= 9.0.0

### Installation
```bash
npm install
```

### Environment Configuration
Copy `.env.example` to `.env` and fill in your Supabase credentials:
```bash
cp .env.example .env
```

### Development Server
```bash
npm run dev
```

### Running Tests
```bash
# Run unit & integration tests
npm test

# Run tests with coverage report
npm run test:coverage
```

---

## 🔒 Security Decisions & Engineering Rules

1. **Strict Input Validation**: All incoming requests (body, query, params) are validated using Zod before reaching controllers.
2. **Standardized Responses**: Predictable JSON envelopes for both success (`ApiResponse.success`) and error (`ApiResponse.error`) cases.
3. **Data Protection & PII Redaction**: Pino structured logger automatically redacts sensitive fields (passwords, tokens, cookies, authorization headers).
4. **Header Hardening**: Configured Helmet with Content-Security-Policy and cross-origin policies.
5. **Rate Limiting**: Enforced rate limits on public and sensitive routes using `express-rate-limit`.
6. **Graceful Shutdown**: Traps `SIGTERM`, `SIGINT`, `unhandledRejection`, and `uncaughtException` to close HTTP connections safely.
7. **Traceability**: Every request is assigned a unique UUID `x-request-id` header for end-to-end tracing across logs and error traces.

---

## 📡 API Endpoints

### System & Probes
| Method | Endpoint | Probe Type | Description |
|---|---|---|---|
| `GET` | `/` | System | Platform overview and documentation links |
| `GET` | `/api-docs` | Documentation | Interactive Swagger/OpenAPI documentation UI |
| `GET` | `/api/v1/health` | Liveness | Fast probe reporting process health, uptime, and memory without exposing secrets |
| `GET` | `/api/v1/ready` | Readiness | Dependency probe testing live Supabase connectivity (returns `200` when ready, `503` when disconnected) |

### Authentication & Identity
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | No (Rate-limited) | Register a student or recruiter account. Admin registration is strictly blocked. |
| `POST` | `/api/v1/auth/login` | No (Rate-limited) | Authenticate with email and password to receive Supabase access & refresh tokens. |
| `POST` | `/api/v1/auth/logout` | Yes (`Bearer <token>`) | Invalidate active session and sign out. |
| `GET` | `/api/v1/auth/me` | Yes (`Bearer <token>`) | Return authenticated identity, database-verified role, and portfolio profile. |

### Student Profile Management
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `GET` | `/api/v1/profiles/me` | Yes (`Bearer <token>`) | Retrieve current student's full profile and privacy settings. |
| `PUT` | `/api/v1/profiles/me` | Yes (`Bearer <token>`) | Update academic, professional, and contact details with mass-assignment protection. |
| `PATCH` | `/api/v1/profiles/me/settings` | Yes (`Bearer <token>`) | Update portfolio visibility (`public`, `private`, `unlisted`), slug, and contact toggles. |
| `GET` | `/api/v1/profiles/:username` | Optional | View public portfolio profile with strict privacy filtering (masks private email/phone). |

### Skills Management
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/skills` | Yes (`Bearer <token>`) | Create a new skill record (programming, frontend, backend, database, tools, soft skills). Enforces ownership. |
| `GET` | `/api/skills` | Yes (`Bearer <token>`) | Retrieve all skills belonging to the authenticated student with optional category filtering. |
| `GET` | `/api/skills/:id` | Yes (`Bearer <token>`) | Retrieve a single skill with strict cross-student access ownership verification (returns `403` on cross-student access). |
| `PUT` | `/api/skills/:id` | Yes (`Bearer <token>`) | Update skill attributes with ownership verification and duplicate name prevention. |
| `PATCH` | `/api/skills/:id` | Yes (`Bearer <token>`) | Partially update skill attributes with ownership verification. |
| `DELETE` | `/api/skills/:id` | Yes (`Bearer <token>`) | Delete a skill record with ownership verification. |

### Projects Management
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/projects` | Yes (`Bearer <token>`) | Create a project record with title, description, technologies, type, dates, contribution, images, repo URL, and demo URL. |
| `GET` | `/api/projects` | Yes (`Bearer <token>`) | Retrieve all projects belonging to the authenticated student. |
| `GET` | `/api/projects/:id` | Yes (`Bearer <token>`) | Retrieve a single project with strict cross-student access ownership verification (returns `403` on cross-student access). |
| `PUT` | `/api/projects/:id` | Yes (`Bearer <token>`) | Update project attributes and synchronize technologies with ownership verification. |
| `PATCH` | `/api/projects/:id` | Yes (`Bearer <token>`) | Partially update project attributes with ownership verification. |
| `DELETE` | `/api/projects/:id` | Yes (`Bearer <token>`) | Delete a project and associated technologies with ownership verification. |

### Certificates & Credentials Management
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/certificates` | Yes (`Bearer <token>`) | Upload/create certificate (title, issuer, issue date, optional expiry, credential ID/URL, document reference). Private by default (`isPrivate: true`), verification status locked to `pending`. |
| `GET` | `/api/certificates` | Yes (`Bearer <token>`) | Retrieve authenticated student's certificates with optional privacy and verification status filters. |
| `GET` | `/api/certificates/:id` | Yes (`Bearer <token>`) | Retrieve single certificate with ownership and privacy checks (`403` on cross-student access). |
| `PUT`/`PATCH` | `/api/certificates/:id` | Yes (`Bearer <token>`) | Update certificate attributes. Students cannot self-verify (verification status remains pending). |
| `DELETE` | `/api/certificates/:id` | Yes (`Bearer <token>`) | Delete certificate with ownership enforcement. |
| `PATCH` | `/api/certificates/:id/verify` | Yes (`role: 'admin'`) | Authoritatively assign verification status (`verified`, `rejected`, `pending`) with optional remarks. |

### Internships & Experience Management
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/internships` | Yes (`Bearer <token>`) | Create internship record (company, role, description, start/end dates, isCurrent, skills gained). Private by default. |
| `GET` | `/api/internships` | Yes (`Bearer <token>`) | List all internships belonging to authenticated student. |
| `GET` | `/api/internships/:id` | Yes (`Bearer <token>`) | Retrieve single internship with cross-student access enforcement. |
| `PUT`/`PATCH` | `/api/internships/:id` | Yes (`Bearer <token>`) | Update internship attributes and skills gained array. |
| `DELETE` | `/api/internships/:id` | Yes (`Bearer <token>`) | Delete internship record with ownership verification. |
| `PATCH` | `/api/internships/:id/verify` | Yes (`role: 'admin'`) | Administrator verification status update. |

### Honors & Achievements Management
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/achievements` | Yes (`Bearer <token>`) | Create honor/award (title, description, organization, date, evidence reference). Private by default. |
| `GET` | `/api/achievements` | Yes (`Bearer <token>`) | List achievements belonging to authenticated student. |
| `GET` | `/api/achievements/:id` | Yes (`Bearer <token>`) | Retrieve single achievement with ownership check. |
| `PUT`/`PATCH` | `/api/achievements/:id` | Yes (`Bearer <token>`) | Update achievement details. |
| `DELETE` | `/api/achievements/:id` | Yes (`Bearer <token>`) | Delete achievement record with ownership check. |
| `PATCH` | `/api/achievements/:id/verify` | Yes (`role: 'admin'`) | Administrator verification status update. |

### Research Publications Management
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/publications` | Yes (`Bearer <token>`) | Record research publication (title, authors array, venue/publisher, date, DOI/URL, abstract). Private by default. |
| `GET` | `/api/publications` | Yes (`Bearer <token>`) | List publications belonging to authenticated student. |
| `GET` | `/api/publications/:id` | Yes (`Bearer <token>`) | Retrieve single publication with ownership check. |
| `PUT`/`PATCH` | `/api/publications/:id` | Yes (`Bearer <token>`) | Update publication details. |
| `DELETE` | `/api/publications/:id` | Yes (`Bearer <token>`) | Delete publication record with ownership check. |
| `PATCH` | `/api/publications/:id/verify` | Yes (`role: 'admin'`) | Administrator verification status update. |

### Patents & Inventions Management
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/patents` | Yes (`Bearer <token>`) | Document invention/patent (title, inventors array, application/patent number, filing date, grant date, status, official reference). Private by default. |
| `GET` | `/api/patents` | Yes (`Bearer <token>`) | List patents belonging to authenticated student. |
| `GET` | `/api/patents/:id` | Yes (`Bearer <token>`) | Retrieve single patent with ownership check. |
| `PUT`/`PATCH` | `/api/patents/:id` | Yes (`Bearer <token>`) | Update patent details and legal status. |
| `DELETE` | `/api/patents/:id` | Yes (`Bearer <token>`) | Delete patent record with ownership check. |
| `PATCH` | `/api/patents/:id/verify` | Yes (`role: 'admin'`) | Administrator verification status update. |

### File Upload & Storage Management
| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/upload` | Yes (`Bearer <token>`) | Securely upload supporting documents (PDF, PNG, JPG, WEBP). Enforces 5MB max size, generated UUID filenames, and returns file reference path (`/uploads/...`). Documents are stored externally rather than as large binary blobs in database documents. |

---

## 🎨 Interactive Frontend UI

The platform includes a responsive, glassmorphic UI served by Express:
- **Interactive Dashboard**: Mounted at `/` (serving `public/index.html`).
- **Phase 5 Modules & Reusable Components**:
  - `AchievementCards.js`: Modular cards for all 5 achievement types featuring verification badges (`✓ Verified Authentic`, `⏳ Pending Verification`, `✕ Verification Rejected`), privacy pills (`🔒 Private`, `🌐 Public`), and direct evidence links.
  - `CertificateForm.js`: Responsive credential form with live file upload, expiration date locks, and date range validation.
  - `AchievementForms.js`: Complete set of responsive forms (`InternshipForm`, `AchievementForm`, `PublicationForm`, `PatentForm`) and `DetailViewModal` displaying full inspection records, document preview links, authenticity disclaimers, and 1-click admin verification controls.
  - `SkillForm.js` & `SkillList.js`: Technical competencies and proficiency management.
  - `ProjectForm.js` & `ProjectCard.js`: Project showcase with tags, links, and featured toggles.
  - `ConfirmDialog.js`: Accessible modal dialog for destructive deletion confirmations.
- **Context Switcher**: Instant switching between simulated student accounts (Alex Rivera & Samantha Chen) and Institutional Administrator (Sarah Connor) for live testing of cross-student privacy, ownership enforcement, and verification authority.

---

## 🔑 Secure First-Admin Bootstrap Procedure

To prevent privilege escalation, the public registration endpoint strictly rejects `role: 'admin'`. The initial platform administrator must be provisioned through one of the two secure methods below:

### Method 1: Using the Privileged CLI Script
Run the bootstrap script from a secure server terminal with access to `.env` (requires `SUPABASE_SERVICE_ROLE_KEY`):

```bash
node scripts/bootstrap-admin.js \
  --email="admin@platform.com" \
  --password="SuperSecureAdminPassword123!" \
  --first="Platform" \
  --last="Administrator"
```

### Method 2: Direct SQL via Supabase Dashboard / psql
If the user already signed up with a standard student/recruiter account, upgrade them directly via SQL using a service/superuser role:

```sql
UPDATE public.profiles
SET role = 'admin', is_verified = TRUE
WHERE user_id = 'YOUR-USER-UUID-FROM-AUTH.USERS';
```

---

## 🗄️ Database Migrations & Schema (Supabase / PostgreSQL & Mongoose)

Version-controlled SQL migrations reside in `supabase/migrations/`:
1. `20261016140000_01_extensions_and_enums.sql` - PostgreSQL extensions (`uuid-ossp`, `pgcrypto`) and domain enums (`user_role`, `verification_status`, etc.).
2. `20261016140001_02_create_tables_and_constraints.sql` - Core 14 relational tables, foreign keys (`ON DELETE CASCADE`), and check constraints.
3. `20261016140002_03_create_indexes.sql` - B-Tree indexes and GIN full-text search indexes for profiles, projects, skills, and search lookups.
4. `20261016140003_04_create_triggers_and_functions.sql` - `updated_at` triggers, privilege escalation prevention, and auth user onboarding hook.
5. `20261016140004_05_row_level_security.sql` - Strict Row Level Security (RLS) policies for owner-only writes, public visibility rules, and restricted administrative data.
6. `20261016140005_06_add_profile_academic_fields.sql` - Profile academic fields and validation constraints.
7. `20261016140006_07_projects_and_skills_enhancements.sql` - Project type, contribution, image URLs, and skills category constraints.
8. `20261016140007_08_phase5_achievements_and_privacy.sql` - Phase 5 privacy columns (`is_private`), document/evidence references, skills gained, venue, and official references.
9. `20261016140008_09_storage_buckets_and_policies.sql` - Phase 6 Supabase Storage buckets (`profile-images`, `project-images`, `certificates`), storage RLS policies, and PostgreSQL `file_records` metadata table.

### Generating & Applying Migrations

```bash
# Generate consolidated SQL migration bundle
npm run db:migrate

# Apply using Supabase CLI (local or linked project)
supabase db push
# or
supabase migration up

# Apply to a remote PostgreSQL / Supabase connection using psql
psql "$DATABASE_URL" -f supabase/consolidated_migration.sql

# Seed local development data (DO NOT RUN IN PRODUCTION)
npm run db:seed
# or
psql "$DATABASE_URL" -f supabase/seed.sql
```

---

## 🔒 Phase 6: Secure File Storage (Supabase Storage)

The platform implements enterprise-grade storage security using Supabase Storage and PostgreSQL metadata persistence:

### Storage Buckets & Policies

| Bucket | Visibility | Max Size | Allowed MIME Types | Intended Assets |
|---|---|---|---|---|
| `profile-images` | **Public** | 2 MB | `image/jpeg`, `image/png`, `image/webp` | Profile avatars (`avatar_url`) |
| `project-images` | **Public** | 5 MB | `image/jpeg`, `image/png`, `image/webp`, `image/gif` | Project screenshots, thumbnails |
| `certificates` | **Private** | 10 MB | `application/pdf`, `image/jpeg`, `image/png` | Diplomas, transcripts, credentials |

### Key Security Guardrails
1. **Binary Magic Bytes Sniffing**: Never trusts file extensions or declared headers. Scans binary signatures (PDF, PNG, JPG, WebP, GIF) and blocks executables/scripts (PE/MZ, ELF, shell scripts).
2. **User-Namespaced Safe Paths**: Storage paths are strictly prefixed with `<authenticated_user_id>/` and generated using cryptographically random UUIDs to eliminate path traversal (`../`) and overwrite collisions.
3. **Private by Default**: Official certificate proof documents are stored in the private `certificates` bucket (`public: false`) and can only be accessed via temporary signed URLs.
4. **Short-Lived Signed URLs**: Owner students and authorized administrators generate temporary signed URLs (`GET /api/v1/storage/signed-url` or `GET /api/v1/certificates/:id/document-url`) with bounded expiration (default: 5 mins, max: 1 hr).
5. **No Frontend Storage Credentials**: Privileged keys (`SUPABASE_SERVICE_ROLE_KEY`) are kept strictly on the backend API gateway.
6. **Transactional Compensation & Safe Deletion**: If database metadata persistence fails during upload, the uploaded storage file is immediately purged. File replacements upload the new asset first before cleaning up the previous asset.
7. **PostgreSQL Relational Metadata**: All file references and sizes are stored in `file_records`, avoiding database binary bloat.

### Storage API Endpoints
- `POST /api/v1/storage/upload` - Secure upload to target bucket with binary validation
- `GET /api/v1/storage/signed-url` - Generate short-lived signed URL for private document
- `GET /api/v1/storage/files` - List student's uploaded file records
- `GET /api/v1/storage/files/:id` - Fetch file record and active URL
- `DELETE /api/v1/storage/files/:id` - Safely delete database record and storage object
- `POST /api/v1/profiles/me/avatar` - Upload profile avatar and update profile
- `POST /api/v1/certificates/:id/document` - Upload certificate proof document
- `GET /api/v1/certificates/:id/document-url` - Get signed URL for certificate proof
- `POST /api/v1/projects/:id/thumbnail` - Upload project showcase thumbnail

For manual bucket setup in the Supabase Studio dashboard, see [docs/STORAGE_CONFIGURATION.md](docs/STORAGE_CONFIGURATION.md).

---

## 📄 Phase 7: Professional Resume Generator

The platform includes a server-side vector PDF and live responsive HTML resume generation engine:

### Key Architectural Features
1. **Portfolio Data as Source of Truth**: Strictly pulls from saved student profile records, education, skills, projects, internships, certificates, and achievements. Never hallucinates or synthesizes qualifications.
2. **Three Professional Templates**:
   - `modern`: Sleek contemporary layout with custom hex accent colors (`#2563eb`), dual-column or clean rule separation, and modern typography.
   - `classic`: Ivy-league academic layout with serif headings (`Times-Roman`), full horizontal divider rules, and centered headers.
   - `minimal`: Clean, high-density layout optimized for tech and engineering resumes with subtle separators and compact margins.
3. **Selectable Sections & Item Filtering**:
   - Students can toggle sections on/off (`summary`, `education`, `skills`, `projects`, `internships`, `certificates`, `achievements`).
   - Granular item inclusion/exclusion by record ID (`selectedProjects`, `selectedSkills`, etc.).
   - Contact privacy controls (`includeEmail`, `includePhone`, `includeLocation`, `includeLinks`).
4. **Binary Vector PDF Generation (PDFKit)**:
   - High-fidelity vector typography and vector divider lines without external headless browser overhead.
   - Smart page-break thresholding (`ensureSpace()`) preventing orphaned headers and awkward split entries.
   - Automatic multi-page numbering (`Page X of Y`) in footers.
   - Text sanitization against control character injection.
5. **Print-Friendly HTML Layout (`@media print`)**:
   - Standalone responsive HTML preview (`GET /api/v1/resume/view`).
   - Standard `@page { size: A4 portrait; margin: 12mm 15mm; }` definitions.
   - `page-break-inside: avoid;` and `break-inside: avoid;` rules on all items and section headers.
   - Browser print-to-PDF ready with color preservation (`-webkit-print-color-adjust: exact`).
6. **Graceful Degradation for Missing Fields**: Missing optional summaries, GPAs, descriptions, or URLs are omitted smoothly without broken separators or empty bullet points.
7. **XSS Protection**: All user-controlled text strings in HTML output are sanitized with HTML entity encoding (`&`, `<`, `>`, `"`, `'`).

### Resume API Endpoints

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `GET` | `/api/v1/resume/preview` | Yes (`Bearer <token>`) | Get structured JSON preview with all aggregated portfolio data, available sections, and default selections. |
| `POST` | `/api/v1/resume/preview` | Yes (`Bearer <token>`) | Preview custom resume structure with specific sections, filters, template, and accent color. |
| `GET` | `/api/v1/resume/view` | Yes (`Bearer <token>`) | Render standalone responsive HTML resume view ready for browser preview or native browser print-to-PDF (`Ctrl+P`). |
| `GET` | `/api/v1/resume/download` | Yes (`Bearer <token>`) | Generate and download binary vector PDF resume (`Content-Type: application/pdf`). Supports query options `template`, `accentColor`, and `inline=true` for browser PDF viewer display. |
| `POST` | `/api/v1/resume/download` | Yes (`Bearer <token>`) | Generate customized binary vector PDF with body payload specifying section toggles and item filters. |

---

## 🔍 Phase 8: Recruiter Discovery & Institutional Admin Governance

Phase 8 provides role-specific modules for enterprise talent recruiters and institutional platform administrators with strict RBAC, data immutability, privacy protection, and audit logging.

### 💼 Recruiter Module
- **Candidate Discovery & Search**:
  - Filter public student profiles by `skills` (e.g. `React, Python`), `department` (e.g. `Computer Science`), `degree` (e.g. `bachelors`), `projects` (keyword), and `graduationYear` (e.g. `2026`).
  - Safe query limits: Enforces max `limit: 50` per request with pagination offsets (`page`, `limit`, `total`, `totalPages`).
  - **Strict Privacy Guarantees**:
    - **Never** exposes student profiles marked `visibility: 'private'`.
    - **Never** exposes contact information unless student settings explicitly permit (`show_email: true` and `allow_recruiter_contact: true`).
    - Excludes private records (`is_private: true` on projects, certificates, internships, etc.).
  - **Read-Only Guarantees**: Recruiters cannot edit, create, or delete student-owned data. All mutation attempts return `403 Forbidden`.

#### Recruiter API Endpoints

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `GET` | `/api/v1/recruiter/dashboard` | Yes (`role: 'recruiter' \| 'admin'`) | Get recruiter talent search overview and candidate availability metrics. |
| `GET` | `/api/v1/recruiter/students` | Yes (`role: 'recruiter' \| 'admin'`) | Search public student candidates with multi-faceted filtering, pagination, and privacy masking. |
| `GET` | `/api/v1/recruiter/students/:identifier` | Yes (`role: 'recruiter' \| 'admin'`) | View full public portfolio of a student candidate with contact privacy protection. |

---

### 👮 Admin Governance Module
- **Admin-Only Dashboard Metrics**:
  - Total registered users, breakdown by role (`student`, `recruiter`, `admin`).
  - Account health: active vs suspended accounts count.
  - Verification queue count across supported record types (`certificates`, `internships`, `achievements`, `publications`, `patents`, unverified profiles).
- **User Account Management & Suspension**:
  - List and search all user profiles with role and status filtering (`GET /api/v1/admin/users`).
  - Comprehensive profile inspection (`GET /api/v1/admin/users/:id`).
  - Suspend or reactivate accounts (`PATCH /api/v1/admin/users/:id/status`). Suspended accounts are immediately blocked from authentication.
  - Self-suspension protection: Administrators cannot suspend their own account to prevent administrative lockouts.
- **Record Verification Review & History**:
  - Institutional queue for pending credentials (`GET /api/v1/admin/verifications/pending`).
  - Authoritative status update (`PATCH /api/v1/admin/verifications/:recordType/:recordId`): `verified`, `rejected`, `pending` with optional reviewer remarks.
- **Immutable Audit Trail (`audit_logs`)**:
  - All administrative mutations (`SUSPEND_USER`, `REACTIVATE_USER`, `VERIFY_RECORD`, `REJECT_RECORD`) write append-only records to PostgreSQL `audit_logs` storing admin `user_id`, `action`, `entity_type`, `entity_id`, `changes`, `ip_address`, `user_agent`, and `created_at`.
  - Auditable via `GET /api/v1/admin/audit-logs` with pagination and entity/action filters.
- **Zero Elevation Privilege Guarantee**: Public registration API strictly rejects `role: 'admin'`, preventing privilege escalation attacks.

#### Admin API Endpoints

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `GET` | `/api/v1/admin/dashboard` | Yes (`role: 'admin'`) | Real-time system overview, account metrics, and pending verifications count. |
| `GET` | `/api/v1/admin/users` | Yes (`role: 'admin'`) | List registered platform accounts with pagination, search, role, and status filtering. |
| `GET` | `/api/v1/admin/users/:id` | Yes (`role: 'admin'`) | Comprehensive user inspection including credentials and audit history. |
| `PATCH` | `/api/v1/admin/users/:id/status` | Yes (`role: 'admin'`) | Suspend or reactivate account with required action and audit logging. |
| `GET` | `/api/v1/admin/verifications/pending` | Yes (`role: 'admin'`) | Queue of submitted student records awaiting institutional review. |
| `PATCH` | `/api/v1/admin/verifications/:recordType/:recordId` | Yes (`role: 'admin'`) | Authoritatively assign verification status (`verified`, `rejected`, `pending`) with audit logging. |
| `GET` | `/api/v1/admin/verifications/history` | Yes (`role: 'admin'`) | Review institutional verification decisions trail. |
| `GET` | `/api/v1/admin/audit-logs` | Yes (`role: 'admin'`) | Query immutable system audit logs with pagination and filters. |

---

## 🚀 Phase 10: Final Testing & Deployment Preparation

Phase 10 solidifies the platform for enterprise production readiness through automated verification, dependency audits, NoSQL injection defenses, dual-database health monitoring, containerization, and comprehensive operational documentation:

### Key Deliverables & Hardening Measures
1. **Zero-Vulnerability Security Posture**:
   - `npm audit`: **0 vulnerabilities** across all production and development packages.
   - Helmet HTTP security headers (Content Security Policy, X-Frame-Options, X-Content-Type-Options).
   - Strict CORS origin whitelisting with credentials support.
2. **Dual-Database Lifecycle & NoSQL Injection Protection**:
   - Integrated MongoDB connection lifecycle (`src/config/mongodb.js`) with automatic connection pooling and graceful disconnection.
   - `mongoSanitize` middleware mounted globally to recursively strip `$` and `.` characters from user input.
   - Dual-database readiness probe (`GET /api/v1/ready`) verifying both PostgreSQL and MongoDB status, returning `503 Service Unavailable` on database failure without leaking sensitive errors.
3. **Automated Production Build Verification**:
   - `npm run build`: Executes `scripts/build-verify.js` to ensure static frontend assets and components exist, and validates backend JavaScript syntax across all entry points.
4. **Hardened Multi-Stage Docker Containerization**:
   - Multi-stage `Dockerfile` running as unprivileged `node` user with built-in health checks.
   - `docker-compose.yml` for unified local or production orchestration of the API Gateway and MongoDB companion container.
5. **Production Documentation**:
   - [Production Deployment Guide](docs/DEPLOYMENT_GUIDE.md): Detailed instructions for Docker, PM2, Nginx, cloud platforms, and disaster recovery.
   - [Complete API Documentation](docs/API_DOCUMENTATION.md): Reference for all 30+ endpoints across all modules.
   - [Database Architecture & Schema Documentation](docs/DATABASE_DOCUMENTATION.md): Deep dive into 14 PostgreSQL tables, RLS policies, indexes, and Mongoose models.
   - [Implementation Checklist & QA Audit](docs/IMPLEMENTATION_CHECKLIST.md): Authoritative phase verification matrix and genuine test results.
   - [Storage Configuration Guide](docs/STORAGE_CONFIGURATION.md): Supabase Storage bucket policies and MIME specifications.

---

## 📋 Phase Roadmap
- [x] **Phase 1**: Backend Foundation & Infrastructure (Layered architecture, config, logging, error handling, rate limiting, OpenAPI, health check, Vitest)
- [x] **Phase 2**: PostgreSQL Relational Schema & Row Level Security (14 tables, constraints, GIN search indexes, triggers, RLS policies, seed data)
- [x] **Phase 3**: Secure Authentication & RBAC (Supabase Auth integration, token verification, registration/login/logout/me, role guards, rate limiting, first-admin bootstrap)
- [x] **Phase 4**: Student Profile Management APIs (Personal profile GET/PUT, settings PATCH, public viewing GET /:username with privacy guards)
- [x] **Phase 4 (Extended)**: Skills and Projects (CRUD, Mongoose models, validation, ownership enforcement, cross-student authorization, responsive forms, cards, and modal dialogs)
- [x] **Phase 5**: Student Achievements Management (Certificates, internships, honors/awards, publications, patents, secure 5MB uploads, privacy by default, admin-only verification workflow)
- [x] **Phase 6**: Secure File Storage (Supabase Storage buckets, magic bytes inspection, user isolation, short-lived signed URLs, transactional rollback compensation, PostgreSQL metadata)
- [x] **Phase 7**: Professional Resume Generator (Multi-template vector PDF generation with PDFKit, selectable sections, live preview, print-friendly CSS @media print, page breaks, data source of truth, XSS protection)
- [x] **Phase 8**: Recruiter Discovery & Institutional Admin Governance (Candidate search & multi-faceted filters, safe limits, privacy masking, user account suspension/reactivation, verification review queue, immutable audit logs)
- [x] **Phase 10**: Final Testing & Deployment Preparation (Automated test suites across all 10 phases [27 files, 274 tests], zero vulnerabilities, NoSQL sanitization, dual-db readiness probe, build verification, Docker configs, complete documentation guides)
