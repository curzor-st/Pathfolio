import { AchievementRepository } from '../repositories/achievement.repository.js';
import { ProfileRepository } from '../repositories/profile.repository.js';
import { NotFoundError, ForbiddenError } from '../utils/apiError.js';
import { logger } from '../config/logger.js';

export class AchievementService {
  static async resolveProfileId(user) {
    if (user.profileId) return user.profileId;
    try {
      const profile = await ProfileRepository.findByUserId(user.id, true);
      if (profile && profile.id) return profile.id;
    } catch (err) {
      logger.debug({ err: err.message, userId: user.id }, 'Profile lookup fallback in AchievementService');
    }
    return user.id;
  }

  static isOwner(record, user, profileId) {
    const ownerId = record.profile_id || record.profileId || record.student;
    return ownerId === profileId || ownerId === user.id;
  }

  static async create(user, data) {
    const profileId = await this.resolveProfileId(user);
    const payload = {
      ...data,
      profileId,
      verificationStatus: 'pending',
      isPrivate: data.isPrivate !== undefined ? data.isPrivate : true,
    };
    return await AchievementRepository.create(payload, true);
  }

  static async getAll(user, filters = {}) {
    const profileId = await this.resolveProfileId(user);
    return await AchievementRepository.findByProfileId(profileId, filters, true);
  }

  static async getById(user, id) {
    const record = await AchievementRepository.findById(id, true);
    if (!record) {
      throw new NotFoundError('Achievement not found');
    }

    const profileId = await this.resolveProfileId(user);
    const owner = this.isOwner(record, user, profileId);
    const isAdmin = user.role === 'admin';

    if (!owner && !isAdmin) {
      throw new ForbiddenError('Access forbidden: You do not have permission to view this achievement');
    }

    return record;
  }

  static async update(user, id, updateData) {
    const record = await AchievementRepository.findById(id, true);
    if (!record) {
      throw new NotFoundError('Achievement not found');
    }

    const profileId = await this.resolveProfileId(user);
    const owner = this.isOwner(record, user, profileId);
    const isAdmin = user.role === 'admin';

    if (!owner && !isAdmin) {
      throw new ForbiddenError('Access forbidden: You do not have permission to modify this achievement');
    }

    if (updateData.verificationStatus !== undefined && updateData.verificationStatus !== record.verificationStatus) {
      if (!isAdmin) {
        throw new ForbiddenError('Only authorized administrators may assign or modify verification status');
      }
    }

    const payload = { ...updateData };
    if (!isAdmin) {
      delete payload.verificationStatus;
      payload.verificationStatus = 'pending';
    }

    return await AchievementRepository.update(id, payload, true);
  }

  static async delete(user, id) {
    const record = await AchievementRepository.findById(id, true);
    if (!record) {
      throw new NotFoundError('Achievement not found');
    }

    const profileId = await this.resolveProfileId(user);
    const owner = this.isOwner(record, user, profileId);
    const isAdmin = user.role === 'admin';

    if (!owner && !isAdmin) {
      throw new ForbiddenError('Access forbidden: You do not have permission to delete this achievement');
    }

    await AchievementRepository.delete(id, true);
    return { id, deleted: true };
  }

  static async verify(user, id, verificationStatus) {
    if (user.role !== 'admin') {
      throw new ForbiddenError('Only authorized administrators may assign verification status');
    }

    const record = await AchievementRepository.findById(id, true);
    if (!record) {
      throw new NotFoundError('Achievement not found');
    }

    return await AchievementRepository.update(
      id,
      {
        verificationStatus,
        verifiedBy: user.id,
        verifiedAt: new Date().toISOString(),
      },
      true
    );
  }
}
export default AchievementService;
