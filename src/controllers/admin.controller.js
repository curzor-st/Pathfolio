import { AdminService } from '../services/admin.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class AdminController {
  /**
   * GET /api/v1/admin/dashboard
   * System overview, verification counts, and account metrics
   */
  static async getDashboard(req, res, next) {
    try {
      const metrics = await AdminService.getDashboardMetrics();

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Admin dashboard metrics retrieved successfully',
        data: metrics,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/admin/users
   * Paginated list of registered platform user profiles
   */
  static async listUsers(req, res, next) {
    try {
      const result = await AdminService.listUsers(req.query);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'User profiles retrieved successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/admin/users/:id
   * Detailed user inspection and associated audit logs
   */
  static async getUserDetails(req, res, next) {
    try {
      const details = await AdminService.getUserDetails(req.params.id);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'User details retrieved successfully',
        data: details,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * PATCH /api/v1/admin/users/:id/status
   * Suspend or reactivate user account with mandatory audit logging
   */
  static async updateUserStatus(req, res, next) {
    try {
      const result = await AdminService.updateUserStatus(
        req.user,
        req.params.id,
        req.body.action,
        req.body.reason,
        req
      );

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: `User account successfully ${req.body.action === 'suspend' ? 'suspended' : 'reactivated'}`,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/admin/verifications/pending
   * Query records awaiting institutional verification
   */
  static async listPendingVerifications(req, res, next) {
    try {
      const pending = await AdminService.listPendingVerifications(req.query);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Pending verifications retrieved successfully',
        data: pending,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * PATCH /api/v1/admin/verifications/:recordType/:recordId
   * Authoritatively verify or reject supported student records
   */
  static async verifyRecord(req, res, next) {
    try {
      const updated = await AdminService.verifyRecord(
        req.user,
        req.params.recordType,
        req.params.recordId,
        req.body.status,
        req.body.remarks,
        req
      );

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: `Record verification status updated to "${req.body.status}"`,
        data: updated,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/admin/verifications/history
   * Verification history audit trail
   */
  static async listVerificationHistory(req, res, next) {
    try {
      const history = await AdminService.listVerificationHistory(req.query);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Verification history retrieved successfully',
        data: history,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/admin/audit-logs
   * Immutable system and administrative audit log trail
   */
  static async listAuditLogs(req, res, next) {
    try {
      const logs = await AdminService.listAuditLogs(req.query);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Audit log trail retrieved successfully',
        data: logs,
      });
    } catch (error) {
      return next(error);
    }
  }
}

export default AdminController;
