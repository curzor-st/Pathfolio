import { CertificateService } from '../services/certificate.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class CertificateController {
  static async create(req, res, next) {
    try {
      const record = await CertificateService.create(req.user, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Certificate uploaded and pending verification',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getAll(req, res, next) {
    try {
      const records = await CertificateService.getAll(req.user, req.query);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Certificates retrieved successfully',
        data: records,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getById(req, res, next) {
    try {
      const record = await CertificateService.getById(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Certificate retrieved successfully',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async update(req, res, next) {
    try {
      const updated = await CertificateService.update(req.user, req.params.id, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Certificate updated successfully',
        data: updated,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async delete(req, res, next) {
    try {
      const result = await CertificateService.delete(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Certificate deleted successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async verify(req, res, next) {
    try {
      const result = await CertificateService.verify(
        req.user,
        req.params.id,
        req.body.status,
        req.body.remarks
      );
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: `Certificate verification status updated to "${req.body.status}"`,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/v1/certificates/:id/document
   * Securely upload certificate document proof to private Supabase Storage
   */
  static async uploadDocument(req, res, next) {
    try {
      if (!req.file) {
        throw new BadRequestError('No certificate file provided. Please attach a file using the "file" field.');
      }

      const { StorageService } = await import('../services/storage.service.js');
      const { StorageBuckets, EntityTypes } = await import('../constants/storage.js');

      const cert = await CertificateService.getById(req.user, req.params.id);

      const uploaded = await StorageService.uploadFile({
        user: req.user,
        file: req.file,
        bucket: StorageBuckets.CERTIFICATES,
        entityType: EntityTypes.CERTIFICATE_DOCUMENT,
        entityId: cert.id,
        isPrivate: true,
      });

      const updatedCert = await CertificateService.update(req.user, req.params.id, {
        documentReference: uploaded.storagePath,
        isPrivate: true,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Certificate document uploaded securely',
        data: {
          certificate: updatedCert,
          document: uploaded,
        },
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/certificates/:id/document-url
   * Generate temporary signed URL for viewing a private certificate proof document
   */
  static async getDocumentSignedUrl(req, res, next) {
    try {
      const { StorageService } = await import('../services/storage.service.js');
      const { StorageBuckets } = await import('../constants/storage.js');
      const { NotFoundError } = await import('../utils/apiError.js');

      const cert = await CertificateService.getById(req.user, req.params.id);

      const storagePath = cert.documentReference || cert.document_reference;
      if (!storagePath) {
        throw new NotFoundError('No document proof has been uploaded for this certificate.');
      }

      const expiresIn = req.query.expiresIn || 300;
      const signed = await StorageService.createSignedUrl({
        user: req.user,
        bucket: StorageBuckets.CERTIFICATES,
        storagePath,
        expiresIn,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Signed URL generated for certificate document',
        data: signed,
      });
    } catch (error) {
      return next(error);
    }
  }
}
export default CertificateController;

