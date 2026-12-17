import { AchievementService } from '../services/achievement.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class AchievementController {
  static async create(req, res, next) {
    try {
      const record = await AchievementService.create(req.user, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Achievement added successfully and pending verification',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getAll(req, res, next) {
    try {
      const records = await AchievementService.getAll(req.user, req.query);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Achievements retrieved successfully',
        data: records,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getById(req, res, next) {
    try {
      const record = await AchievementService.getById(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Achievement retrieved successfully',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async update(req, res, next) {
    try {
      const updated = await AchievementService.update(req.user, req.params.id, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Achievement updated successfully',
        data: updated,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async delete(req, res, next) {
    try {
      const result = await AchievementService.delete(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Achievement deleted successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async verify(req, res, next) {
    try {
      const result = await AchievementService.verify(req.user, req.params.id, req.body.status);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: `Achievement verification status updated to "${req.body.status}"`,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }
}
export default AchievementController;
