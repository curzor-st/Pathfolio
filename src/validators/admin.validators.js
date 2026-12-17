import { z } from 'zod';
import { UserRole } from '../constants/roles.js';

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  role: z.enum([UserRole.STUDENT, UserRole.RECRUITER, UserRole.ADMIN]).optional(),
  status: z.enum(['active', 'suspended']).optional(),
  isVerified: z.union([z.boolean(), z.enum(['true', 'false'])]).optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateUserStatusSchema = z.object({
  action: z.enum(['suspend', 'reactivate']),
  reason: z.string().trim().max(500).optional(),
});

export const verifyRecordSchema = z.object({
  status: z.enum(['verified', 'rejected', 'pending']),
  remarks: z.string().trim().max(500).optional(),
});

export const listVerificationsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  recordType: z.enum(['all', 'certificates', 'internships', 'achievements', 'publications', 'patents', 'profiles', 'education']).default('all'),
  status: z.enum(['pending', 'verified', 'rejected']).default('pending'),
});

export const listAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.string().trim().optional(),
  entityType: z.string().trim().optional(),
  userId: z.string().trim().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});
