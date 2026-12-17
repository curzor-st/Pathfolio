import { DashboardService } from '../services/dashboard.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';
import { BadRequestError } from '../utils/apiError.js';

export class DashboardController {
  static async getSummary(req, res, next) {
    try {
      const data = await DashboardService.getSummary(req.user);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Dashboard summary retrieved',
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async search(req, res, next) {
    try {
      const q = req.query.q || '';
      const data = await DashboardService.globalSearch(req.user, q);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Search results retrieved',
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async markNotificationsRead(req, res, next) {
    try {
      const data = await DashboardService.markNotificationsRead(req.user);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Notifications marked as read',
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async submitContact(req, res, next) {
    try {
      const { senderName, senderEmail, subject, message } = req.body || {};
      if (!senderName?.trim() || !senderEmail?.trim() || !subject?.trim() || !message?.trim()) {
        throw new BadRequestError('senderName, senderEmail, subject, and message are required');
      }
      const data = await DashboardService.submitContactMessage(req.user, {
        senderName,
        senderEmail,
        subject,
        message,
      });
      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Message sent successfully',
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async updateTheme(req, res, next) {
    try {
      const data = await DashboardService.updateThemePreference(req.user, req.body?.theme);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Theme preference updated',
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async logClientActivity(req, res, next) {
    try {
      const { action, entityType, entityId, title } = req.body || {};
      if (!title) {
        throw new BadRequestError('Activity title is required');
      }
      await DashboardService.logActivity(req.user.id, action || 'updated', entityType || 'project', entityId, title);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Activity logged',
      });
    } catch (error) {
      return next(error);
    }
  }
}

