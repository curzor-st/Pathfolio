# Complete API Reference Documentation
## Digital Student Portfolio Platform

This document provides exhaustive reference documentation for all REST API endpoints provided by the Digital Student Portfolio Platform gateway.

---

## 📑 Table of Contents
1. [Overview & Standards](#1-overview--standards)
2. [Global Error Handling](#2-global-error-handling)
3. [System & Health Probes](#3-system--health-probes)
4. [Authentication & Identity](#4-authentication--identity)
5. [Student Profile Management](#5-student-profile-management)
6. [Skills Management](#6-skills-management)
7. [Projects Management](#7-projects-management)
8. [Certificates & Credentials](#8-certificates--credentials)
9. [Internships & Experience](#9-internships--experience)
10. [Honors & Achievements](#10-honors--achievements)
11. [Research Publications](#11-research-publications)
12. [Patents & Inventions](#12-patents--inventions)
13. [Secure File Storage & Uploads](#13-secure-file-storage--uploads)
14. [Professional Resume Generator](#14-professional-resume-generator)
15. [Recruiter Discovery Module](#15-recruiter-discovery-module)
16. [Admin Governance Module](#16-admin-governance-module)

---

## 1. Overview & Standards

### Base URL
All versioned API endpoints are mounted under `/api/v1` (with backward-compatible aliases under `/api` for resource modules).

### Headers
| Header | Description | Required |
|---|---|---|
| `Content-Type` | `application/json` (or `multipart/form-data` for uploads) | For mutation requests |
| `Authorization` | `Bearer <access_token>` | For protected endpoints |
| `x-request-id` | Unique UUID correlation identifier (generated automatically if omitted) | Optional |

### Standard Response Envelope
All JSON responses follow a uniform structure:

```json
// Success Response
{
  "success": true,
  "statusCode": 200,
  "message": "Resource retrieved successfully",
  "data": { ... }
}

// Error Response
{
  "success": false,
  "statusCode": 400,
  "errorCode": "VALIDATION_ERROR",
  "message": "Invalid input payload",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address format"
    }
  ]
}
```

---

## 2. Global Error Handling

| Status Code | Error Code | Description |
|---|---|---|
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Malformed JSON or failed Zod input validation |
| `401` | `UNAUTHORIZED` | Missing, invalid, expired, or revoked access token |
| `403` | `FORBIDDEN` | Insufficient role permission or cross-student resource access violation |
| `404` | `NOT_FOUND` | Requested entity does not exist |
| `409` | `CONFLICT` | Resource collision (e.g. duplicate username, skill, or email) |
| `429` | `TOO_MANY_REQUESTS` | Exceeded rate limit thresholds |
| `500` | `INTERNAL_SERVER_ERROR` | Unexpected application runtime failure |
| `503` | `SERVICE_UNAVAILABLE` | Database or dependency probe failure |

---

## 3. System & Health Probes

### `GET /`
- **Description**: Returns platform overview and interactive Swagger documentation links.
- **Auth**: None.

### `GET /api/v1/health`
- **Description**: Fast liveness probe reporting process uptime, version, and memory usage.
- **Auth**: None.
- **Response**: `200 OK`

### `GET /api/v1/ready`
- **Description**: Readiness probe testing active Supabase PostgreSQL and MongoDB database connectivity.
- **Auth**: None.
- **Response**: `200 OK` (when databases are connected) or `503 Service Unavailable`.

---

## 4. Authentication & Identity

### `POST /api/v1/auth/register`
- **Description**: Register a new student or recruiter account. Admin registration is strictly blocked.
- **Auth**: None (Rate-limited: 10 req / 15 min).
- **Body**:
  ```json
  {
    "email": "student@university.edu",
    "password": "Password123!",
    "firstName": "Alex",
    "lastName": "Rivera",
    "role": "student"
  }
  ```
- **Response**: `201 Created` with user object and profile data.

### `POST /api/v1/auth/login`
- **Description**: Authenticate with email and password to receive tokens.
- **Auth**: None (Rate-limited: 10 req / 15 min).
- **Body**:
  ```json
  {
    "email": "student@university.edu",
    "password": "Password123!"
  }
  ```
- **Response**: `200 OK` with `accessToken`, `refreshToken`, and user identity.

### `POST /api/v1/auth/logout`
- **Description**: Invalidate active session and sign out.
- **Auth**: `Bearer <token>`.
- **Response**: `200 OK`.

### `GET /api/v1/auth/me`
- **Description**: Return authenticated user identity, database-verified role, and portfolio profile.
- **Auth**: `Bearer <token>`.
- **Response**: `200 OK`.

---

## 5. Student Profile Management

### `GET /api/v1/profiles/me`
- **Description**: Retrieve the authenticated student's full profile including private settings.
- **Auth**: `Bearer <token>` (`role: 'student'`).
- **Response**: `200 OK`.

### `PUT /api/v1/profiles/me`
- **Description**: Update student profile information (bio, department, degree, graduation year, links).
- **Auth**: `Bearer <token>`.
- **Body**:
  ```json
  {
    "headline": "Full-Stack Software Engineer & CS Senior",
    "bio": "Passionate about distributed systems and cloud native architectures.",
    "department": "Computer Science",
    "degree": "bachelors",
    "graduationYear": 2026,
    "githubUrl": "https://github.com/alexrivera",
    "linkedinUrl": "https://linkedin.com/in/alexrivera"
  }
  ```

### `PATCH /api/v1/profiles/me/settings`
- **Description**: Update portfolio visibility, username/slug, and privacy toggles.
- **Auth**: `Bearer <token>`.
- **Body**:
  ```json
  {
    "visibility": "public",
    "showEmail": false,
    "showPhone": false,
    "allowRecruiterContact": true
  }
  ```

### `GET /api/v1/profiles/:username`
- **Description**: Public portfolio inspection with strict privacy filtering.
- **Auth**: Optional. Masks contact fields if student settings dictate.
- **Response**: `200 OK`.

---

## 6. Skills Management

- `POST /api/skills`: Create technical skill (`name`, `category`, `level`).
- `GET /api/skills`: List skills belonging to authenticated student.
- `GET /api/skills/:id`: Get single skill (cross-student access blocked: `403`).
- `PUT /api/skills/:id`: Full skill update with duplicate name guard.
- `PATCH /api/skills/:id`: Partial skill update.
- `DELETE /api/skills/:id`: Delete skill record.

---

## 7. Projects Management

- `POST /api/projects`: Create project showcase record (`title`, `description`, `technologies`, `projectType`, `repoUrl`, `demoUrl`, `contribution`).
- `GET /api/projects`: List projects belonging to authenticated student.
- `GET /api/projects/:id`: Get single project.
- `PUT /api/projects/:id`: Full update with technologies synchronization.
- `PATCH /api/projects/:id`: Partial update.
- `DELETE /api/projects/:id`: Delete project record.

---

## 8. Certificates & Credentials

- `POST /api/certificates`: Upload certificate metadata. Private by default (`isPrivate: true`), verification status locked to `pending`.
- `GET /api/certificates`: List student's certificates with filters.
- `GET /api/certificates/:id`: Get certificate details.
- `PUT /api/certificates/:id`: Update certificate attributes (self-verification strictly prevented).
- `DELETE /api/certificates/:id`: Delete certificate record.
- `PATCH /api/certificates/:id/verify`: Admin-only endpoint to set status (`verified`, `rejected`, `pending`) with optional remarks.

---

## 9. Internships & Experience

- `POST /api/internships`: Create internship experience (`company`, `role`, `startDate`, `endDate`, `isCurrent`, `description`, `skillsGained`).
- `GET /api/internships`: List student's internships.
- `GET /api/internships/:id`: Get single internship.
- `PUT /api/internships/:id`: Update internship.
- `DELETE /api/internships/:id`: Delete internship.
- `PATCH /api/internships/:id/verify`: Admin-only verification.

---

## 10. Honors & Achievements

- `POST /api/achievements`: Record honor or award (`title`, `organization`, `issueDate`, `description`, `evidenceUrl`).
- `GET /api/achievements`: List student's achievements.
- `GET /api/achievements/:id`: Get achievement.
- `PUT /api/achievements/:id`: Update achievement.
- `DELETE /api/achievements/:id`: Delete achievement.
- `PATCH /api/achievements/:id/verify`: Admin-only verification.

---

## 11. Research Publications

- `POST /api/publications`: Record academic paper or journal (`title`, `authors`, `venue`, `publicationDate`, `doi`, `abstract`).
- `GET /api/publications`: List student's publications.
- `GET /api/publications/:id`: Get single publication.
- `PUT /api/publications/:id`: Update publication.
- `DELETE /api/publications/:id`: Delete publication.
- `PATCH /api/publications/:id/verify`: Admin-only verification.

---

## 12. Patents & Inventions

- `POST /api/patents`: Document patent or invention (`title`, `inventors`, `patentNumber`, `filingDate`, `grantDate`, `status`, `officialUrl`).
- `GET /api/patents`: List student's patents.
- `GET /api/patents/:id`: Get single patent.
- `PUT /api/patents/:id`: Update patent.
- `DELETE /api/patents/:id`: Delete patent.
- `PATCH /api/patents/:id/verify`: Admin-only verification.

---

## 13. Secure File Storage & Uploads

### `POST /api/v1/storage/upload`
- **Description**: Secure upload to target bucket (`profile-images`, `project-images`, `certificates`).
- **Auth**: `Bearer <token>`.
- **Validation**: Enforces binary magic bytes check, file size limit, and UUID path generation.
- **Multipart Form**: Field `file`, optional field `bucket`.

### `GET /api/v1/storage/signed-url`
- **Description**: Generate short-lived signed URL for private certificate proof.
- **Auth**: `Bearer <token>` (Owner or Admin).
- **Query**: `bucket=certificates&path=...&expiresIn=300`.

### `GET /api/v1/storage/files`
- **Description**: List uploaded file metadata records for authenticated student.

### `DELETE /api/v1/storage/files/:id`
- **Description**: Delete file metadata record and purge storage object.

---

## 14. Professional Resume Generator

### `GET /api/v1/resume/preview`
- **Description**: Get structured preview data aggregated from saved student records.
- **Auth**: `Bearer <token>`.

### `POST /api/v1/resume/preview`
- **Description**: Customized resume preview with section toggles and item filters.

### `GET /api/v1/resume/view`
- **Description**: Standalone print-friendly HTML resume preview (`@media print` ready).

### `GET /api/v1/resume/download`
- **Description**: Generate and stream binary vector PDF resume using PDFKit.
- **Query Parameters**:
  - `template`: `modern`, `classic`, `minimal` (default: `modern`).
  - `accentColor`: Hex color code (default: `#2563eb`).
  - `inline`: `true` to preview in browser PDF viewer, `false` for file download attachment.

---

## 15. Recruiter Discovery Module

### `GET /api/v1/recruiter/dashboard`
- **Description**: Recruiter talent search overview and candidate availability metrics.
- **Auth**: `Bearer <token>` (`role: 'recruiter' | 'admin'`).

### `GET /api/v1/recruiter/students`
- **Description**: Search public student candidate profiles.
- **Auth**: `Bearer <token>` (`role: 'recruiter' | 'admin'`).
- **Query Parameters**:
  - `skills`: Comma-separated technical skills (e.g. `React, Python`).
  - `department`: Filter by department (e.g. `Computer Science`).
  - `degree`: Filter by degree program (`bachelors`, `masters`, `doctorate`).
  - `projects`: Keyword search across project titles and descriptions.
  - `graduationYear`: Year of graduation (e.g. `2026`).
  - `page`: Page number (default: 1).
  - `limit`: Results per page (default: 10, max: 50).
- **Guarantees**: Masks private contact details; excludes private portfolios and private projects.

### `GET /api/v1/recruiter/students/:identifier`
- **Description**: View full public portfolio of a selected student candidate.

---

## 16. Admin Governance Module

### `GET /api/v1/admin/dashboard`
- **Description**: Platform governance statistics: user counts by role, active vs suspended accounts, and pending verification queues.
- **Auth**: `Bearer <token>` (`role: 'admin'`).

### `GET /api/v1/admin/users`
- **Description**: Paginated list of all registered platform user accounts with search and role filters.

### `GET /api/v1/admin/users/:id`
- **Description**: Comprehensive inspection of target user account, profile, and historical activity.

### `PATCH /api/v1/admin/users/:id/status`
- **Description**: Suspend or reactivate user account.
- **Auth**: `Bearer <token>` (`role: 'admin'`).
- **Body**:
  ```json
  {
    "action": "suspend", // or "reactivate"
    "reason": "Terms of service violation review"
  }
  ```
- **Audit Logging**: Writes immutable record to `audit_logs`. Self-suspension is blocked.

### `GET /api/v1/admin/verifications/pending`
- **Description**: Central review queue of student credentials and achievements awaiting verification.

### `PATCH /api/v1/admin/verifications/:recordType/:recordId`
- **Description**: Authoritatively verify or reject student records (`status: 'verified' | 'rejected' | 'pending'`).

### `GET /api/v1/admin/audit-logs`
- **Description**: Query immutable system audit logs with pagination and filters.
