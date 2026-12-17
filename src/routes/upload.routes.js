import { Router } from 'express';
import { UploadController } from '../controllers/upload.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { uploadMiddleware } from '../middleware/upload.js';

const router = Router();

router.post(
  '/',
  authenticate,
  uploadMiddleware.single('file'),
  UploadController.uploadFile
);

export default router;
