import { CertificateRepository } from '../repositories/certificate.repository.js';
import { ProfileRepository } from '../repositories/profile.repository.js';
import { NotFoundError, ForbiddenError } from '../utils/apiError.js';
import { logger } from '../config/logger.js';

export class CertificateService {
  static async resolveProfileId(user) {
    if (user.profileId) return user.profileId;
    try {
      const profile = await ProfileRepository.findByUserId(user.id, true);
      if (profile && profile.id) return profile.id;
    } catch (err) {
      logger.debug({ err: err.message, userId: user.id }, 'Profile lookup fallback in CertificateService');
    }
    return user.id;
  }

  static isOwner(record, user, profileId) {
    const ownerId = record.profile_id || record.profileId || record.student;
    return ownerId === profileId || ownerId === user.id;
  }

  static async create(user, data) {
    const profileId = await this.resolveProfileId(user);

    // Enforce private by default and lock verification status to pending
    const payload = {
      ...data,
      profileId,
      verificationStatus: 'pending', // Never claim authentic without official verification
      isPrivate: data.isPrivate !== undefined ? data.isPrivate : true,
    };

    return await CertificateRepository.create(payload, true);
  }

  static async getAll(user, filters = {}) {
    const profileId = await this.resolveProfileId(user);
    return await CertificateRepository.findByProfileId(profileId, filters, true);
  }

  static async getById(user, id) {
    const record = await CertificateRepository.findById(id, true);
    if (!record) {
      throw new NotFoundError('Certificate not found');
    }

    const profileId = await this.resolveProfileId(user);
    const owner = this.isOwner(record, user, profileId);
    const isAdmin = user.role === 'admin';

    // Privacy and cross-student access enforcement
    if (!owner && !isAdmin) {
      throw new ForbiddenError('Access forbidden: You do not have permission to view this certificate');
    }

    return record;
  }

  static async update(user, id, updateData) {
    const record = await CertificateRepository.findById(id, true);
    if (!record) {
      throw new NotFoundError('Certificate not found');
    }

    const profileId = await this.resolveProfileId(user);
    const owner = this.isOwner(record, user, profileId);
    const isAdmin = user.role === 'admin';

    if (!owner && !isAdmin) {
      throw new ForbiddenError('Access forbidden: You do not have permission to modify this certificate');
    }

    // Only administrators may change verification status
    if (updateData.verificationStatus !== undefined && updateData.verificationStatus !== record.verificationStatus) {
      if (!isAdmin) {
        throw new ForbiddenError('Only authorized administrators may assign or modify verification status');
      }
    }

    // If student updates their certificate details, reset verification to pending
    const payload = { ...updateData };
    if (!isAdmin) {
      delete payload.verificationStatus;
      payload.verificationStatus = 'pending';
    }

    return await CertificateRepository.update(id, payload, true);
  }

  static async delete(user, id) {
    const record = await CertificateRepository.findById(id, true);
    if (!record) {
      throw new NotFoundError('Certificate not found');
    }

    const profileId = await this.resolveProfileId(user);
    const owner = this.isOwner(record, user, profileId);
    const isAdmin = user.role === 'admin';

    if (!owner && !isAdmin) {
      throw new ForbiddenError('Access forbidden: You do not have permission to delete this certificate');
    }

    await CertificateRepository.delete(id, true);
    return { id, deleted: true };
  }

  static async verify(user, id, verificationStatus, remarks = null) {
    if (user.role !== 'admin') {
      throw new ForbiddenError('Only authorized administrators may assign verification status');
    }

    const record = await CertificateRepository.findById(id, true);
    if (!record) {
      throw new NotFoundError('Certificate not found');
    }

    const updated = await CertificateRepository.update(
      id,
      {
        verificationStatus,
        verificationRemarks: remarks,
        verifiedBy: user.id,
        verifiedAt: new Date().toISOString(),
      },
      true
    );

    return updated;
  }
}
export default CertificateService;
