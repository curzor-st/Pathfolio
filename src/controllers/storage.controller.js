import { StorageService } from '../services/storage.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';
import { BadRequestError } from '../utils/apiError.js';
import { StorageBuckets } from '../constants/storage.js';

export class StorageController {
  /**
   * POST /api/v1/storage/upload
   * Upload a file to a specified bucket with binary validation & user isolation
   */
  static async uploadFile(req, res, next) {
    try {
      if (!req.file) {
        throw new BadRequestError('No file uploaded. Please attach a file using the "file" field.');
      }

      const bucket = req.body.bucket || req.query.bucket || StorageBuckets.PROJECT_IMAGES;
      const entityType = req.body.entityType || req.query.entityType || 'general';
      const entityId = req.body.entityId || req.query.entityId || null;
      const folder = req.body.folder || null;
      const isPrivate = req.body.isPrivate !== undefined ? req.body.isPrivate === 'true' || req.body.isPrivate === true : null;

      const result = await StorageService.uploadFile({
        user: req.user,
        file: req.file,
        bucket,
        entityType,
        entityId,
        isPrivate,
        folder,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'File securely uploaded and verified',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/storage/signed-url
   * Generate short-lived signed URL for a private file
   */
  static async getSignedUrl(req, res, next) {
    try {
      const bucket = req.query.bucket || req.body?.bucket || StorageBuckets.CERTIFICATES;
      const storagePath = req.query.path || req.query.storagePath || req.body?.path || req.body?.storagePath;
      const expiresIn = req.query.expiresIn || req.body?.expiresIn;

      if (!storagePath) {
        throw new BadRequestError('Storage path parameter ("path") is required.');
      }

      const result = await StorageService.createSignedUrl({
        user: req.user,
        bucket,
        storagePath,
        expiresIn,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Short-lived signed URL generated successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/storage/files
   * List files uploaded by the authenticated student
   */
  static async getMyFiles(req, res, next) {
    try {
      const files = await StorageService.getUserFiles(req.user, req.query);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'User files retrieved successfully',
        data: files,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/storage/files/:id
   * Get specific file record with active URL (signed if private)
   */
  static async getFileById(req, res, next) {
    try {
      const file = await StorageService.getFileById(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'File retrieved successfully',
        data: file,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * DELETE /api/v1/storage/files/:id
   * Safely delete a file record and its storage object
   */
  static async deleteFile(req, res, next) {
    try {
      const result = await StorageService.deleteFile({
        user: req.user,
        fileId: req.params.id,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'File deleted successfully from storage and database',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }
}

export default StorageController;
