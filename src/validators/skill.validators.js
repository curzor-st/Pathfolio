import { z } from 'zod';
import { SKILL_CATEGORIES, PROFICIENCY_LEVELS } from '../models/skill.model.js';

// Normalize category and proficiency level to lowercase strings
const categoryEnum = z
  .string({ required_error: 'Skill category is required' })
  .trim()
  .toLowerCase()
  .refine(
    val => SKILL_CATEGORIES.includes(val),
    {
      message: `Category must be one of: ${SKILL_CATEGORIES.join(', ')}`,
    }
  );

const proficiencyEnum = z
  .string()
  .trim()
  .toLowerCase()
  .refine(
    val => PROFICIENCY_LEVELS.includes(val),
    {
      message: `Proficiency level must be one of: ${PROFICIENCY_LEVELS.join(', ')}`,
    }
  )
  .optional();

export const createSkillSchema = z.object({
  name: z
    .string({ required_error: 'Skill name is required' })
    .trim()
    .min(1, 'Skill name must not be empty')
    .max(100, 'Skill name cannot exceed 100 characters'),
  category: categoryEnum,
  proficiencyLevel: proficiencyEnum.default('intermediate'),
  proficiency_level: proficiencyEnum,
  yearsOfExperience: z.coerce
    .number()
    .min(0, 'Years of experience cannot be negative')
    .max(50, 'Years of experience cannot exceed 50')
    .optional()
    .nullable(),
  years_of_experience: z.coerce
    .number()
    .min(0, 'Years of experience cannot be negative')
    .max(50, 'Years of experience cannot exceed 50')
    .optional()
    .nullable(),
  proficiencyScore: z.coerce.number().min(1).max(100).optional().nullable(),
}).transform(data => ({
  name: data.name,
  category: data.category,
  proficiencyLevel: data.proficiencyLevel || data.proficiency_level || 'intermediate',
  proficiency_level: data.proficiency_level || data.proficiencyLevel || 'intermediate',
  yearsOfExperience: data.yearsOfExperience !== undefined ? data.yearsOfExperience : data.years_of_experience,
  years_of_experience: data.years_of_experience !== undefined ? data.years_of_experience : data.yearsOfExperience,
  ...(data.proficiencyScore !== undefined && data.proficiencyScore !== null ? { proficiencyScore: Math.round(data.proficiencyScore) } : {}),
}));

export const updateSkillSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Skill name must not be empty')
    .max(100, 'Skill name cannot exceed 100 characters')
    .optional(),
  category: categoryEnum.optional(),
  proficiencyLevel: proficiencyEnum,
  proficiency_level: proficiencyEnum,
  yearsOfExperience: z.coerce
    .number()
    .min(0, 'Years of experience cannot be negative')
    .max(50, 'Years of experience cannot exceed 50')
    .optional()
    .nullable(),
  years_of_experience: z.coerce
    .number()
    .min(0, 'Years of experience cannot be negative')
    .max(50, 'Years of experience cannot exceed 50')
    .optional()
    .nullable(),
  proficiencyScore: z.coerce.number().min(1).max(100).optional().nullable(),
}).refine(
  data => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
).transform(data => {
  const result = { ...data };
  if (data.proficiency_level && !data.proficiencyLevel) {
    result.proficiencyLevel = data.proficiency_level;
  }
  if (data.proficiencyLevel && !data.proficiency_level) {
    result.proficiency_level = data.proficiencyLevel;
  }
  if (data.years_of_experience !== undefined && data.yearsOfExperience === undefined) {
    result.yearsOfExperience = data.years_of_experience;
  }
  if (data.yearsOfExperience !== undefined && data.years_of_experience === undefined) {
    result.years_of_experience = data.yearsOfExperience;
  }
  return result;
});

export const skillIdParamSchema = z.object({
  id: z
    .string({ required_error: 'Skill ID is required' })
    .trim()
    .min(1, 'Skill ID must not be empty')
    .max(64, 'Skill ID length invalid'),
});

export const skillQuerySchema = z.object({
  category: z.string().trim().toLowerCase().optional(),
  proficiencyLevel: z.string().trim().toLowerCase().optional(),
  search: z.string().trim().optional(),
});
