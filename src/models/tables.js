/**
 * Supabase PostgreSQL Database Table Names and Constants
 */
export const Tables = Object.freeze({
  PROFILES: 'profiles',
  PORTFOLIO_SETTINGS: 'portfolio_settings',
  EDUCATION: 'education',
  SKILLS: 'skills',
  PROJECTS: 'projects',
  PROJECT_TECHNOLOGIES: 'project_technologies',
  CERTIFICATES: 'certificates',
  INTERNSHIPS: 'internships',
  ACHIEVEMENTS: 'achievements',
  PUBLICATIONS: 'publications',
  PATENTS: 'patents',
  RECRUITER_PROFILES: 'recruiter_profiles',
  VERIFICATION_RECORDS: 'verification_records',
  AUDIT_LOGS: 'audit_logs',
});

export const VerificationStatus = Object.freeze({
  PENDING: 'pending',
  VERIFIED: 'verified',
  REJECTED: 'rejected',
});

export const VerificationTargetType = Object.freeze({
  PROFILE: 'profile',
  EDUCATION: 'education',
  PROJECT: 'project',
  CERTIFICATE: 'certificate',
  INTERNSHIP: 'internship',
  ACHIEVEMENT: 'achievement',
  PUBLICATION: 'publication',
  PATENT: 'patent',
});

export const PortfolioVisibility = Object.freeze({
  PUBLIC: 'public',
  PRIVATE: 'private',
  UNLISTED: 'unlisted',
});

export const DegreeType = Object.freeze({
  BACHELORS: 'bachelors',
  MASTERS: 'masters',
  DOCTORATE: 'doctorate',
  ASSOCIATE: 'associate',
  DIPLOMA: 'diploma',
  CERTIFICATE: 'certificate',
  HIGH_SCHOOL: 'high_school',
  OTHER: 'other',
});

export const ProjectStatus = Object.freeze({
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  ARCHIVED: 'archived',
});

export const PatentStatus = Object.freeze({
  APPLIED: 'applied',
  PENDING: 'pending',
  GRANTED: 'granted',
  REJECTED: 'rejected',
});

export { StorageTables, StorageBuckets } from '../constants/storage.js';

