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

const stringListSchema = z
  .union([
    z.array(z.string().trim().min(1, 'Item cannot be empty').max(100)),
    z.string().transform(str =>
      str
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0)
    ),
  ])
  .optional()
  .default([]);

// 1. Certificate Validation Schemas
export const createCertificateSchema = z
  .object({
    title: z
      .string({ required_error: 'Certificate title is required' })
      .trim()
      .min(2, 'Title must be at least 2 characters long')
      .max(255, 'Title cannot exceed 255 characters'),
    issuer: z
      .string({ required_error: 'Issuer organization is required' })
      .trim()
      .min(2, 'Issuer must be at least 2 characters long')
      .max(255, 'Issuer cannot exceed 255 characters'),
    issuingOrganization: z.string().trim().optional(),
    issuing_organization: z.string().trim().optional(),
    issueDate: z.coerce.date({ required_error: 'Issue date is required' }),
    issue_date: z.coerce.date().optional(),
    expirationDate: z.coerce.date().nullable().optional(),
    expiration_date: z.coerce.date().nullable().optional(),
    doesNotExpire: z.coerce.boolean().optional().default(false),
    does_not_expire: z.coerce.boolean().optional(),
    credentialId: z.string().trim().max(255).nullable().optional(),
    credential_id: z.string().trim().max(255).nullable().optional(),
    credentialUrl: urlValidator.nullable().optional(),
    credential_url: urlValidator.nullable().optional(),
    documentReference: z.string().trim().nullable().optional(),
    document_reference: z.string().trim().nullable().optional(),
    isPrivate: z.coerce.boolean().optional().default(true),
    is_private: z.coerce.boolean().optional(),
  })
  .refine(
    data => {
      const issue = data.issueDate || data.issue_date;
      const expire = data.expirationDate || data.expiration_date;
      const noExpire = data.doesNotExpire || data.does_not_expire;
      if (expire && !noExpire && issue) {
        return new Date(expire) >= new Date(issue);
      }
      return true;
    },
    { message: 'Expiration date cannot be prior to issue date', path: ['expirationDate'] }
  )
  .transform(data => ({
    title: data.title,
    issuer: data.issuer || data.issuingOrganization || data.issuing_organization,
    issueDate: data.issueDate || data.issue_date,
    expirationDate: data.doesNotExpire || data.does_not_expire ? null : (data.expirationDate || data.expiration_date || null),
    doesNotExpire: data.doesNotExpire !== undefined ? data.doesNotExpire : !!data.does_not_expire,
    credentialId: data.credentialId || data.credential_id || null,
    credentialUrl: data.credentialUrl || data.credential_url || null,
    documentReference: data.documentReference || data.document_reference || null,
    isPrivate: data.isPrivate !== undefined ? data.isPrivate : (data.is_private !== undefined ? !!data.is_private : true),
  }));

export const updateCertificateSchema = z
  .object({
    title: z.string().trim().min(2).max(255).optional(),
    issuer: z.string().trim().min(2).max(255).optional(),
    issuingOrganization: z.string().trim().optional(),
    issuing_organization: z.string().trim().optional(),
    issueDate: z.coerce.date().optional(),
    issue_date: z.coerce.date().optional(),
    expirationDate: z.coerce.date().nullable().optional(),
    expiration_date: z.coerce.date().nullable().optional(),
    doesNotExpire: z.coerce.boolean().optional(),
    does_not_expire: z.coerce.boolean().optional(),
    credentialId: z.string().trim().max(255).nullable().optional(),
    credential_id: z.string().trim().max(255).nullable().optional(),
    credentialUrl: urlValidator.nullable().optional(),
    credential_url: urlValidator.nullable().optional(),
    documentReference: z.string().trim().nullable().optional(),
    document_reference: z.string().trim().nullable().optional(),
    isPrivate: z.coerce.boolean().optional(),
    is_private: z.coerce.boolean().optional(),
  })
  .refine(data => Object.keys(data).length > 0, { message: 'At least one field must be provided for update' });

// 2. Internship Validation Schemas
export const createInternshipSchema = z
  .object({
    company: z
      .string({ required_error: 'Company name is required' })
      .trim()
      .min(2, 'Company name must be at least 2 characters long')
      .max(255, 'Company name cannot exceed 255 characters'),
    companyName: z.string().trim().optional(),
    company_name: z.string().trim().optional(),
    role: z
      .string({ required_error: 'Role title is required' })
      .trim()
      .min(2, 'Role must be at least 2 characters long')
      .max(200, 'Role cannot exceed 200 characters'),
    roleTitle: z.string().trim().optional(),
    role_title: z.string().trim().optional(),
    description: z
      .string({ required_error: 'Internship description is required' })
      .trim()
      .min(10, 'Description must be at least 10 characters long')
      .max(5000, 'Description cannot exceed 5000 characters'),
    startDate: z.coerce.date({ required_error: 'Start date is required' }),
    start_date: z.coerce.date().optional(),
    endDate: z.coerce.date().nullable().optional(),
    end_date: z.coerce.date().nullable().optional(),
    isCurrent: z.coerce.boolean().optional().default(false),
    is_current: z.coerce.boolean().optional(),
    skillsGained: stringListSchema,
    skills_gained: stringListSchema,
    location: z.string().trim().max(150).nullable().optional(),
    certificateUrl: z.string().trim().nullable().optional(),
    isPrivate: z.coerce.boolean().optional().default(true),
    is_private: z.coerce.boolean().optional(),
  })
  .refine(
    data => {
      const start = data.startDate || data.start_date;
      const end = data.endDate || data.end_date;
      const current = data.isCurrent || data.is_current;
      if (end && !current && start) {
        return new Date(end) >= new Date(start);
      }
      return true;
    },
    { message: 'End date cannot be prior to start date', path: ['endDate'] }
  )
  .transform(data => ({
    company: data.company || data.companyName || data.company_name,
    role: data.role || data.roleTitle || data.role_title,
    description: data.description,
    startDate: data.startDate || data.start_date,
    endDate: data.isCurrent || data.is_current ? null : (data.endDate || data.end_date || null),
    isCurrent: data.isCurrent !== undefined ? data.isCurrent : !!data.is_current,
    skillsGained: (data.skillsGained && data.skillsGained.length > 0) ? data.skillsGained : (data.skills_gained || []),
    location: data.location || null,
    certificateUrl: data.certificateUrl || null,
    isPrivate: data.isPrivate !== undefined ? data.isPrivate : (data.is_private !== undefined ? !!data.is_private : true),
  }));

export const updateInternshipSchema = z
  .object({
    company: z.string().trim().min(2).max(255).optional(),
    companyName: z.string().trim().optional(),
    company_name: z.string().trim().optional(),
    role: z.string().trim().min(2).max(200).optional(),
    roleTitle: z.string().trim().optional(),
    role_title: z.string().trim().optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    startDate: z.coerce.date().optional(),
    start_date: z.coerce.date().optional(),
    endDate: z.coerce.date().nullable().optional(),
    end_date: z.coerce.date().nullable().optional(),
    isCurrent: z.coerce.boolean().optional(),
    is_current: z.coerce.boolean().optional(),
    skillsGained: stringListSchema.optional(),
    skills_gained: stringListSchema.optional(),
    location: z.string().trim().max(150).nullable().optional(),
    certificateUrl: z.string().trim().nullable().optional(),
    isPrivate: z.coerce.boolean().optional(),
    is_private: z.coerce.boolean().optional(),
  })
  .refine(data => Object.keys(data).length > 0, { message: 'At least one field must be provided for update' });

// 3. Achievement Validation Schemas
export const createAchievementSchema = z
  .object({
    title: z
      .string({ required_error: 'Achievement title is required' })
      .trim()
      .min(2, 'Title must be at least 2 characters long')
      .max(255, 'Title cannot exceed 255 characters'),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(10, 'Description must be at least 10 characters long')
      .max(5000, 'Description cannot exceed 5000 characters'),
    organization: z
      .string({ required_error: 'Organization or awarding body is required' })
      .trim()
      .min(2, 'Organization must be at least 2 characters long')
      .max(255, 'Organization cannot exceed 255 characters'),
    issuer: z.string().trim().optional(),
    date: z.coerce.date({ required_error: 'Achievement date is required' }),
    dateAwarded: z.coerce.date().optional(),
    date_awarded: z.coerce.date().optional(),
    evidenceReference: z.string().trim().nullable().optional(),
    evidence_reference: z.string().trim().nullable().optional(),
    proof_url: z.string().trim().nullable().optional(),
    isPrivate: z.coerce.boolean().optional().default(true),
    is_private: z.coerce.boolean().optional(),
  })
  .transform(data => ({
    title: data.title,
    description: data.description,
    organization: data.organization || data.issuer,
    date: data.date || data.dateAwarded || data.date_awarded,
    evidenceReference: data.evidenceReference || data.evidence_reference || data.proof_url || null,
    isPrivate: data.isPrivate !== undefined ? data.isPrivate : (data.is_private !== undefined ? !!data.is_private : true),
  }));

export const updateAchievementSchema = z
  .object({
    title: z.string().trim().min(2).max(255).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    organization: z.string().trim().min(2).max(255).optional(),
    issuer: z.string().trim().optional(),
    date: z.coerce.date().optional(),
    dateAwarded: z.coerce.date().optional(),
    date_awarded: z.coerce.date().optional(),
    evidenceReference: z.string().trim().nullable().optional(),
    evidence_reference: z.string().trim().nullable().optional(),
    proof_url: z.string().trim().nullable().optional(),
    isPrivate: z.coerce.boolean().optional(),
    is_private: z.coerce.boolean().optional(),
  })
  .refine(data => Object.keys(data).length > 0, { message: 'At least one field must be provided for update' });

// 4. Publication Validation Schemas
export const createPublicationSchema = z
  .object({
    title: z
      .string({ required_error: 'Publication title is required' })
      .trim()
      .min(2, 'Title must be at least 2 characters long')
      .max(300, 'Title cannot exceed 300 characters'),
    authors: stringListSchema,
    venue: z
      .string({ required_error: 'Venue, conference, or publisher is required' })
      .trim()
      .min(2, 'Venue must be at least 2 characters long')
      .max(255, 'Venue cannot exceed 255 characters'),
    publisher: z.string().trim().optional(),
    publisher_or_journal: z.string().trim().optional(),
    date: z.coerce.date({ required_error: 'Publication date is required' }),
    publicationDate: z.coerce.date().optional(),
    publication_date: z.coerce.date().optional(),
    doiUrl: z.string().trim().nullable().optional(),
    doi: z.string().trim().nullable().optional(),
    publication_url: z.string().trim().nullable().optional(),
    abstract: z.string().trim().max(5000).nullable().optional(),
    isPrivate: z.coerce.boolean().optional().default(true),
    is_private: z.coerce.boolean().optional(),
  })
  .refine(data => (Array.isArray(data.authors) && data.authors.length > 0), {
    message: 'At least one author must be specified',
    path: ['authors'],
  })
  .transform(data => ({
    title: data.title,
    authors: data.authors,
    venue: data.venue || data.publisher || data.publisher_or_journal,
    date: data.date || data.publicationDate || data.publication_date,
    doiUrl: data.doiUrl || data.doi || data.publication_url || null,
    abstract: data.abstract || null,
    isPrivate: data.isPrivate !== undefined ? data.isPrivate : (data.is_private !== undefined ? !!data.is_private : true),
  }));

export const updatePublicationSchema = z
  .object({
    title: z.string().trim().min(2).max(300).optional(),
    authors: stringListSchema.optional(),
    venue: z.string().trim().min(2).max(255).optional(),
    publisher: z.string().trim().optional(),
    publisher_or_journal: z.string().trim().optional(),
    date: z.coerce.date().optional(),
    publicationDate: z.coerce.date().optional(),
    publication_date: z.coerce.date().optional(),
    doiUrl: z.string().trim().nullable().optional(),
    doi: z.string().trim().nullable().optional(),
    publication_url: z.string().trim().nullable().optional(),
    abstract: z.string().trim().max(5000).nullable().optional(),
    isPrivate: z.coerce.boolean().optional(),
    is_private: z.coerce.boolean().optional(),
  })
  .refine(data => Object.keys(data).length > 0, { message: 'At least one field must be provided for update' });

// 5. Patent Validation Schemas
export const createPatentSchema = z
  .object({
    title: z
      .string({ required_error: 'Patent title is required' })
      .trim()
      .min(2, 'Title must be at least 2 characters long')
      .max(300, 'Title cannot exceed 300 characters'),
    inventors: stringListSchema,
    patentNumber: z
      .string({ required_error: 'Application or patent number is required' })
      .trim()
      .min(1, 'Patent number cannot be empty')
      .max(100, 'Patent number cannot exceed 100 characters'),
    applicationNumber: z.string().trim().optional(),
    application_number: z.string().trim().optional(),
    patent_number: z.string().trim().optional(),
    filingDate: z.coerce.date({ required_error: 'Filing date is required' }),
    filing_date: z.coerce.date().optional(),
    grantDate: z.coerce.date().nullable().optional(),
    grant_date: z.coerce.date().nullable().optional(),
    status: z.enum(['applied', 'pending', 'granted', 'rejected']).default('applied'),
    officialReference: z.string().trim().nullable().optional(),
    official_reference: z.string().trim().nullable().optional(),
    patent_url: z.string().trim().nullable().optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    isPrivate: z.coerce.boolean().optional().default(true),
    is_private: z.coerce.boolean().optional(),
  })
  .refine(data => (Array.isArray(data.inventors) && data.inventors.length > 0), {
    message: 'At least one inventor must be specified',
    path: ['inventors'],
  })
  .refine(
    data => {
      const filing = data.filingDate || data.filing_date;
      const grant = data.grantDate || data.grant_date;
      if (grant && filing) {
        return new Date(grant) >= new Date(filing);
      }
      return true;
    },
    { message: 'Grant date cannot be prior to filing date', path: ['grantDate'] }
  )
  .transform(data => ({
    title: data.title,
    inventors: data.inventors,
    patentNumber: data.patentNumber || data.applicationNumber || data.application_number || data.patent_number,
    filingDate: data.filingDate || data.filing_date,
    grantDate: data.grantDate || data.grant_date || null,
    status: data.status,
    officialReference: data.officialReference || data.official_reference || data.patent_url || null,
    description: data.description || null,
    isPrivate: data.isPrivate !== undefined ? data.isPrivate : (data.is_private !== undefined ? !!data.is_private : true),
  }));

export const updatePatentSchema = z
  .object({
    title: z.string().trim().min(2).max(300).optional(),
    inventors: stringListSchema.optional(),
    patentNumber: z.string().trim().max(100).optional(),
    applicationNumber: z.string().trim().optional(),
    application_number: z.string().trim().optional(),
    patent_number: z.string().trim().optional(),
    filingDate: z.coerce.date().optional(),
    filing_date: z.coerce.date().optional(),
    grantDate: z.coerce.date().nullable().optional(),
    grant_date: z.coerce.date().nullable().optional(),
    status: z.enum(['applied', 'pending', 'granted', 'rejected']).optional(),
    officialReference: z.string().trim().nullable().optional(),
    official_reference: z.string().trim().nullable().optional(),
    patent_url: z.string().trim().nullable().optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    isPrivate: z.coerce.boolean().optional(),
    is_private: z.coerce.boolean().optional(),
  })
  .refine(data => Object.keys(data).length > 0, { message: 'At least one field must be provided for update' });

// 6. Verification Status Schema (Admin Only)
export const verifyRecordSchema = z.object({
  status: z.enum(['verified', 'rejected', 'pending'], {
    required_error: 'Verification status must be "verified", "rejected", or "pending"',
  }),
  remarks: z.string().trim().max(1000).optional(),
});
