import { RecruiterService } from '../services/recruiter.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class RecruiterController {
  /**
   * GET /api/v1/recruiter/students
   * Search public student profiles with safe query limits and multifaceted filters
   */
  static async searchStudents(req, res, next) {
    try {
      const result = await RecruiterService.searchStudents(req.query);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Student candidates retrieved successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/recruiter/students/:identifier
   * View candidate public portfolio with strict privacy guards
   */
  static async getStudentPortfolio(req, res, next) {
    try {
      const portfolio = await RecruiterService.getStudentPortfolio(req.params.identifier);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Candidate public portfolio retrieved successfully',
        data: portfolio,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/recruiter/dashboard
   * Recruiter dashboard overview metrics
   */
  static async getDashboardStats(req, res, next) {
    try {
      const stats = await RecruiterService.getDashboardStats();

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Recruiter dashboard statistics retrieved successfully',
        data: stats,
      });
    } catch (error) {
      return next(error);
    }
  }
}

export default RecruiterController;
