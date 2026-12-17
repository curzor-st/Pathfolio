import { Router } from 'express';
import { SkillController } from '../controllers/skill.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  createSkillSchema,
  updateSkillSchema,
  skillIdParamSchema,
  skillQuerySchema,
} from '../validators/skill.validators.js';

const router = Router();

// All skill CRUD endpoints belong to the authenticated student
router.post(
  '/',
  authenticate,
  validate({ body: createSkillSchema }),
  SkillController.create
);

router.get(
  '/',
  authenticate,
  validate({ query: skillQuerySchema }),
  SkillController.getAll
);

router.get(
  '/:id',
  authenticate,
  validate({ params: skillIdParamSchema }),
  SkillController.getById
);

router.put(
  '/:id',
  authenticate,
  validate({ params: skillIdParamSchema, body: updateSkillSchema }),
  SkillController.update
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: skillIdParamSchema, body: updateSkillSchema }),
  SkillController.update
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: skillIdParamSchema }),
  SkillController.delete
);

export default router;
