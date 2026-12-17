import { Router } from 'express';
import { ProjectController } from '../controllers/project.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  createProjectSchema,
  updateProjectSchema,
  projectIdParamSchema,
  projectQuerySchema,
} from '../validators/project.validators.js';
import { secureProjectImageUpload } from '../middleware/secureUpload.js';

const router = Router();

// All project CRUD endpoints belong to the authenticated student
router.post(
  '/',
  authenticate,
  validate({ body: createProjectSchema }),
  ProjectController.create
);

router.get(
  '/',
  authenticate,
  validate({ query: projectQuerySchema }),
  ProjectController.getAll
);

router.get(
  '/:id',
  authenticate,
  validate({ params: projectIdParamSchema }),
  ProjectController.getById
);

router.put(
  '/:id',
  authenticate,
  validate({ params: projectIdParamSchema, body: updateProjectSchema }),
  ProjectController.update
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: projectIdParamSchema, body: updateProjectSchema }),
  ProjectController.update
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: projectIdParamSchema }),
  ProjectController.delete
);

// Phase 6: Project thumbnail upload
router.post(
  '/:id/thumbnail',
  authenticate,
  validate({ params: projectIdParamSchema }),
  secureProjectImageUpload,
  ProjectController.uploadThumbnail
);

export default router;
