import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import profileRoutes from './profile.routes.js';
import skillRoutes from './skill.routes.js';
import projectRoutes from './project.routes.js';
import certificateRoutes from './certificate.routes.js';
import internshipRoutes from './internship.routes.js';
import achievementRoutes from './achievement.routes.js';
import publicationRoutes from './publication.routes.js';
import patentRoutes from './patent.routes.js';
import uploadRoutes from './upload.routes.js';
import storageRoutes from './storage.routes.js';
import resumeRoutes from './resume.routes.js';
import recruiterRoutes from './recruiter.routes.js';
import adminRoutes from './admin.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = Router();

// Mount system routes
router.use('/', healthRoutes);

// Mount authentication routes
router.use('/auth', authRoutes);

// Mount profile management routes
router.use('/profiles', profileRoutes);

// Mount skills & projects routes
router.use('/skills', skillRoutes);
router.use('/projects', projectRoutes);

// Mount Phase 5 achievements & credential routes
router.use('/certificates', certificateRoutes);
router.use('/internships', internshipRoutes);
router.use('/achievements', achievementRoutes);
router.use('/publications', publicationRoutes);
router.use('/patents', patentRoutes);

// Mount file upload route (legacy) and Phase 6 Supabase Storage routes
router.use('/upload', uploadRoutes);
router.use('/storage', storageRoutes);

// Mount Phase 7 Resume Generator routes
router.use('/resume', resumeRoutes);

// Mount Phase 8 Recruiter and Admin routes
router.use('/recruiter', recruiterRoutes);
router.use('/admin', adminRoutes);

// Mount Pathfolio Dashboard, Search, Notifications & Contact routes
router.use('/dashboard', dashboardRoutes);

export default router;

