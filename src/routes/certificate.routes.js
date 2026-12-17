import { Router } from 'express';
import { z } from 'zod';
import { CertificateController } from '../controllers/certificate.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  createCertificateSchema,
  updateCertificateSchema,
  verifyRecordSchema,
} from '../validators/achievement.validators.js';
import { secureCertificateUpload } from '../middleware/secureUpload.js';

const idParamSchema = z.object({
  id: z.string().trim().min(1, 'ID is required').max(64),
});

const router = Router();

router.post(
  '/',
  authenticate,
  validate({ body: createCertificateSchema }),
  CertificateController.create
);

router.get('/', authenticate, CertificateController.getAll);

router.get(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  CertificateController.getById
);

router.put(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateCertificateSchema }),
  CertificateController.update
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateCertificateSchema }),
  CertificateController.update
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  CertificateController.delete
);

// Admin-only verification endpoint
router.patch(
  '/:id/verify',
  authenticate,
  validate({ params: idParamSchema, body: verifyRecordSchema }),
  CertificateController.verify
);

// Phase 6: Document proof upload and short-lived signed URL routes
router.post(
  '/:id/document',
  authenticate,
  validate({ params: idParamSchema }),
  secureCertificateUpload,
  CertificateController.uploadDocument
);

router.get(
  '/:id/document-url',
  authenticate,
  validate({ params: idParamSchema }),
  CertificateController.getDocumentSignedUrl
);

export default router;
