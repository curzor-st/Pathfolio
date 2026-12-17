import { z } from 'zod';

export const resumeOptionsSchema = z.object({
  template: z.enum(['modern', 'classic', 'minimal']).default('modern'),
  accentColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Must be a valid hex color')
    .default('#1e3a8a'),
  sections: z
    .object({
      summary: z.boolean().default(true),
      education: z.boolean().default(true),
      skills: z.boolean().default(true),
      projects: z.boolean().default(true),
      internships: z.boolean().default(true),
      certificates: z.boolean().default(true),
      achievements: z.boolean().default(true),
      publications: z.boolean().default(false),
      patents: z.boolean().default(false),
    })
    .default({
      summary: true,
      education: true,
      skills: true,
      projects: true,
      internships: true,
      certificates: true,
      achievements: true,
      publications: false,
      patents: false,
    }),
  selectedProjectIds: z.array(z.string().trim()).nullable().optional().default(null),
  selectedSkillIds: z.array(z.string().trim()).nullable().optional().default(null),
  selectedInternshipIds: z.array(z.string().trim()).nullable().optional().default(null),
  selectedCertificateIds: z.array(z.string().trim()).nullable().optional().default(null),
  selectedAchievementIds: z.array(z.string().trim()).nullable().optional().default(null),
  contactOptions: z
    .object({
      includeEmail: z.boolean().default(true),
      includePhone: z.boolean().default(true),
      includeLocation: z.boolean().default(true),
      includeLinks: z.boolean().default(true),
    })
    .default({
      includeEmail: true,
      includePhone: true,
      includeLocation: true,
      includeLinks: true,
    }),
});
