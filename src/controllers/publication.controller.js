import { PublicationService } from '../services/publication.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class PublicationController {
  static async create(req, res, next) {
    try {
      const record = await PublicationService.create(req.user, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Publication added successfully and pending verification',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getAll(req, res, next) {
    try {
      const records = await PublicationService.getAll(req.user, req.query);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Publications retrieved successfully',
        data: records,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getById(req, res, next) {
    try {
      const record = await PublicationService.getById(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Publication retrieved successfully',
        data: record,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async update(req, res, next) {
    try {
      const updated = await PublicationService.update(req.user, req.params.id, req.body);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Publication updated successfully',
        data: updated,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async delete(req, res, next) {
    try {
      const result = await PublicationService.delete(req.user, req.params.id);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Publication deleted successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async verify(req, res, next) {
    try {
      const result = await PublicationService.verify(req.user, req.params.id, req.body.status);
      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: `Publication verification status updated to "${req.body.status}"`,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }
}
export default PublicationController;
