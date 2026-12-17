import { z } from 'zod';

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name cannot be empty').max(100).optional(),
  lastName: z.string().trim().min(1, 'Last name cannot be empty').max(100).optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.-]{3,30}$/, 'Username must be 3-30 characters long and contain only lowercase letters, numbers, underscores, dots, or hyphens')
    .optional(),
  headline: z.string().trim().max(255).optional().nullable(),
  bio: z.string().trim().max(2000).optional().nullable(),
  avatarUrl: z
    .string()
    .trim()
    .refine(
      val => val === '' || val.startsWith('/uploads/') || val.startsWith('/images/') || /^https?:\/\/.+/i.test(val),
      'Avatar must be a valid URL or uploaded image path'
    )
    .optional()
    .nullable(),
  college: z.string().trim().max(255).optional().nullable(),
  department: z.string().trim().max(200).optional().nullable(),
  degree: z.string().trim().max(100).optional().nullable(),
  specialization: z.string().trim().max(150).optional().nullable(),
  studyStartYear: z.coerce.number().int().min(1950, 'Invalid start year').max(2100).optional().nullable(),
  expectedGraduationYear: z.coerce.number().int().min(1950).max(2100).optional().nullable(),
  careerInterests: z.string().trim().max(1000).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  location: z.string().trim().max(150).optional().nullable(),
  websiteUrl: z.string().url('Invalid website URL').optional().nullable().or(z.literal('')),
  linkedinUrl: z.string().url('Invalid LinkedIn URL').optional().nullable().or(z.literal('')),
  githubUrl: z.string().url('Invalid GitHub URL').optional().nullable().or(z.literal('')),
}).refine(
  data => {
    if (data.studyStartYear && data.expectedGraduationYear) {
      return data.expectedGraduationYear >= data.studyStartYear;
    }
    return true;
  },
  {
    message: 'Expected graduation year must be greater than or equal to study start year',
    path: ['expectedGraduationYear'],
  }
);

export const updateSettingsSchema = z.object({
  visibility: z.enum(['public', 'private', 'unlisted']).optional(),
  customSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug must be alphanumeric with optional hyphens')
    .max(100)
    .optional()
    .nullable(),
  showEmail: z.boolean().optional(),
  showPhone: z.boolean().optional(),
  showGpa: z.boolean().optional(),
  showResume: z.boolean().optional(),
  allowRecruiterContact: z.boolean().optional(),
  theme: z.string().trim().max(50).optional(),
});

export const usernameParamSchema = z.object({
  username: z.string().trim().min(1, 'Username parameter is required'),
});
