import { z } from 'zod';

export const recruiterSearchQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10), // Enforces safe query limit (max 50)
  query: z.string().trim().max(100).optional(),
  skills: z.string().trim().max(200).optional(),
  department: z.string().trim().max(100).optional(),
  degree: z.string().trim().max(100).optional(),
  projects: z.string().trim().max(100).optional(),
  graduationYear: z.coerce.number().int().min(1970).max(2100).optional(),
  minGraduationYear: z.coerce.number().int().min(1970).max(2100).optional(),
  maxGraduationYear: z.coerce.number().int().min(1970).max(2100).optional(),
  isVerified: z.union([z.boolean(), z.enum(['true', 'false'])]).optional(),
});
