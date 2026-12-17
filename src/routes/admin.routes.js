import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  listUsersQuerySchema,
  updateUserStatusSchema,
  verifyRecordSchema,
  listVerificationsQuerySchema,
  listAuditLogsQuerySchema,
} from '../validators/admin.validators.js';

const router = Router();

// Administrative endpoints strictly require authenticated Admin role
router.use(authenticate, requireAdmin);

// Dashboard overview
router.get('/dashboard', AdminController.getDashboard);

// User account management
router.get('/users', validate({ query: listUsersQuerySchema }), AdminController.listUsers);
router.get('/users/:id', AdminController.getUserDetails);
router.patch('/users/:id/status', validate({ body: updateUserStatusSchema }), AdminController.updateUserStatus);

// Record verifications
router.get('/verifications/pending', validate({ query: listVerificationsQuerySchema }), AdminController.listPendingVerifications);
router.patch('/verifications/:recordType/:recordId', validate({ body: verifyRecordSchema }), AdminController.verifyRecord);
router.get('/verifications/history', AdminController.listVerificationHistory);

// Audit logs
router.get('/audit-logs', validate({ query: listAuditLogsQuerySchema }), AdminController.listAuditLogs);

export default router;
