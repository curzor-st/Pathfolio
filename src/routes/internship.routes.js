import { Router } from 'express';
import { z } from 'zod';
import { InternshipController } from '../controllers/internship.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  createInternshipSchema,
  updateInternshipSchema,
  verifyRecordSchema,
} from '../validators/achievement.validators.js';

const idParamSchema = z.object({
  id: z.string().trim().min(1, 'ID is required').max(64),
});

const router = Router();

router.post(
  '/',
  authenticate,
  validate({ body: createInternshipSchema }),
  InternshipController.create
);

router.get('/', authenticate, InternshipController.getAll);

router.get(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  InternshipController.getById
);

router.put(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateInternshipSchema }),
  InternshipController.update
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateInternshipSchema }),
  InternshipController.update
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  InternshipController.delete
);

router.patch(
  '/:id/verify',
  authenticate,
  validate({ params: idParamSchema, body: verifyRecordSchema }),
  InternshipController.verify
);

export default router;
