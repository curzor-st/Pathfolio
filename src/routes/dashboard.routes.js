import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { DashboardController } from '../controllers/dashboard.controller.js';

const router = Router();

router.use(authenticate);

router.get('/summary', DashboardController.getSummary);
router.get('/search', DashboardController.search);
router.patch('/notifications/read', DashboardController.markNotificationsRead);
router.post('/contact', DashboardController.submitContact);
router.patch('/theme', DashboardController.updateTheme);
router.post('/activity', DashboardController.logClientActivity);

export default router;

