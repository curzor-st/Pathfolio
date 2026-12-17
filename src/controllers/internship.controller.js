import { InternshipService } from '../services/internship.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class InternshipController {
  static async create(req, res, next) {
    try {
      const record = await InternshipService.create(req.user, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Internship recorded successfully and pending verification',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getAll(req, res, next) {
    try {
      const records = await InternshipService.getAll(req.user, req.query);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Internships retrieved successfully',
        data: records,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getById(req, res, next) {
    try {
      const record = await InternshipService.getById(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Internship retrieved successfully',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async update(req, res, next) {
    try {
      const updated = await InternshipService.update(req.user, req.params.id, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Internship updated successfully',
        data: updated,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async delete(req, res, next) {
    try {
      const result = await InternshipService.delete(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Internship deleted successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async verify(req, res, next) {
    try {
      const result = await InternshipService.verify(req.user, req.params.id, req.body.status);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: `Internship verification status updated to "${req.body.status}"`,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }
}
export default InternshipController;
