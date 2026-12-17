import { Router } from 'express';
import { z } from 'zod';
import { AchievementController } from '../controllers/achievement.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  createAchievementSchema,
  updateAchievementSchema,
  verifyRecordSchema,
} from '../validators/achievement.validators.js';

const idParamSchema = z.object({
  id: z.string().trim().min(1, 'ID is required').max(64),
});

const router = Router();

router.post(
  '/',
  authenticate,
  validate({ body: createAchievementSchema }),
  AchievementController.create
);

router.get('/', authenticate, AchievementController.getAll);

router.get(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  AchievementController.getById
);

router.put(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateAchievementSchema }),
  AchievementController.update
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateAchievementSchema }),
  AchievementController.update
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  AchievementController.delete
);

router.patch(
  '/:id/verify',
  authenticate,
  validate({ params: idParamSchema, body: verifyRecordSchema }),
  AchievementController.verify
);

export default router;
