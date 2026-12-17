import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { AuthController } from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/auth.validators.js';
import { env } from '../config/env.js';

const router = Router();

// Public auth endpoints with sensitive route rate limiting
router.post('/register', authLimiter, validate({ body: registerSchema }), AuthController.register);
router.post('/login', authLimiter, validate({ body: loginSchema }), AuthController.login);
router.post('/google', authLimiter, validate({ body: googleAuthSchema }), AuthController.googleAuth);
router.post('/forgot-password', authLimiter, validate({ body: forgotPasswordSchema }), AuthController.forgotPassword);
router.post('/reset-password', authLimiter, validate({ body: resetPasswordSchema }), AuthController.resetPassword);

// Development / test token generator for instant interactive role & student switching
router.get('/dev-token', (req, res) => {
  const user = (req.query.user || 'saran').toLowerCase();
  const userMap = {
    saran: { id: '00000000-0000-0000-0000-000000000010', email: 'saran@pathfolio.dev', role: 'student', name: 'Saran Kumar' },
    alex: { id: '00000000-0000-0000-0000-000000000001', email: 'alex.rivera@example.com', role: 'student', name: 'Alex Rivera' },
    sam: { id: '00000000-0000-0000-0000-000000000002', email: 'samantha.chen@example.com', role: 'student', name: 'Samantha Chen' },
    recruiter: { id: '00000000-0000-0000-0000-000000000003', email: 'recruiter@techcorp.example.com', role: 'recruiter', name: 'Marcus Vance (Recruiter)' },
    admin: { id: '00000000-0000-0000-0000-000000000004', email: 'admin@platform.example.com', role: 'admin', name: 'Sarah Connor (Admin)' },
  };

  const target = userMap[user] || userMap.saran;
  const token = jwt.sign(
    { sub: target.id, email: target.email, role: target.role },
    env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  return res.json({
    success: true,
    data: {
      token,
      user: target,
    },
  });
});

// Protected auth endpoints
router.post('/logout', authenticate, AuthController.logout);
router.get('/me', authenticate, AuthController.getMe);

export default router;
