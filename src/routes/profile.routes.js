import { Router } from 'express';
import { ProfileController } from '../controllers/profile.controller.js';
import { authenticate, optionalAuthenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  updateProfileSchema,
  updateSettingsSchema,
  usernameParamSchema,
} from '../validators/profile.validators.js';

import { secureAvatarUpload } from '../middleware/secureUpload.js';

const router = Router();

// 1. Authenticated personal profile management (Must be mounted before /:username)
router.get('/me', authenticate, ProfileController.getMyProfile);
router.put('/me', authenticate, validate({ body: updateProfileSchema }), ProfileController.updateMyProfile);
router.patch('/me/settings', authenticate, validate({ body: updateSettingsSchema }), ProfileController.updateMySettings);
router.post('/me/avatar', authenticate, secureAvatarUpload, ProfileController.uploadAvatar);

// 2. Public portfolio viewing with optional token identification for privacy rules
router.get('/:username', optionalAuthenticate, validate({ params: usernameParamSchema }), ProfileController.getPublicProfile);

export default router;
