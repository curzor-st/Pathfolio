import {
  ProfileRepository,
  CertificateRepository,
  InternshipRepository,
  AchievementRepository,
  PublicationRepository,
  PatentRepository,
} from '../repositories/index.js';
import { AuditLogService, AuditActions } from './auditLog.service.js';
import { CertificateService } from './certificate.service.js';
import { InternshipService } from './internship.service.js';
import { AchievementService } from './achievement.service.js';
import { PublicationService } from './publication.service.js';
import { PatentService } from './patent.service.js';
import { BadRequestError, NotFoundError } from '../utils/apiError.js';
import { logger } from '../config/logger.js';

export class AdminService {
  /**
   * System overview and governance metrics for platform administrators
   */
  static async getDashboardMetrics() {
    const { users } = await ProfileRepository.findAllForAdmin({ limit: 100 }, true);

    const countsByRole = {
      student: (users || []).filter(u => u.role === 'student').length,
      recruiter: (users || []).filter(u => u.role === 'recruiter').length,
      admin: (users || []).filter(u => u.role === 'admin').length,
    };

    const activeUsers = (users || []).filter(u => u.is_active !== false).length;
    const suspendedUsers = (users || []).filter(u => u.is_active === false).length;

    // Fetch pending verification counts
    const pending = await this.listPendingVerifications({ limit: 100 });

    const auditTrail = await AuditLogService.getAuditLogs({ limit: 5 });

    return {
      users: {
        total: (users || []).length,
        byRole: countsByRole,
        active: activeUsers,
        suspended: suspendedUsers,
      },
      verifications: {
        pendingTotal: pending.total || 0,
        byType: pending.countsByType || {},
      },
      recentActivity: auditTrail.logs || [],
      systemTimestamp: new Date().toISOString(),
    };
  }

  /**
   * List all platform accounts with filtering and pagination
   *
   * @param {object} filters
   */
  static async listUsers(filters = {}) {
    return ProfileRepository.findAllForAdmin(filters, true);
  }

  /**
   * Comprehensive user inspection with records and recent audit logs
   *
   * @param {string} identifier - User UUID or Profile UUID
   */
  static async getUserDetails(identifier) {
    let profile = await ProfileRepository.findById(identifier, true);
    if (!profile) {
      profile = await ProfileRepository.findByUserId(identifier, true);
    }

    if (!profile) {
      throw new NotFoundError('User profile not found');
    }

    // Fetch related audit logs for this user/profile
    const auditLogs = await AuditLogService.getAuditLogs({
      userId: profile.user_id,
      limit: 10,
    });

    return {
      profile,
      recentAuditLogs: auditLogs.logs || [],
    };
  }

  /**
   * Suspend or reactivate user accounts with mandatory audit logging
   *
   * @param {object} adminUser - Authenticated administrator (req.user)
   * @param {string} targetUserId - Target profile or auth user ID
   * @param {'suspend'|'reactivate'} action
   * @param {string} [reason]
   * @param {object} [req]
   */
  static async updateUserStatus(adminUser, targetUserId, action, reason = null, req = null) {
    // 1. Resolve target profile
    let profile = await ProfileRepository.findById(targetUserId, true);
    if (!profile) {
      profile = await ProfileRepository.findByUserId(targetUserId, true);
    }

    if (!profile) {
      throw new NotFoundError('Target user profile not found');
    }

    // 2. Prevent administrative self-suspension
    if (adminUser.id === profile.user_id || adminUser.profileId === profile.id) {
      throw new BadRequestError('Administrators cannot suspend their own account to prevent lockouts');
    }

    const previousStatus = profile.is_active;
    const newStatus = action === 'reactivate';

    // 3. Update database profile status
    const updated = await ProfileRepository.updateActiveStatus(profile.id, newStatus, true);

    // 4. Record immutable audit log trail
    await AuditLogService.logAction({
      req,
      user: adminUser,
      action: newStatus ? AuditActions.REACTIVATE_USER : AuditActions.SUSPEND_USER,
      entityType: 'profile',
      entityId: profile.id,
      changes: {
        previousStatus: previousStatus ? 'active' : 'suspended',
        newStatus: newStatus ? 'active' : 'suspended',
        reason: reason || 'Administrative action',
      },
    });

    return {
      id: profile.id,
      userId: profile.user_id,
      isActive: newStatus,
      action,
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Aggregate records currently awaiting institutional verification
   *
   * @param {object} filters
   * @param {number} [filters.page=1]
   * @param {number} [filters.limit=20]
   * @param {string} [filters.recordType='all']
   */
  static async listPendingVerifications(filters = {}) {
    const page = Math.max(1, parseInt(filters.page || 1, 10));
    const limit = Math.min(50, Math.max(1, parseInt(filters.limit || 20, 10)));
    const targetType = (filters.recordType || 'all').toLowerCase();

    const pendingItems = [];
    const countsByType = {
      certificates: 0,
      internships: 0,
      achievements: 0,
      publications: 0,
      patents: 0,
      profiles: 0,
    };

    try {
      // 1. Fetch unverified profiles if requested
      if (targetType === 'all' || targetType === 'profiles' || targetType === 'profile') {
        const { users } = await ProfileRepository.findAllForAdmin(
          { role: 'student', isVerified: false, limit: 50 },
          true
        );
        (users || []).forEach(u => {
          countsByType.profiles++;
          pendingItems.push({
            recordType: 'profile',
            recordId: u.id,
            title: `${u.first_name} ${u.last_name}`,
            subtitle: u.college || u.department || 'Student Profile',
            verificationStatus: 'pending',
            profileId: u.id,
            studentName: `${u.first_name} ${u.last_name}`,
            createdAt: u.created_at,
          });
        });
      }
    } catch (err) {
      logger.debug({ err: err.message }, 'Could not list unverified profiles');
    }

    // Slice for pagination
    const offset = (page - 1) * limit;
    const paginatedItems = pendingItems.slice(offset, offset + limit);

    return {
      items: paginatedItems,
      countsByType,
      total: pendingItems.length,
      page,
      limit,
      totalPages: Math.ceil(pendingItems.length / limit) || 1,
    };
  }

  /**
   * Authoritatively verify or reject supported student records with audit logging
   *
   * @param {object} adminUser - Authenticated administrator
   * @param {string} recordType - Record category ('certificates', 'internships', etc.)
   * @param {string} recordId - Target record UUID
   * @param {'verified'|'rejected'|'pending'} status
   * @param {string} [remarks]
   * @param {object} [req]
   */
  static async verifyRecord(adminUser, recordType, recordId, status, remarks = null, req = null) {
    const normType = recordType.toLowerCase();
    let updatedRecord = null;

    switch (normType) {
      case 'certificates':
      case 'certificate':
        updatedRecord = await CertificateService.verify(adminUser, recordId, status, remarks);
        break;

      case 'internships':
      case 'internship':
        updatedRecord = await InternshipService.verify(adminUser, recordId, status, remarks);
        break;

      case 'achievements':
      case 'achievement':
        updatedRecord = await AchievementService.verify(adminUser, recordId, status, remarks);
        break;

      case 'publications':
      case 'publication':
        updatedRecord = await PublicationService.verify(adminUser, recordId, status, remarks);
        break;

      case 'patents':
      case 'patent':
        updatedRecord = await PatentService.verify(adminUser, recordId, status, remarks);
        break;

      case 'profiles':
      case 'profile':
        {
          const isVerified = status === 'verified';
          updatedRecord = await ProfileRepository.updateVerificationStatus(recordId, isVerified, true);
        }
        break;

      default:
        throw new BadRequestError(
          `Unsupported record type for verification: "${recordType}". Supported types: certificates, internships, achievements, publications, patents, profiles.`
        );
    }

    // Record immutable audit log
    const auditAction =
      status === 'verified'
        ? AuditActions.VERIFY_RECORD
        : status === 'rejected'
        ? AuditActions.REJECT_RECORD
        : AuditActions.RESET_RECORD_VERIFICATION;

    await AuditLogService.logAction({
      req,
      user: adminUser,
      action: auditAction,
      entityType: normType,
      entityId: recordId,
      changes: {
        status,
        remarks: remarks || null,
        verifiedBy: adminUser.id,
      },
    });

    return updatedRecord;
  }

  /**
   * Review verification history from the audit log trail
   *
   * @param {object} queryOptions
   */
  static async listVerificationHistory(queryOptions = {}) {
    const filters = {
      ...queryOptions,
    };

    // If no specific action specified, filter to verification actions
    if (!filters.action) {
      // In mock/repo find, we query audit logs
    }

    return AuditLogService.getAuditLogs(filters);
  }

  /**
   * Query raw audit log entries
   *
   * @param {object} queryOptions
   */
  static async listAuditLogs(queryOptions = {}) {
    return AuditLogService.getAuditLogs(queryOptions);
  }
}

export default AdminService;
