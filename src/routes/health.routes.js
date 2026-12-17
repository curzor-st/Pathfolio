
import { Router } from 'express';
import { HealthController } from '../controllers/health.controller.js';

const router = Router();

// Liveness probe
router.get('/health', HealthController.health);

// Readiness probe
router.get('/ready', HealthController.ready);

export default router;
