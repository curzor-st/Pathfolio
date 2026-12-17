import { z } from 'zod';

const urlValidator = z
  .string()
  .trim()
  .refine(
    val => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid HTTP or HTTPS URL' }
  );

const imageUrlValidator = z
  .string()
  .trim()
  .refine(
    val => {
      if (!val) return true;
      if (val.startsWith('data:image/')) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid HTTP/HTTPS image URL or data URI' }
  );

// Transform technologies input whether provided as an array or comma-separated string
const technologiesSchema = z
  .union([
    z.array(
      z.string().trim().min(1, 'Technology name cannot be empty').max(100, 'Technology name cannot exceed 100 characters')
    ),
    z.string().transform(str =>
      str
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0)
    ),
  ])
  .optional()
  .default([]);

// Transform imageReferences whether provided as an array or comma-separated string/single string
const imageReferencesSchema = z
  .union([
    z.array(imageUrlValidator),
    imageUrlValidator.transform(val => (val ? [val] : [])),
  ])
  .optional()
  .default([]);

export const createProjectSchema = z
  .object({
    title: z
      .string({ required_error: 'Project title is required' })
      .trim()
      .min(2, 'Project title must be at least 2 characters long')
      .max(255, 'Project title cannot exceed 255 characters'),
    description: z
      .string({ required_error: 'Project description is required' })
      .trim()
      .min(10, 'Project description must be at least 10 characters long')
      .max(5000, 'Project description cannot exceed 5000 characters'),
    technologies: technologiesSchema,
    type: z
      .string()
      .trim()
      .min(2, 'Project type must be at least 2 characters long')
      .max(100, 'Project type cannot exceed 100 characters')
      .default('personal'),
    startDate: z.coerce.date().nullable().optional(),
    start_date: z.coerce.date().nullable().optional(),
    endDate: z.coerce.date().nullable().optional(),
    end_date: z.coerce.date().nullable().optional(),
    contribution: z
      .string()
      .trim()
      .max(1000, 'Contribution cannot exceed 1000 characters')
      .nullable()
      .optional(),
    imageReferences: imageReferencesSchema,
    image_urls: z.array(imageUrlValidator).optional(),
    thumbnail_url: imageUrlValidator.nullable().optional(),
    repositoryUrl: urlValidator.nullable().optional(),
    repository_url: urlValidator.nullable().optional(),
    demoUrl: urlValidator.nullable().optional(),
    demo_url: urlValidator.nullable().optional(),
    project_url: urlValidator.nullable().optional(),
    isFeatured: z.coerce.boolean().optional().default(false),
    is_featured: z.coerce.boolean().optional(),
    status: z.enum(['in_progress', 'completed', 'archived']).default('completed'),
  })
  .refine(
    data => {
      const start = data.startDate || data.start_date;
      const end = data.endDate || data.end_date;
      if (start && end) {
        return new Date(end) >= new Date(start);
      }
      return true;
    },
    {
      message: 'Project end date cannot be earlier than start date',
      path: ['endDate'],
    }
  )
  .transform(data => {
    const start = data.startDate || data.start_date || null;
    const end = data.endDate || data.end_date || null;
    const repo = data.repositoryUrl || data.repository_url || null;
    const demo = data.demoUrl || data.demo_url || data.project_url || null;
    const images = (data.imageReferences && data.imageReferences.length > 0)
      ? data.imageReferences
      : (data.image_urls || (data.thumbnail_url ? [data.thumbnail_url] : []));
    const featured = data.isFeatured !== undefined ? data.isFeatured : !!data.is_featured;

    return {
      title: data.title,
      description: data.description,
      technologies: data.technologies || [],
      type: data.type || 'personal',
      startDate: start,
      start_date: start,
      endDate: end,
      end_date: end,
      contribution: data.contribution || null,
      imageReferences: images,
      image_urls: images,
      thumbnail_url: images[0] || null,
      repositoryUrl: repo,
      repository_url: repo,
      demoUrl: demo,
      demo_url: demo,
      project_url: demo,
      isFeatured: featured,
      is_featured: featured,
      status: data.status,
    };
  });

export const updateProjectSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Project title must be at least 2 characters long')
      .max(255, 'Project title cannot exceed 255 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, 'Project description must be at least 10 characters long')
      .max(5000, 'Project description cannot exceed 5000 characters')
      .optional(),
    technologies: technologiesSchema.optional(),
    type: z
      .string()
      .trim()
      .min(2, 'Project type must be at least 2 characters long')
      .max(100, 'Project type cannot exceed 100 characters')
      .optional(),
    startDate: z.coerce.date().nullable().optional(),
    start_date: z.coerce.date().nullable().optional(),
    endDate: z.coerce.date().nullable().optional(),
    end_date: z.coerce.date().nullable().optional(),
    contribution: z
      .string()
      .trim()
      .max(1000, 'Contribution cannot exceed 1000 characters')
      .nullable()
      .optional(),
    imageReferences: imageReferencesSchema.optional(),
    image_urls: z.array(imageUrlValidator).optional(),
    thumbnail_url: imageUrlValidator.nullable().optional(),
    repositoryUrl: urlValidator.nullable().optional(),
    repository_url: urlValidator.nullable().optional(),
    demoUrl: urlValidator.nullable().optional(),
    demo_url: urlValidator.nullable().optional(),
    project_url: urlValidator.nullable().optional(),
    isFeatured: z.coerce.boolean().optional(),
    is_featured: z.coerce.boolean().optional(),
    status: z.enum(['in_progress', 'completed', 'archived']).optional(),
  })
  .refine(
    data => Object.keys(data).length > 0,
    { message: 'At least one field must be provided for update' }
  )
  .refine(
    data => {
      const start = data.startDate || data.start_date;
      const end = data.endDate || data.end_date;
      if (start && end) {
        return new Date(end) >= new Date(start);
      }
      return true;
    },
    {
      message: 'Project end date cannot be earlier than start date',
      path: ['endDate'],
    }
  )
  .transform(data => {
    const result = { ...data };
    if (data.start_date !== undefined && data.startDate === undefined) result.startDate = data.start_date;
    if (data.startDate !== undefined && data.start_date === undefined) result.start_date = data.startDate;
    if (data.end_date !== undefined && data.endDate === undefined) result.endDate = data.end_date;
    if (data.endDate !== undefined && data.end_date === undefined) result.end_date = data.endDate;
    if (data.repository_url !== undefined && data.repositoryUrl === undefined) result.repositoryUrl = data.repository_url;
    if (data.repositoryUrl !== undefined && data.repository_url === undefined) result.repository_url = data.repositoryUrl;
    if (data.demo_url !== undefined && data.demoUrl === undefined) result.demoUrl = data.demo_url;
    if (data.demoUrl !== undefined && data.demo_url === undefined) result.demo_url = data.demoUrl;
    if (data.project_url !== undefined && data.demoUrl === undefined) result.demoUrl = data.project_url;
    if (data.is_featured !== undefined && data.isFeatured === undefined) result.isFeatured = data.is_featured;
    if (data.isFeatured !== undefined && data.is_featured === undefined) result.is_featured = data.isFeatured;
    return result;
  });

export const projectIdParamSchema = z.object({
  id: z
    .string({ required_error: 'Project ID is required' })
    .trim()
    .min(1, 'Project ID must not be empty')
    .max(64, 'Project ID length invalid'),
});

export const projectQuerySchema = z.object({
  type: z.string().trim().optional(),
  isFeatured: z.coerce.boolean().optional(),
  search: z.string().trim().optional(),
});
