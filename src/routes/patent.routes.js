import { Router } from 'express';
import { z } from 'zod';
import { PatentController } from '../controllers/patent.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  createPatentSchema,
  updatePatentSchema,
  verifyRecordSchema,
} from '../validators/achievement.validators.js';

const idParamSchema = z.object({
  id: z.string().trim().min(1, 'ID is required').max(64),
});

const router = Router();

router.post(
  '/',
  authenticate,
  validate({ body: createPatentSchema }),
  PatentController.create
);

router.get('/', authenticate, PatentController.getAll);

router.get(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  PatentController.getById
);

router.put(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updatePatentSchema }),
  PatentController.update
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updatePatentSchema }),
  PatentController.update
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  PatentController.delete
);

router.patch(
  '/:id/verify',
  authenticate,
  validate({ params: idParamSchema, body: verifyRecordSchema }),
  PatentController.verify
);

export default router;
