import crypto from 'node:crypto';
import path from 'node:path';
import { BadRequestError } from './apiError.js';
import { BucketConfigs } from '../constants/storage.js';

/**
 * Generates a safe, non-guessable storage path namespaced by the authenticated user's ID.
 * Completely isolates user directories and prevents path traversal or file overwrites.
 *
 * @param {object} params
 * @param {string} params.userId - Authenticated user UUID
 * @param {string} params.bucket - Storage bucket name
 * @param {string} [params.folder='general'] - Sub-folder (e.g. avatars, projects, documents)
 * @param {string} params.extension - Validated safe extension including dot (e.g. .png, .pdf)
 * @returns {string} Safe relative storage path (e.g. "00000000-0000-.../avatars/1729220000-uuid.png")
 */
export function generateSafeStoragePath({ userId, bucket, folder, extension }) {
  if (!userId || typeof userId !== 'string' || userId.trim() === '') {
    throw new BadRequestError('User ID is required to generate a safe storage path.');
  }

  // Sanitize user ID - ensure no directory traversal characters
  const cleanUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanUserId) {
    throw new BadRequestError('Invalid user ID format for storage path.');
  }

  const bucketConfig = BucketConfigs[bucket];
  const targetFolder = (folder || bucketConfig?.defaultFolder || 'general').replace(/[^a-zA-Z0-9_-]/g, '');

  // Sanitize extension
  const cleanExt = (extension || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
  if (!cleanExt.startsWith('.')) {
    throw new BadRequestError('Invalid file extension for storage path.');
  }

  const timestamp = Date.now();
  const uniqueId = crypto.randomUUID();
  const safeFileName = `${timestamp}-${uniqueId}${cleanExt}`;

  // Always prepend authenticated userId as top-level namespace
  return `${cleanUserId}/${targetFolder}/${safeFileName}`;
}

/**
 * Extracts and verifies the user ID namespace from a given storage path.
 *
 * @param {string} storagePath - Storage path (e.g. "userId/folder/filename.ext")
 * @returns {{ userId: string, folder: string, fileName: string }}
 */
export function parseStoragePath(storagePath) {
  if (!storagePath || typeof storagePath !== 'string') {
    throw new BadRequestError('Invalid storage path.');
  }

  // Reject obvious directory traversal attempts
  if (storagePath.includes('..') || storagePath.startsWith('/') || storagePath.includes('\\')) {
    throw new BadRequestError('Invalid storage path format: Directory traversal is prohibited.');
  }

  const segments = storagePath.split('/').filter(Boolean);
  if (segments.length < 2) {
    throw new BadRequestError('Storage path does not contain valid user-namespaced hierarchy.');
  }

  const userId = segments[0];
  const fileName = segments[segments.length - 1];
  const folder = segments.length > 2 ? segments[1] : '';

  return { userId, folder, fileName };
}
