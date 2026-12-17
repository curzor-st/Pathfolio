import { AuditLogRepository } from '../repositories/auditLog.repository.js';
import { logger } from '../config/logger.js';

export const AuditActions = Object.freeze({
  SUSPEND_USER: 'SUSPEND_USER',
  REACTIVATE_USER: 'REACTIVATE_USER',
  VERIFY_RECORD: 'VERIFY_RECORD',
  REJECT_RECORD: 'REJECT_RECORD',
  RESET_RECORD_VERIFICATION: 'RESET_RECORD_VERIFICATION',
  VERIFY_PROFILE: 'VERIFY_PROFILE',
  UNVERIFY_PROFILE: 'UNVERIFY_PROFILE',
});

export class AuditLogService {
  /**
   * Record an administrative audit log entry
   *
   * @param {object} params
   * @param {object} [params.req] - Express request object for IP and User-Agent extraction
   * @param {object} [params.user] - Requesting administrator identity (req.user)
   * @param {string} params.action - Audit action constant
   * @param {string} params.entityType - Target entity type ('profile', 'certificate', etc.)
   * @param {string} params.entityId - Target entity identifier
   * @param {object} [params.changes] - Payload describing state change
   */
  static async logAction({ req = null, user = null, action, entityType, entityId, changes = null }) {
    try {
      const ipAddress = req
        ? (req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || req.socket?.remoteAddress || null)
        : null;

      const userAgent = req?.headers?.['user-agent'] || null;
      const userId = user?.id || (req?.user?.id) || null;

      const entry = await AuditLogRepository.create({
        userId,
        action,
        entityType,
        entityId,
        ipAddress,
        userAgent,
        changes,
      });

      return entry;
    } catch (err) {
      logger.error({ err: err.message, action, entityType, entityId }, 'Failed to record audit log');
      // Do not crash primary administrative operation if audit logging fails
      return null;
    }
  }

  /**
   * Retrieve audit logs with pagination and filters
   *
   * @param {object} queryOptions
   */
  static async getAuditLogs(queryOptions = {}) {
    return AuditLogRepository.find(queryOptions);
  }
}

export default AuditLogService;
