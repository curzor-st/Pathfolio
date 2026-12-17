import { PatentService } from '../services/patent.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class PatentController {
  static async create(req, res, next) {
    try {
      const record = await PatentService.create(req.user, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Patent added successfully and pending verification',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getAll(req, res, next) {
    try {
      const records = await PatentService.getAll(req.user, req.query);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Patents retrieved successfully',
        data: records,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getById(req, res, next) {
    try {
      const record = await PatentService.getById(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Patent retrieved successfully',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async update(req, res, next) {
    try {
      const updated = await PatentService.update(req.user, req.params.id, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Patent updated successfully',
        data: updated,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async delete(req, res, next) {
    try {
      const result = await PatentService.delete(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Patent deleted successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async verify(req, res, next) {
    try {
      const result = await PatentService.verify(req.user, req.params.id, req.body.status);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: `Patent verification status updated to "${req.body.status}"`,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }
}
export default PatentController;
