import { ProfileRepository } from '../repositories/profile.repository.js';
import { NotFoundError, ConflictError, ForbiddenError } from '../utils/apiError.js';
import { logger } from '../config/logger.js';

export class ProfileService {
  /**
   * Get full profile and portfolio settings for the current user
   * @param {string} userId
   */
  static async getMyProfile(userId) {
    const profile = await ProfileRepository.findByUserId(userId, true);
    if (!profile) {
      throw new NotFoundError('User profile not found');
    }
    return profile;
  }

  /**
   * Update student profile with explicit writable fields and uniqueness checks
   * @param {string} userId
   * @param {object} updateData
   */
  static async updateMyProfile(userId, updateData) {
    const profile = await ProfileRepository.findByUserId(userId, true);
    if (!profile) {
      throw new NotFoundError('User profile not found');
    }

    // 1. Check unique username conflict if username is being changed
    if (updateData.username && updateData.username !== profile.username) {
      const isTaken = await ProfileRepository.isUsernameTaken(updateData.username, userId, true);
      if (isTaken) {
        throw new ConflictError(`Username '${updateData.username}' is already in use`);
      }
    }

    // 2. Explicit writable field mapping to prevent mass assignment
    const writableFields = {
      first_name: updateData.firstName,
      last_name: updateData.lastName,
      username: updateData.username,
      headline: updateData.headline,
      bio: updateData.bio,
      avatar_url: updateData.avatarUrl,
      college: updateData.college,
      department: updateData.department,
      degree: updateData.degree,
      specialization: updateData.specialization,
      study_start_year: updateData.studyStartYear,
      expected_graduation_year: updateData.expectedGraduationYear,
      career_interests: updateData.careerInterests,
      phone: updateData.phone,
      location: updateData.location,
      website_url: updateData.websiteUrl,
      linkedin_url: updateData.linkedinUrl,
      github_url: updateData.githubUrl,
    };

    // Filter out undefined fields to only update provided attributes
    const cleanUpdates = Object.fromEntries(
      Object.entries(writableFields).filter(([_, val]) => val !== undefined)
    );

    const updatedProfile = await ProfileRepository.updateByUserId(userId, cleanUpdates, true);

    // If username updated and slug was empty, synchronize default slug
    const settings = updatedProfile.portfolio_settings?.[0] || updatedProfile.portfolio_settings;
    if (cleanUpdates.username && (!settings || !settings.custom_slug)) {
      try {
        await ProfileRepository.updateSettings(
          updatedProfile.id,
          { custom_slug: cleanUpdates.username },
          true
        );
      } catch (err) {
        logger.debug({ err: err.message }, 'Non-fatal slug auto-sync failure');
      }
    }

    logger.info({ userId, profileId: profile.id }, 'Profile updated successfully');
    return updatedProfile;
  }

  /**
   * Get public profile by username or custom slug with privacy filters applied
   * @param {string} identifier (username or custom slug)
   * @param {object} [requestingUser]
   */
  static async getPublicProfileByUsername(identifier, requestingUser = null) {
    const profile = await ProfileRepository.findByUsernameOrSlug(identifier, true);

    if (!profile || profile.is_active === false) {
      throw new NotFoundError(`Profile with username '${identifier}' was not found`);
    }

    const settings = Array.isArray(profile.portfolio_settings)
      ? profile.portfolio_settings[0] || {}
      : profile.portfolio_settings || {};

    const isOwner = requestingUser && requestingUser.id === profile.user_id;
    const isAdmin = requestingUser && requestingUser.role === 'admin';

    // Enforce privacy visibility
    if (settings.visibility === 'private' && !isOwner && !isAdmin) {
      throw new ForbiddenError('This student portfolio is private');
    }

    // Explicit public field selection: Never leak user_id, auth credentials, or private contact details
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
      isVerified: profile.is_verified,
      academic: {
        college: profile.college || null,
        department: profile.department || null,
        degree: profile.degree || null,
        specialization: profile.specialization || null,
        studyStartYear: profile.study_start_year || null,
        expectedGraduationYear: profile.expected_graduation_year || null,
        careerInterests: profile.career_interests || null,
      },
      links: {
        websiteUrl: profile.website_url || null,
        linkedinUrl: profile.linkedin_url || null,
        githubUrl: profile.github_url || null,
      },
      contact: {
        // Privacy Guard: only visible if permitted by student settings or requested by owner/admin
        phone: (settings.show_phone || isOwner || isAdmin) ? (profile.phone || null) : null,
        allowRecruiterContact: settings.allow_recruiter_contact ?? true,
      },
      portfolio: {
        visibility: settings.visibility || 'public',
        slug: settings.custom_slug || profile.username || null,
        theme: settings.theme || 'modern-dark',
        showGpa: settings.show_gpa ?? false,
        showResume: settings.show_resume ?? true,
      },
    };
  }

  /**
   * Update student's portfolio and privacy settings
   * @param {string} userId
   * @param {object} settingsData
   */
  static async updateMySettings(userId, settingsData) {
    const profile = await ProfileRepository.findByUserId(userId, true);
    if (!profile) {
      throw new NotFoundError('User profile not found');
    }

    // Check slug conflict if updating custom_slug
    if (settingsData.customSlug) {
      const isTaken = await ProfileRepository.isSlugTaken(settingsData.customSlug, profile.id, true);
      if (isTaken) {
        throw new ConflictError(`Custom URL slug '${settingsData.customSlug}' is already in use`);
      }
    }

    const updates = {};
    if (settingsData.visibility !== undefined) updates.visibility = settingsData.visibility;
    if (settingsData.customSlug !== undefined) updates.custom_slug = settingsData.customSlug;
    if (settingsData.showEmail !== undefined) updates.show_email = settingsData.showEmail;
    if (settingsData.showPhone !== undefined) updates.show_phone = settingsData.showPhone;
    if (settingsData.showGpa !== undefined) updates.show_gpa = settingsData.showGpa;
    if (settingsData.showResume !== undefined) updates.show_resume = settingsData.showResume;
    if (settingsData.allowRecruiterContact !== undefined) updates.allow_recruiter_contact = settingsData.allowRecruiterContact;
    if (settingsData.theme !== undefined) updates.theme = settingsData.theme;

    const updatedSettings = await ProfileRepository.updateSettings(profile.id, updates, true);
    logger.info({ userId, profileId: profile.id }, 'Portfolio settings updated successfully');

    return updatedSettings;
  }
}
