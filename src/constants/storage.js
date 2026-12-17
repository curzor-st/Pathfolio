/**
 * Supabase Storage Buckets and Policies Configuration
 * Digital Student Portfolio Platform - Phase 6
 */

export const StorageBuckets = Object.freeze({
  PROFILE_IMAGES: 'profile-images',
  PROJECT_IMAGES: 'project-images',
  CERTIFICATES: 'certificates',
});

export const StorageTables = Object.freeze({
  FILE_RECORDS: 'file_records',
});

export const EntityTypes = Object.freeze({
  PROFILE_AVATAR: 'profile_avatar',
  PROJECT_THUMBNAIL: 'project_thumbnail',
  PROJECT_IMAGE: 'project_image',
  CERTIFICATE_DOCUMENT: 'certificate_document',
  GENERAL: 'general',
});

export const BucketConfigs = Object.freeze({
  [StorageBuckets.PROFILE_IMAGES]: {
    bucket: StorageBuckets.PROFILE_IMAGES,
    isPublic: true,
    maxSizeBytes: 2 * 1024 * 1024, // 2MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    description: 'Public profile avatar pictures for students and recruiters',
    defaultFolder: 'avatars',
  },
  [StorageBuckets.PROJECT_IMAGES]: {
    bucket: StorageBuckets.PROJECT_IMAGES,
    isPublic: true,
    maxSizeBytes: 5 * 1024 * 1024, // 5MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
    description: 'Public project screenshots, showcase banners, and thumbnails',
    defaultFolder: 'projects',
  },
  [StorageBuckets.CERTIFICATES]: {
    bucket: StorageBuckets.CERTIFICATES,
    isPublic: false, // Private by default
    maxSizeBytes: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    allowedExtensions: ['.pdf', '.jpg', '.jpeg', '.png'],
    description: 'Private student credential documents, diplomas, and proof evidence',
    defaultFolder: 'documents',
  },
});

export const SignedUrlLimits = Object.freeze({
  DEFAULT_EXPIRES_IN_SECONDS: 300, // 5 minutes
  MIN_EXPIRES_IN_SECONDS: 60,      // 1 minute
  MAX_EXPIRES_IN_SECONDS: 3600,    // 1 hour
});
