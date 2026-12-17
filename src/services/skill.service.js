import { SkillRepository } from '../repositories/skill.repository.js';
import { ProfileRepository } from '../repositories/profile.repository.js';
import { NotFoundError, ForbiddenError, ConflictError } from '../utils/apiError.js';
import { logger } from '../config/logger.js';

export class SkillService {
  /**
   * Helper to resolve profileId for authenticated user
   * @param {object} user
   */
  static async resolveProfileId(user) {
    if (user.profileId) return user.profileId;

    try {
      const profile = await ProfileRepository.findByUserId(user.id, true);
      if (profile && profile.id) return profile.id;
    } catch (err) {
      logger.debug({ err: err.message, userId: user.id }, 'Profile lookup fallback in SkillService');
    }

    return user.id;
  }

  /**
   * Check if the authenticated user owns this skill
   * @param {object} skill
   * @param {object} user
   * @param {string} profileId
   */
  static isOwner(skill, user, profileId) {
    const ownerId = skill.profile_id || skill.profileId || skill.student;
    return ownerId === profileId || ownerId === user.id;
  }

  /**
   * Create a new skill for the authenticated student
   * @param {object} user
   * @param {object} skillData
   */
  static async createSkill(user, skillData) {
    const profileId = await this.resolveProfileId(user);

    // Check for duplicate skill name for this student
    const existing = await SkillRepository.findByNameAndProfile(profileId, skillData.name, true);
    if (existing) {
      throw new ConflictError(`Skill '${skillData.name}' already exists in your portfolio`);
    }

    const payload = {
      profileId,
      name: skillData.name,
      category: skillData.category,
      proficiencyLevel: skillData.proficiencyLevel || 'intermediate',
      yearsOfExperience: skillData.yearsOfExperience !== undefined ? skillData.yearsOfExperience : null,
      ...(skillData.proficiencyScore !== undefined ? { proficiencyScore: skillData.proficiencyScore } : {}),
    };

    const newSkill = await SkillRepository.create(payload, true);
    return newSkill;
  }

  /**
   * Get all skills for the authenticated student
   * @param {object} user
   * @param {object} [filters={}]
   */
  static async getStudentSkills(user, filters = {}) {
    const profileId = await this.resolveProfileId(user);
    const skills = await SkillRepository.findByProfileId(profileId, filters, true);
    return skills;
  }

  /**
   * Get single skill by ID with ownership verification
   * @param {object} user
   * @param {string} skillId
   */
  static async getSkillById(user, skillId) {
    const skill = await SkillRepository.findById(skillId, true);
    if (!skill) {
      throw new NotFoundError('Skill not found');
    }

    const profileId = await this.resolveProfileId(user);
    if (!this.isOwner(skill, user, profileId)) {
      throw new ForbiddenError('Access forbidden: You do not have permission to view this skill');
    }

    return skill;
  }

  /**
   * Update an existing skill with ownership verification and duplicate name prevention
   * @param {object} user
   * @param {string} skillId
   * @param {object} updateData
   */
  static async updateSkill(user, skillId, updateData) {
    const skill = await SkillRepository.findById(skillId, true);
    if (!skill) {
      throw new NotFoundError('Skill not found');
    }

    const profileId = await this.resolveProfileId(user);
    if (!this.isOwner(skill, user, profileId)) {
      throw new ForbiddenError('Access forbidden: You do not have permission to modify this skill');
    }

    // Check if new name conflicts with another skill owned by the student
    if (updateData.name && updateData.name.trim().toLowerCase() !== skill.name.toLowerCase()) {
      const duplicate = await SkillRepository.findByNameAndProfile(profileId, updateData.name, true);
      if (duplicate && duplicate.id !== skillId) {
        throw new ConflictError(`Skill '${updateData.name}' already exists in your portfolio`);
      }
    }

    const updated = await SkillRepository.update(skillId, updateData, true);
    return updated;
  }

  /**
   * Delete skill with ownership verification
   * @param {object} user
   * @param {string} skillId
   */
  static async deleteSkill(user, skillId) {
    const skill = await SkillRepository.findById(skillId, true);
    if (!skill) {
      throw new NotFoundError('Skill not found');
    }

    const profileId = await this.resolveProfileId(user);
    if (!this.isOwner(skill, user, profileId)) {
      throw new ForbiddenError('Access forbidden: You do not have permission to delete this skill');
    }

    await SkillRepository.delete(skillId, true);
    return { id: skillId, deleted: true };
  }
}
export default SkillService;
