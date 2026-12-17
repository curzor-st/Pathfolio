import { supabase, supabaseAdmin } from '../config/supabase.js';
import { FileRepository } from '../repositories/file.repository.js';
import { ProfileRepository } from '../repositories/profile.repository.js';
import {
  StorageBuckets,
  BucketConfigs,
  SignedUrlLimits,
  EntityTypes,
} from '../constants/storage.js';
import { validateBufferAgainstBucket } from '../utils/fileTypeSniffer.js';
import { generateSafeStoragePath, parseStoragePath } from '../utils/storagePath.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  InternalServerError,
} from '../utils/apiError.js';
import { logger } from '../config/logger.js';

export class StorageService {
  /**
   * Returns privileged storage client (supabaseAdmin preferred for secure backend mediation)
   */
  static getStorageClient() {
    return supabaseAdmin || supabase;
  }

  /**
   * Resolves the profile ID for a user
   */
  static async resolveProfileId(user) {
    if (user.profileId) return user.profileId;
    try {
      const profile = await ProfileRepository.findByUserId(user.id, true);
      if (profile && profile.id) return profile.id;
    } catch (err) {
      logger.debug({ err: err.message, userId: user.id }, 'Profile lookup fallback in StorageService');
    }
    return null;
  }

  /**
   * Uploads a file buffer to Supabase Storage with binary inspection, user isolation,
   * safe paths, PostgreSQL metadata persistence, and transactional rollback on failure.
   *
   * @param {object} params
   * @param {object} params.user - Authenticated user { id, email, role }
   * @param {object} params.file - Multer file object with { buffer, originalname, mimetype, size }
   * @param {string} params.bucket - Target bucket (profile-images | project-images | certificates)
   * @param {string} [params.entityType] - Type of entity (e.g. profile_avatar, certificate_document)
   * @param {string} [params.entityId] - Optional associated entity UUID
   * @param {boolean} [params.isPrivate] - Override default privacy flag
   * @param {string} [params.folder] - Custom subfolder
   * @param {object} [params.metadata] - Extra metadata json
   */
  static async uploadFile({
    user,
    file,
    bucket,
    entityType = EntityTypes.GENERAL,
    entityId = null,
    isPrivate = null,
    folder = null,
    metadata = {},
  }) {
    if (!user || !user.id) {
      throw new ForbiddenError('Authentication required to upload files.');
    }

    if (!file || !file.buffer) {
      throw new BadRequestError('No file provided for upload.');
    }

    const bucketConfig = BucketConfigs[bucket];
    if (!bucketConfig) {
      throw new BadRequestError(
        `Invalid storage bucket "${bucket}". Allowed: ${Object.keys(BucketConfigs).join(', ')}`
      );
    }

    // 1. Inspect binary magic bytes & enforce file size/type constraints
    const validation = validateBufferAgainstBucket({
      buffer: file.buffer,
      bucket,
      originalFilename: file.originalname,
      declaredMimeType: file.mimetype,
    });

    // 2. Determine privacy mode (private by default for certificates, or explicit override)
    const effectiveIsPrivate = isPrivate !== null ? !!isPrivate : !bucketConfig.isPublic;

    // 3. Generate safe storage path namespaced by authenticated user ID
    const storagePath = generateSafeStoragePath({
      userId: user.id,
      bucket,
      folder: folder || bucketConfig.defaultFolder,
      extension: validation.extension,
    });

    const client = this.getStorageClient();
    const fileName = storagePath.split('/').pop();

    // 4. Upload object to Supabase Storage
    logger.info(
      { userId: user.id, bucket, storagePath, size: validation.size, mimeType: validation.mimeType },
      'Uploading file to Supabase Storage'
    );

    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(storagePath, file.buffer, {
        contentType: validation.mimeType,
        upsert: false, // Never overwrite existing files silently
      });

    if (uploadError) {
      logger.error({ err: uploadError.message, bucket, storagePath }, 'Supabase Storage upload failed');
      throw new InternalServerError(`Failed to upload file to storage: ${uploadError.message}`);
    }

    // 5. Determine Public URL if bucket is public
    let publicUrl = null;
    if (bucketConfig.isPublic && !effectiveIsPrivate) {
      const { data: pubData } = client.storage.from(bucket).getPublicUrl(storagePath);
      publicUrl = pubData?.publicUrl || null;
    }

    // 6. Persist file reference and metadata in PostgreSQL (Transactional Compensation Pattern)
    const profileId = await this.resolveProfileId(user);

    let fileRecord;
    try {
      fileRecord = await FileRepository.create({
        userId: user.id,
        profileId,
        bucket,
        storagePath,
        fileName,
        originalName: file.originalname || fileName,
        mimeType: validation.mimeType,
        sizeBytes: validation.size,
        isPrivate: effectiveIsPrivate,
        publicUrl,
        entityType,
        entityId,
        metadata: {
          ...metadata,
          verifiedMimeType: validation.mimeType,
          verifiedExtension: validation.extension,
          uploadedAt: new Date().toISOString(),
        },
      });
    } catch (dbError) {
      // Consistency Compensation: Database write failed, clean up uploaded storage object immediately
      logger.error(
        { err: dbError.message, storagePath, bucket },
        'PostgreSQL file_records creation failed; compensating by purging uploaded storage object'
      );

      try {
        await client.storage.from(bucket).remove([storagePath]);
      } catch (cleanupErr) {
        logger.error({ err: cleanupErr.message, storagePath }, 'Failed to purge orphaned storage object');
      }

      throw new InternalServerError('Failed to record file metadata in database. Upload has been safely rolled back.');
    }

    // 7. If file is private, generate an initial short-lived signed URL for convenience
    let signedUrl = null;
    let signedUrlExpiresAt = null;
    if (effectiveIsPrivate) {
      try {
        const expiresIn = SignedUrlLimits.DEFAULT_EXPIRES_IN_SECONDS;
        const { data: signData, error: signErr } = await client.storage
          .from(bucket)
          .createSignedUrl(storagePath, expiresIn);
        if (!signErr && signData?.signedUrl) {
          signedUrl = signData.signedUrl;
          signedUrlExpiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
        }
      } catch (signErr) {
        logger.warn({ err: signErr.message, storagePath }, 'Could not generate initial signed URL');
      }
    }

    return {
      id: fileRecord.id,
      storagePath: fileRecord.storagePath,
      bucket: fileRecord.bucket,
      fileName: fileRecord.fileName,
      originalName: fileRecord.originalName,
      mimeType: fileRecord.mimeType,
      sizeBytes: fileRecord.sizeBytes,
      isPrivate: fileRecord.isPrivate,
      publicUrl: fileRecord.publicUrl,
      signedUrl,
      signedUrlExpiresAt,
      entityType: fileRecord.entityType,
      entityId: fileRecord.entityId,
      createdAt: fileRecord.createdAt,
    };
  }

  /**
   * Generates a short-lived signed URL for temporary authorized access to a private document.
   * Enforces strict ownership checks: only the document owner or an admin can obtain a signed URL.
   *
   * @param {object} params
   * @param {object} params.user - Authenticated user
   * @param {string} params.bucket - Storage bucket
   * @param {string} params.storagePath - Path in bucket
   * @param {number} [params.expiresIn=300] - Expiration duration in seconds (60-3600)
   */
  static async createSignedUrl({
    user,
    bucket,
    storagePath,
    expiresIn = SignedUrlLimits.DEFAULT_EXPIRES_IN_SECONDS,
  }) {
    if (!user || !user.id) {
      throw new ForbiddenError('Authentication required to access file.');
    }

    if (!bucket || !storagePath) {
      throw new BadRequestError('Bucket and storagePath are required to generate a signed URL.');
    }

    // Sanitize and validate path
    const parsedPath = parseStoragePath(storagePath);

    // Enforce Ownership:
    // 1. Try finding in database file_records; fallback to path namespace if DB is unavailable
    let record = null;
    try {
      record = await FileRepository.findByStoragePath(bucket, storagePath, true);
    } catch (dbErr) {
      logger.debug({ err: dbErr.message }, 'FileRepository lookup error in createSignedUrl; using path namespace');
    }

    const isOwner = record ? record.userId === user.id : parsedPath.userId === user.id;
    const isAdmin = user.role === 'admin';

    if (!isOwner && !isAdmin) {
      throw new ForbiddenError('Access forbidden: You do not have permission to view or access this file.');
    }

    // Bound expiration time between 60s and 3600s
    let validExpiresIn = Number(expiresIn) || SignedUrlLimits.DEFAULT_EXPIRES_IN_SECONDS;
    if (validExpiresIn < SignedUrlLimits.MIN_EXPIRES_IN_SECONDS) {
      validExpiresIn = SignedUrlLimits.MIN_EXPIRES_IN_SECONDS;
    } else if (validExpiresIn > SignedUrlLimits.MAX_EXPIRES_IN_SECONDS) {
      validExpiresIn = SignedUrlLimits.MAX_EXPIRES_IN_SECONDS;
    }

    const client = this.getStorageClient();
    const { data, error } = await client.storage
      .from(bucket)
      .createSignedUrl(storagePath, validExpiresIn);

    if (error || !data?.signedUrl) {
      logger.error({ err: error?.message, bucket, storagePath }, 'Error generating signed URL from Supabase Storage');
      throw new InternalServerError('Failed to generate temporary signed access URL.');
    }

    return {
      signedUrl: data.signedUrl,
      expiresIn: validExpiresIn,
      expiresAt: new Date(Date.now() + validExpiresIn * 1000).toISOString(),
    };
  }

  /**
   * Safely deletes a file from PostgreSQL and Supabase Storage with ownership verification.
   *
   * @param {object} params
   * @param {object} params.user - Authenticated user
   * @param {string} [params.fileId] - UUID in file_records
   * @param {string} [params.bucket] - Bucket name
   * @param {string} [params.storagePath] - Path in bucket
   */
  static async deleteFile({ user, fileId = null, bucket = null, storagePath = null }) {
    if (!user || !user.id) {
      throw new ForbiddenError('Authentication required to delete files.');
    }

    let record = null;
    if (fileId) {
      record = await FileRepository.findById(fileId, true);
    } else if (bucket && storagePath) {
      record = await FileRepository.findByStoragePath(bucket, storagePath, true);
    }

    // Resolve target path and bucket
    const targetBucket = record ? record.bucket : bucket;
    const targetPath = record ? record.storagePath : storagePath;

    if (!targetPath || !targetBucket) {
      throw new NotFoundError('File reference not found.');
    }

    // Enforce ownership
    const parsedPath = parseStoragePath(targetPath);
    const isOwner = record ? record.userId === user.id : parsedPath.userId === user.id;
    const isAdmin = user.role === 'admin';

    if (!isOwner && !isAdmin) {
      throw new ForbiddenError('Access forbidden: You cannot delete another user\'s file.');
    }

    // 1. Delete database record
    if (record) {
      await FileRepository.delete(record.id, true);
    }

    // 2. Delete storage object
    const client = this.getStorageClient();
    const { error } = await client.storage.from(targetBucket).remove([targetPath]);

    if (error) {
      logger.warn(
        { err: error.message, targetBucket, targetPath },
        'Warning: Database record was removed, but Supabase Storage removal returned error'
      );
    }

    return {
      success: true,
      deletedStoragePath: targetPath,
      bucket: targetBucket,
    };
  }

  /**
   * Replaces an existing file safely. Uploads new file first; if successful, deletes old file.
   * Guarantees old file is preserved if new upload fails.
   */
  static async replaceFile({
    user,
    oldBucket,
    oldStoragePath,
    newFile,
    bucket,
    entityType,
    entityId,
    isPrivate,
  }) {
    // 1. Upload new file first
    const uploaded = await this.uploadFile({
      user,
      file: newFile,
      bucket,
      entityType,
      entityId,
      isPrivate,
    });

    // 2. Purge old file from storage & database if old path was present
    if (oldStoragePath && oldBucket) {
      try {
        await this.deleteFile({
          user,
          bucket: oldBucket,
          storagePath: oldStoragePath,
        });
      } catch (err) {
        logger.warn(
          { err: err.message, oldBucket, oldStoragePath },
          'Failed to cleanup old file during replacement; non-fatal'
        );
      }
    }

    return uploaded;
  }

  /**
   * Lists files uploaded by a student
   */
  static async getUserFiles(user, filters = {}) {
    if (!user || !user.id) {
      throw new ForbiddenError('Authentication required.');
    }
    return await FileRepository.findByUserId(user.id, filters, true);
  }

  /**
   * Gets a specific file record by ID with access control
   */
  static async getFileById(user, fileId) {
    if (!user || !user.id) {
      throw new ForbiddenError('Authentication required.');
    }

    const record = await FileRepository.findById(fileId, true);
    if (!record) {
      throw new NotFoundError('File not found.');
    }

    const isOwner = record.userId === user.id;
    const isAdmin = user.role === 'admin';

    if (record.isPrivate && !isOwner && !isAdmin) {
      throw new ForbiddenError('Access forbidden: You do not have permission to view this file.');
    }

    let activeUrl = record.publicUrl;
    if (record.isPrivate) {
      const signed = await this.createSignedUrl({
        user,
        bucket: record.bucket,
        storagePath: record.storagePath,
      });
      activeUrl = signed.signedUrl;
    }

    return {
      ...record,
      activeUrl,
    };
  }
}

export default StorageService;
