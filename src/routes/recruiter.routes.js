import { Router } from 'express';
import { RecruiterController } from '../controllers/recruiter.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/authorize.js';
import { UserRole } from '../constants/roles.js';
import { validate } from '../middleware/validate.js';
import { recruiterSearchQuerySchema } from '../validators/recruiter.validators.js';

const router = Router();

// Recruiter endpoints strictly require authenticated Recruiter or Admin role
router.use(authenticate, requireRole(UserRole.RECRUITER, UserRole.ADMIN));

router.get('/dashboard', RecruiterController.getDashboardStats);
router.get('/students', validate({ query: recruiterSearchQuerySchema }), RecruiterController.searchStudents);
router.get('/students/:identifier', RecruiterController.getStudentPortfolio);

export default router;
