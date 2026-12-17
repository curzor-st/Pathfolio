import {
  ProfileRepository,
  SkillRepository,
  ProjectRepository,
  CertificateRepository,
  InternshipRepository,
  AchievementRepository,
  PublicationRepository,
  PatentRepository,
  EducationRepository,
} from '../repositories/index.js';
import { NotFoundError, ForbiddenError } from '../utils/apiError.js';
import { logger } from '../config/logger.js';

export class RecruiterService {
  /**
   * Search public student candidates with multi-faceted filtering, pagination, and privacy guards
   *
   * @param {object} queryFilters
   */
  static async searchStudents(queryFilters = {}) {
    // 1. Query public, active student profiles
    const { students, total, page, limit, totalPages } =
      await ProfileRepository.searchPublicStudents(queryFilters, true);

    // 2. Hydrate each student with skills and projects for filtering & rich display
    const enrichedCandidates = await Promise.all(
      (students || []).map(async (student) => {
        const settings = Array.isArray(student.portfolio_settings)
          ? student.portfolio_settings[0] || {}
          : student.portfolio_settings || {};

        let skills = [];
        let projects = [];

        try {
          skills = await SkillRepository.findByProfileId(student.id, {}, true);
        } catch (err) {
          logger.debug({ err: err.message, studentId: student.id }, 'Could not fetch student skills');
        }

        try {
          projects = await ProjectRepository.findByProfileId(student.id, { isPrivate: false }, true);
        } catch (err) {
          logger.debug({ err: err.message, studentId: student.id }, 'Could not fetch student projects');
        }

        const allowContact = settings.allow_recruiter_contact !== false;
        const showEmail = Boolean(settings.show_email && allowContact);
        const showPhone = Boolean(settings.show_phone && allowContact);

        return {
          id: student.id,
          username: student.username || settings.custom_slug || null,
          fullName: `${student.first_name || ''} ${student.last_name || ''}`.trim() || 'Student Candidate',
          firstName: student.first_name,
          lastName: student.last_name,
          headline: student.headline || null,
          bio: student.bio || null,
          avatarUrl: student.avatar_url || null,
          location: student.location || null,
          isVerified: student.is_verified || false,
          academic: {
            college: student.college || null,
            department: student.department || null,
            degree: student.degree || null,
            specialization: student.specialization || null,
            studyStartYear: student.study_start_year || null,
            expectedGraduationYear: student.expected_graduation_year || null,
            careerInterests: student.career_interests || null,
          },
          contact: {
            // Strict Privacy Masking: Never leak private emails or numbers to recruiters
            email: showEmail ? (student.email || null) : null,
            phone: showPhone ? (student.phone || null) : null,
            allowRecruiterContact: allowContact,
          },
          links: {
            github: student.github_url || null,
            linkedin: student.linkedin_url || null,
            website: student.website_url || null,
          },
          skills: (skills || []).map(s => ({
            id: s.id,
            name: s.name,
            category: s.category,
            proficiencyLevel: s.proficiency_level,
          })),
          projectsCount: (projects || []).length,
          featuredProjects: (projects || []).slice(0, 3).map(p => ({
            id: p.id,
            title: p.title,
            technologies: p.technologies || [],
          })),
        };
      })
    );

    // 3. Post-query filter for skill names & project keywords if specified
    let filteredCandidates = enrichedCandidates;

    if (queryFilters.skills) {
      const targetSkills = queryFilters.skills
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);

      if (targetSkills.length > 0) {
        filteredCandidates = filteredCandidates.filter(c => {
          const studentSkillNames = (c.skills || []).map(s => s.name.toLowerCase());
          return targetSkills.some(ts => studentSkillNames.some(sn => sn.includes(ts)));
        });
      }
    }

    if (queryFilters.projects) {
      const projectKeyword = queryFilters.projects.trim().toLowerCase();
      filteredCandidates = filteredCandidates.filter(c => {
        return (c.featuredProjects || []).some(
          p =>
            p.title.toLowerCase().includes(projectKeyword) ||
            (p.technologies || []).some(t => t.toLowerCase().includes(projectKeyword))
        );
      });
    }

    return {
      candidates: filteredCandidates,
      pagination: {
        page,
        limit,
        total: queryFilters.skills || queryFilters.projects ? filteredCandidates.length : total,
        totalPages: Math.ceil((queryFilters.skills || queryFilters.projects ? filteredCandidates.length : total) / limit) || 1,
      },
    };
  }

  /**
   * View single student's complete public portfolio with strict privacy guards
   *
   * @param {string} identifier - Profile UUID or unique username
   */
  static async getStudentPortfolio(identifier) {
    let profile = null;

    // Check if UUID
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
    if (isUuid) {
      profile = await ProfileRepository.findById(identifier, true);
    }
    if (!profile) {
      profile = await ProfileRepository.findByUsernameOrSlug(identifier, true);
    }

    if (!profile) {
      throw new NotFoundError('Student candidate profile not found');
    }

    if (profile.role !== 'student' || profile.is_active === false) {
      throw new NotFoundError('Student profile is unavailable');
    }

    const settings = Array.isArray(profile.portfolio_settings)
      ? profile.portfolio_settings[0] || {}
      : profile.portfolio_settings || {};

    // Privacy Guard: Recruiters may NEVER view private student profiles
    if (settings.visibility === 'private') {
      throw new ForbiddenError('This student portfolio is private');
    }

    // Hydrate public-only components
    const [
      skills,
      projects,
      certificates,
      internships,
      achievements,
      publications,
      patents,
      education,
    ] = await Promise.all([
      SkillRepository.findByProfileId(profile.id, {}, true).catch(() => []),
      ProjectRepository.findByProfileId(profile.id, { isPrivate: false }, true).catch(() => []),
      CertificateRepository.findByProfileId(profile.id, { isPrivate: false }, true).catch(() => []),
      InternshipRepository.findByProfileId(profile.id, { isPrivate: false }, true).catch(() => []),
      AchievementRepository.findByProfileId(profile.id, { isPrivate: false }, true).catch(() => []),
      PublicationRepository.findByProfileId(profile.id, { isPrivate: false }, true).catch(() => []),
      PatentRepository.findByProfileId(profile.id, { isPrivate: false }, true).catch(() => []),
      EducationRepository.findByProfileId(profile.id, {}, true).catch(() => []),
    ]);

    const allowContact = settings.allow_recruiter_contact !== false;
    const showEmail = Boolean(settings.show_email && allowContact);
    const showPhone = Boolean(settings.show_phone && allowContact);

    return {
      id: profile.id,
      username: profile.username || settings.custom_slug || null,
      fullName: `${profile.first_name || ''} ${profile.last_name || ''}`.trim(),
      firstName: profile.first_name,
      lastName: profile.last_name,
      headline: profile.headline || null,
      bio: profile.bio || null,
      avatarUrl: profile.avatar_url || null,
      location: profile.location || null,
      isVerified: profile.is_verified || false,
      academic: {
        college: profile.college || null,
        department: profile.department || null,
        degree: profile.degree || null,
        specialization: profile.specialization || null,
        studyStartYear: profile.study_start_year || null,
        expectedGraduationYear: profile.expected_graduation_year || null,
        careerInterests: profile.career_interests || null,
      },
      contact: {
        email: showEmail ? (profile.email || null) : null,
        phone: showPhone ? (profile.phone || null) : null,
        allowRecruiterContact: allowContact,
      },
      links: {
        github: profile.github_url || null,
        linkedin: profile.linkedin_url || null,
        website: profile.website_url || null,
      },
      education,
      skills,
      projects,
      certificates,
      internships,
      achievements,
      publications,
      patents,
    };
  }

  /**
   * Recruiter dashboard metrics
   */
  static async getDashboardStats() {
    const { total } = await ProfileRepository.searchPublicStudents({ limit: 1 }, true);

    return {
      totalPublicCandidates: total,
      timestamp: new Date().toISOString(),
    };
  }
}

export default RecruiterService;
