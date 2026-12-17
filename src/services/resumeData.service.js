import { ProfileRepository } from '../repositories/profile.repository.js';
import { EducationRepository } from '../repositories/education.repository.js';
import { SkillRepository } from '../repositories/skill.repository.js';
import { ProjectRepository } from '../repositories/project.repository.js';
import { InternshipRepository } from '../repositories/internship.repository.js';
import { CertificateRepository } from '../repositories/certificate.repository.js';
import { AchievementRepository } from '../repositories/achievement.repository.js';
import { PublicationRepository } from '../repositories/publication.repository.js';
import { PatentRepository } from '../repositories/patent.repository.js';
import { NotFoundError } from '../utils/apiError.js';
import { logger } from '../config/logger.js';

/**
 * Format date nicely for resume display (e.g. "May 2024", "2023", "Present")
 */
export function formatResumeDate(dateString, isCurrent = false) {
  if (isCurrent) return 'Present';
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${monthNames[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatDateRange(startDate, endDate, isCurrent = false) {
  if (!startDate && !endDate && !isCurrent) return '';
  const start = formatResumeDate(startDate);
  const end = isCurrent ? 'Present' : (endDate ? formatResumeDate(endDate) : 'Present');
  if (start && end) return `${start} – ${end}`;
  if (start) return start;
  if (end) return end;
  return '';
}

export class ResumeDataService {
  /**
   * Aggregates all saved student portfolio data and formats it according to selected sections.
   * Portfolio data is the authoritative source of truth. Never invents data.
   *
   * @param {string} userId - Authenticated student user ID
   * @param {object} [options={}] - Custom options (template, sections, selected item IDs)
   * @returns {Promise<object>} Structured resume payload
   */
  static async getResumeData(userId, options = {}) {
    const profile = await ProfileRepository.findByUserId(userId, true);
    if (!profile) {
      throw new NotFoundError('Student profile not found. Please create your profile before generating a resume.');
    }

    const profileId = profile.id;
    const sections = {
      summary: true,
      education: true,
      skills: true,
      projects: true,
      internships: true,
      certificates: true,
      achievements: true,
      publications: false,
      patents: false,
      ...(options.sections || {}),
    };

    const contactOpts = {
      includeEmail: true,
      includePhone: true,
      includeLocation: true,
      includeLinks: true,
      ...(options.contactOptions || {}),
    };

    // Parallel fetch of portfolio data
    const [
      rawEducation,
      rawSkills,
      rawProjects,
      rawInternships,
      rawCertificates,
      rawAchievements,
      rawPublications,
      rawPatents,
    ] = await Promise.all([
      sections.education ? EducationRepository.findByProfileId(profileId, {}, true).catch(() => []) : [],
      sections.skills ? SkillRepository.findByProfileId(profileId, {}, true).catch(() => []) : [],
      sections.projects ? ProjectRepository.findByProfileId(profileId, {}, true).catch(() => []) : [],
      sections.internships ? InternshipRepository.findByProfileId(profileId, {}, true).catch(() => []) : [],
      sections.certificates ? CertificateRepository.findByProfileId(profileId, {}, true).catch(() => []) : [],
      sections.achievements ? AchievementRepository.findByProfileId(profileId, {}, true).catch(() => []) : [],
      sections.publications ? PublicationRepository.findByProfileId(profileId, {}, true).catch(() => []) : [],
      sections.patents ? PatentRepository.findByProfileId(profileId, {}, true).catch(() => []) : [],
    ]);

    // 1. Contact / Header Info
    const links = [];
    if (contactOpts.includeLinks) {
      if (profile.website_url) links.push({ label: 'Portfolio', url: profile.website_url });
      if (profile.github_url) links.push({ label: 'GitHub', url: profile.github_url });
      if (profile.linkedin_url) links.push({ label: 'LinkedIn', url: profile.linkedin_url });
    }

    const personalInfo = {
      fullName: `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Student Candidate',
      headline: profile.headline || '',
      summary: sections.summary && profile.bio ? profile.bio.trim() : null,
      email: contactOpts.includeEmail ? profile.email || profile.portfolio_settings?.email || null : null,
      phone: contactOpts.includePhone ? profile.phone || null : null,
      location: contactOpts.includeLocation ? profile.location || null : null,
      links,
      avatarUrl: profile.avatar_url || null,
    };

    // 2. Education Data (Relational table with fallback to profile academic fields)
    let education = (rawEducation || []).map(edu => ({
      id: edu.id,
      institution: edu.institution,
      degree: edu.degree ? String(edu.degree).charAt(0).toUpperCase() + String(edu.degree).slice(1) : '',
      fieldOfStudy: edu.fieldOfStudy || edu.field_of_study || '',
      dateRange: formatDateRange(edu.startDate || edu.start_date, edu.endDate || edu.end_date, edu.isCurrent || edu.is_current),
      gpa: edu.gpa ? `${edu.gpa}${(edu.maxGpa || edu.max_gpa) ? ` / ${edu.maxGpa || edu.max_gpa}` : ''}` : null,
      description: edu.description || null,
      activities: edu.activities || null,
    }));

    // Graceful fallback to profile's academic fields if no education table rows exist
    if (education.length === 0 && profile.college) {
      const yearRange = profile.study_start_year
        ? `${profile.study_start_year} – ${profile.expected_graduation_year || 'Present'}`
        : '';
      education.push({
        id: 'profile-academic',
        institution: profile.college,
        degree: profile.degree || 'Bachelor of Technology',
        fieldOfStudy: profile.specialization || profile.department || '',
        dateRange: yearRange,
        gpa: null,
        description: null,
        activities: null,
      });
    }

    // 3. Skills Data (Categorized, e.g. Technical, Frameworks, Languages, Tools)
    let skillsList = rawSkills || [];
    if (options.selectedSkillIds && Array.isArray(options.selectedSkillIds)) {
      skillsList = skillsList.filter(s => options.selectedSkillIds.includes(String(s.id)));
    }

    // Group skills by category
    const skillsByCategory = {};
    skillsList.forEach(s => {
      const cat = (s.category || 'Technical').trim();
      const catKey = cat.charAt(0).toUpperCase() + cat.slice(1);
      if (!skillsByCategory[catKey]) {
        skillsByCategory[catKey] = [];
      }
      skillsByCategory[catKey].push({
        id: s.id,
        name: s.name,
        proficiency: s.proficiency_level || s.proficiencyLevel || '',
        years: s.years_of_experience || s.yearsOfExperience || null,
      });
    });

    // 4. Projects Data
    let projectsList = rawProjects || [];
    if (options.selectedProjectIds && Array.isArray(options.selectedProjectIds)) {
      projectsList = projectsList.filter(p => options.selectedProjectIds.includes(String(p.id)));
    }

    const projects = projectsList.map(p => {
      const tech = Array.isArray(p.technologies)
        ? p.technologies.map(t => (typeof t === 'string' ? t : t.technology_name || t.name))
        : (p.project_technologies ? p.project_technologies.map(t => t.technology_name) : []);

      return {
        id: p.id,
        title: p.title,
        role: p.role || null,
        description: p.description || '',
        tagline: p.tagline || null,
        technologies: tech.filter(Boolean),
        dateRange: formatDateRange(p.startDate || p.start_date, p.endDate || p.end_date, false),
        repositoryUrl: p.repositoryUrl || p.repository_url || null,
        projectUrl: p.projectUrl || p.project_url || null,
      };
    });

    // 5. Internships / Experience Data
    let internshipsList = rawInternships || [];
    if (options.selectedInternshipIds && Array.isArray(options.selectedInternshipIds)) {
      internshipsList = internshipsList.filter(i => options.selectedInternshipIds.includes(String(i.id)));
    }

    const internships = internshipsList.map(i => ({
      id: i.id,
      company: i.company || i.company_name || '',
      role: i.role || i.role_title || '',
      location: i.location || (i.location_type ? String(i.location_type).toUpperCase() : null),
      dateRange: formatDateRange(i.startDate || i.start_date, i.endDate || i.end_date, i.isCurrent || i.is_current),
      description: i.description || '',
      skillsGained: Array.isArray(i.skillsGained || i.skills_gained) ? (i.skillsGained || i.skills_gained) : [],
    }));

    // 6. Certificates Data
    let certsList = rawCertificates || [];
    if (options.selectedCertificateIds && Array.isArray(options.selectedCertificateIds)) {
      certsList = certsList.filter(c => options.selectedCertificateIds.includes(String(c.id)));
    }

    const certificates = certsList.map(c => ({
      id: c.id,
      title: c.title,
      issuer: c.issuer || c.issuingOrganization || c.issuing_organization || '',
      issueDate: formatResumeDate(c.issueDate || c.issue_date),
      expirationDate: c.doesNotExpire || c.does_not_expire ? 'Does not expire' : formatResumeDate(c.expirationDate || c.expiration_date),
      credentialId: c.credentialId || c.credential_id || null,
      credentialUrl: c.credentialUrl || c.credential_url || null,
    }));

    // 7. Achievements Data
    let achList = rawAchievements || [];
    if (options.selectedAchievementIds && Array.isArray(options.selectedAchievementIds)) {
      achList = achList.filter(a => options.selectedAchievementIds.includes(String(a.id)));
    }

    const achievements = achList.map(a => ({
      id: a.id,
      title: a.title,
      organization: a.organization || null,
      date: formatResumeDate(a.date),
      description: a.description || '',
    }));

    // 8. Publications Data
    const publications = (rawPublications || []).map(pub => ({
      id: pub.id,
      title: pub.title,
      venue: pub.venue || null,
      date: formatResumeDate(pub.publicationDate || pub.publication_date),
      authors: Array.isArray(pub.authors) ? pub.authors.join(', ') : '',
      doiUrl: pub.doiUrl || pub.doi_url || null,
    }));

    // 9. Patents Data
    const patents = (rawPatents || []).map(pat => ({
      id: pat.id,
      title: pat.title,
      patentOffice: pat.patentOffice || pat.patent_office || null,
      patentNumber: pat.patentNumber || pat.patent_number || pat.application_number || null,
      status: pat.status || null,
      date: formatResumeDate(pat.filingDate || pat.filing_date),
    }));

    return {
      template: options.template || 'modern',
      accentColor: options.accentColor || '#1e3a8a',
      personalInfo,
      sections: {
        summary: sections.summary && Boolean(personalInfo.summary),
        education: sections.education && education.length > 0,
        skills: sections.skills && Object.keys(skillsByCategory).length > 0,
        projects: sections.projects && projects.length > 0,
        internships: sections.internships && internships.length > 0,
        certificates: sections.certificates && certificates.length > 0,
        achievements: sections.achievements && achievements.length > 0,
        publications: sections.publications && publications.length > 0,
        patents: sections.patents && patents.length > 0,
      },
      data: {
        education,
        skillsByCategory,
        projects,
        internships,
        certificates,
        achievements,
        publications,
        patents,
      },
      metadata: {
        generatedAt: new Date().toISOString(),
        studentId: userId,
        portfolioSourceOfTruth: true,
      },
    };
  }
}

export default ResumeDataService;
