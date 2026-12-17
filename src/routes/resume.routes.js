import { Router } from 'express';
import { ResumeController } from '../controllers/resume.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { resumeOptionsSchema } from '../validators/resume.validators.js';

const router = Router();

// 1. Resume Preview Endpoints (JSON structured preview)
router.get('/preview', authenticate, ResumeController.getPreview);
router.post(
  '/preview',
  authenticate,
  validate({ body: resumeOptionsSchema }),
  ResumeController.generateCustomPreview
);

// 2. Responsive Print-Friendly HTML View (Browser Preview & window.print)
router.get('/view', authenticate, ResumeController.renderHtmlView);
router.post(
  '/view',
  authenticate,
  validate({ body: resumeOptionsSchema }),
  ResumeController.renderHtmlView
);

// 3. Binary Vector PDF Generation & Download
router.get('/pdf', authenticate, ResumeController.downloadPdf);
router.post(
  '/pdf',
  authenticate,
  validate({ body: resumeOptionsSchema }),
  ResumeController.downloadPdf
);

export default router;
