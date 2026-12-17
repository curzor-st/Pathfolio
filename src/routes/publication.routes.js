import { Router } from 'express';
import { z } from 'zod';
import { PublicationController } from '../controllers/publication.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  createPublicationSchema,
  updatePublicationSchema,
  verifyRecordSchema,
} from '../validators/achievement.validators.js';

const idParamSchema = z.object({
  id: z.string().trim().min(1, 'ID is required').max(64),
});

const router = Router();

router.post(
  '/',
  authenticate,
  validate({ body: createPublicationSchema }),
  PublicationController.create
);

router.get('/', authenticate, PublicationController.getAll);

router.get(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  PublicationController.getById
);

router.put(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updatePublicationSchema }),
  PublicationController.update
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updatePublicationSchema }),
  PublicationController.update
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  PublicationController.delete
);

router.patch(
  '/:id/verify',
  authenticate,
  validate({ params: idParamSchema, body: verifyRecordSchema }),
  PublicationController.verify
);

export default router;
