import { Router } from 'express';
import { StorageController } from '../controllers/storage.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { secureGenericUpload } from '../middleware/secureUpload.js';

const router = Router();

// Upload any supported file to Supabase Storage with binary inspection & user isolation
router.post(
  '/upload',
  authenticate,
  secureGenericUpload,
  StorageController.uploadFile
);

// Generate short-lived signed URL for temporary access to a private document
router.get('/signed-url', authenticate, StorageController.getSignedUrl);
router.post('/signed-url', authenticate, StorageController.getSignedUrl);

// File management & metadata routes
router.get('/files', authenticate, StorageController.getMyFiles);
router.get('/files/:id', authenticate, StorageController.getFileById);
router.delete('/files/:id', authenticate, StorageController.deleteFile);

export default router;
