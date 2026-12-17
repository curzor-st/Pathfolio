# Supabase Storage Configuration & Architecture Guide
Digital Student Portfolio Platform - Phase 6: Secure File Storage

---

## 1. Storage Architecture Overview

The platform uses **Supabase Storage** backed by PostgreSQL Row Level Security (RLS) to manage media assets, portfolio project showcases, and private student credential documents.

```
+-----------------------------------------------------------------------------------------+
|                               Digital Student Portfolio                                 |
|                                                                                         |
|  +--------------------------+  +--------------------------+  +------------------------+ |
|  |      profile-images      |  |      project-images      |  |      certificates      | |
|  |     (Public Bucket)      |  |     (Public Bucket)      |  |    (Private Bucket)    | |
|  +--------------------------+  +--------------------------+  +------------------------+ |
|  | • 2MB Max File Size      |  | • 5MB Max File Size      |  | • 10MB Max File Size   | |
|  | • JPG, PNG, WEBP         |  | • JPG, PNG, WEBP, GIF    |  | • PDF, JPG, PNG        | |
|  | • Avatars                |  | • Project Thumbnails     |  | • Diplomas & Proofs    | |
|  | • Public Read Access     |  | • Public Read Access     |  | • Signed URLs Only     | |
|  | • Isolated User Folder   |  | • Isolated User Folder   |  | • Isolated User Folder | |
|  +--------------------------+  +--------------------------+  +------------------------+ |
|               ^                             ^                            ^              |
|               |                             |                            |              |
|      +--------+-----------------------------+----------------------------+--------+     |
|      |               Server-Side Gateway & Binary Validation Engine               |     |
|      |   • Magic bytes inspection (never trust extensions/client MIME types)      |     |
|      |   • Authenticated User ID path isolation: `${userId}/${folder}/${uuid}`     |     |
|      |   • Transactional rollback / consistency compensation on database error    |     |
|      |   • No privileged service-role credentials exposed to browser frontend     |     |
|      +----------------------------------------------------------------------------+     |
|                                             |                                           |
|                                             v                                           |
|               +-----------------------------------------------------------+             |
|               |          PostgreSQL Table: public.file_records            |             |
|               |  (Metadata, references, MIME types, sizes, RLS protected) |             |
|               +-----------------------------------------------------------+             |
+-----------------------------------------------------------------------------------------+
```

---

## 2. Storage Buckets Specification

| Bucket Name | Visibility | Max Size | Allowed MIME Types | Allowed Extensions | Use Case |
|---|---|---|---|---|---|
| `profile-images` | **Public** | 2 MB | `image/jpeg`, `image/png`, `image/webp` | `.jpg`, `.jpeg`, `.png`, `.webp` | Student avatar profile pictures |
| `project-images` | **Public** | 5 MB | `image/jpeg`, `image/png`, `image/webp`, `image/gif` | `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif` | Project screenshots, showcases, thumbnails |
| `certificates` | **Private** | 10 MB | `application/pdf`, `image/jpeg`, `image/png` | `.pdf`, `.jpg`, `.jpeg`, `.png` | Official diplomas, awards, verified credentials |

---

## 3. Manual Supabase Dashboard Configuration

If configuring via the Supabase Studio web dashboard (e.g. self-hosted or Supabase Cloud):

### Step 3.1: Create `profile-images` Bucket
1. Navigate to **Storage** in the left sidebar.
2. Click **New Bucket**.
3. Set **Bucket Name**: `profile-images`.
4. Toggle **Public Bucket**: `ON` (Checked).
5. Open **Additional Configuration**:
   - **File size limit**: `2097152` bytes (2 MB).
   - **Allowed MIME types**: `image/jpeg, image/png, image/webp`.
6. Click **Save Bucket**.

### Step 3.2: Create `project-images` Bucket
1. Click **New Bucket**.
2. Set **Bucket Name**: `project-images`.
3. Toggle **Public Bucket**: `ON` (Checked).
4. Open **Additional Configuration**:
   - **File size limit**: `5242880` bytes (5 MB).
   - **Allowed MIME types**: `image/jpeg, image/png, image/webp, image/gif`.
5. Click **Save Bucket**.

### Step 3.3: Create `certificates` Bucket
1. Click **New Bucket**.
2. Set **Bucket Name**: `certificates`.
3. Toggle **Public Bucket**: `OFF` (Unchecked - **Must remain Private**).
4. Open **Additional Configuration**:
   - **File size limit**: `10485760` bytes (10 MB).
   - **Allowed MIME types**: `application/pdf, image/jpeg, image/png`.
5. Click **Save Bucket**.

---

## 4. SQL Automation & RLS Policies

Run the Phase 6 migration script:
```bash
npm run db:migrate
```
This executes `supabase/migrations/20261016140008_09_storage_buckets_and_policies.sql`, which configures:

### 4.1 Storage RLS Policies (`storage.objects`)

```sql
-- 1. Public Read Access for Public Buckets
CREATE POLICY "Public bucket read access" ON storage.objects
  FOR SELECT
  USING (bucket_id IN ('profile-images', 'project-images'));

-- 2. Private Read Access for Certificates (Only owner or platform admin)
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

-- 3. Isolated Upload: Authenticated users can ONLY upload to their own user ID folder
CREATE POLICY "Authenticated user isolated upload" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- 4. Isolated Delete: Users can delete their own files; Admins can delete any file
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
```

### 4.2 Metadata Relational Table (`public.file_records`)

Rather than storing binary blobs or base64 strings in PostgreSQL tables, files are tracked in `file_records`:
- `id` (UUID Primary Key)
- `user_id` (UUID references `auth.users`)
- `profile_id` (UUID references `profiles`)
- `bucket` (`profile-images` | `project-images` | `certificates`)
- `storage_path` (Unique, namespaced: `<userId>/<folder>/<timestamp>-<uuid>.<ext>`)
- `file_name` & `original_name`
- `mime_type` (Inspected and verified from binary magic bytes)
- `size_bytes` (Strictly validated)
- `is_private` (Boolean)
- `public_url` (Populated only for public buckets)
- `entity_type` & `entity_id` (Links to specific profile, project, or certificate)

---

## 5. Security & Consistency Model

### 5.1 Binary Magic Bytes Sniffing (Do Not Trust Filenames)
Attackers may attempt to upload malicious scripts or executables by renaming them (`malicious.exe` -> `award.png`).
The platform inspects the raw file buffer using signature checks:
- **PDF**: `%PDF-` (`0x25 0x50 0x44 0x46`)
- **PNG**: `\x89PNG\r\n\x1a\n` (`0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A`)
- **JPEG**: `0xFF 0xD8 0xFF`
- **WEBP**: `RIFF` header + `WEBP` container signature
- **GIF**: `GIF87a` / `GIF89a`
- **Prohibited**: Windows PE (`MZ`), Linux ELF (`\x7fELF`), Shell scripts (`#!/`) are rejected immediately with `400 Bad Request`.

### 5.2 Storage Path Namespacing
Paths are generated dynamically on the server:
```
<authenticated_user_id>/<category>/<timestamp>-<crypto_random_uuid>.<verified_ext>
```
- No user-controlled strings are used as path segments (prevents path traversal `../`).
- Files are grouped in folders by user ID, preventing user A from overwriting user B's assets.

### 5.3 Short-Lived Signed URLs
- Private certificate files in `certificates` bucket have `public: false` and cannot be accessed via direct URLs.
- Authorized users (the certificate owner or an admin) obtain temporary signed URLs via:
  ```http
  GET /api/v1/storage/signed-url?bucket=certificates&path=<storage_path>&expiresIn=300
  ```
  or
  ```http
  GET /api/v1/certificates/:id/document-url
  ```
- Signed URLs expire after 300 seconds (5 minutes) by default (bounded between 60s and 3600s).

### 5.4 Transactional Consistency & Rollback
When uploading or replacing files:
1. **Upload to Supabase Storage** first.
2. **Write metadata to PostgreSQL (`file_records`)**.
3. **If PostgreSQL write fails**: The uploaded storage object is immediately removed (`compensation cleanup`), avoiding orphaned files.
4. **When replacing files**: The new file is uploaded and verified before the old file is purged from storage, preventing data loss.

### 5.5 Credential Protection
The frontend never receives the `SUPABASE_SERVICE_ROLE_KEY`. All storage requests are mediated through the backend API gateway (`/api/v1/storage/*`), which validates JWT authentication, enforces ownership, sniffs file headers, and manages signed URLs.

---

## 6. API Reference

### 6.1 Generic Storage Upload
`POST /api/v1/storage/upload`
- **Headers**: `Authorization: Bearer <token>`, `Content-Type: multipart/form-data`
- **Body**:
  - `file`: binary file
  - `bucket`: `profile-images` | `project-images` | `certificates`
  - `entityType`: (optional) `profile_avatar` | `project_thumbnail` | `certificate_document`
  - `entityId`: (optional) UUID
  - `isPrivate`: (optional) boolean string
- **Response** (`201 Created`):
  ```json
  {
    "success": true,
    "message": "File securely uploaded and verified",
    "data": {
      "id": "file-uuid",
      "storagePath": "user-uuid/general/1729220000-file-uuid.png",
      "bucket": "project-images",
      "mimeType": "image/png",
      "sizeBytes": 204800,
      "isPrivate": false,
      "publicUrl": "https://<project>.supabase.co/storage/v1/object/public/project-images/..."
    }
  }
  ```

### 6.2 Generate Temporary Signed URL
`GET /api/v1/storage/signed-url?bucket=certificates&path=<path>&expiresIn=300`
- **Headers**: `Authorization: Bearer <token>`
- **Response** (`200 OK`):
  ```json
  {
    "success": true,
    "message": "Short-lived signed URL generated successfully",
    "data": {
      "signedUrl": "https://<project>.supabase.co/storage/v1/object/sign/certificates/...token=...",
      "expiresIn": 300,
      "expiresAt": "2026-10-18T10:15:00.000Z"
    }
  }
  ```

### 6.3 Student Avatar Upload
`POST /api/v1/profiles/me/avatar`
- **Headers**: `Authorization: Bearer <token>`, `Content-Type: multipart/form-data`
- **Body**: `file`: image file (max 2MB)
- Updates `profiles.avatar_url` and purges any previous avatar.

### 6.4 Certificate Document Proof Upload
`POST /api/v1/certificates/:id/document`
- **Headers**: `Authorization: Bearer <token>`, `Content-Type: multipart/form-data`
- **Body**: `file`: PDF or image proof (max 10MB)
- Stores in private `certificates` bucket and updates `certificates.document_reference`.

### 6.5 Certificate Document Signed URL
`GET /api/v1/certificates/:id/document-url`
- **Headers**: `Authorization: Bearer <token>`
- Validates student ownership or admin status and returns temporary signed URL.

### 6.6 Project Thumbnail Upload
`POST /api/v1/projects/:id/thumbnail`
- **Headers**: `Authorization: Bearer <token>`, `Content-Type: multipart/form-data`
- **Body**: `file`: image file (max 5MB)
- Stores in public `project-images` bucket and updates `projects.thumbnail_url`.
