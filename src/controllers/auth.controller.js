import { AuthService } from '../services/auth.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class AuthController {
  static async register(req, res, next) {
    try {
      const result = await AuthService.register({
        email: req.body.email,
        password: req.body.password,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        role: req.body.role,
        headline: req.body.headline,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Registration successful. Account created.',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async login(req, res, next) {
    try {
      const result = await AuthService.login({
        email: req.body.email,
        password: req.body.password,
        rememberMe: req.body.rememberMe,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Login successful',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async googleAuth(req, res, next) {
    try {
      const result = await AuthService.googleAuth({
        email: req.body.email,
        name: req.body.name,
        avatarUrl: req.body.avatarUrl,
        rememberMe: req.body.rememberMe,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Google authentication successful',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async forgotPassword(req, res, next) {
    try {
      const result = await AuthService.forgotPassword({
        email: req.body.email,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: result.message,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async resetPassword(req, res, next) {
    try {
      const result = await AuthService.resetPassword({
        email: req.body.email,
        code: req.body.code,
        newPassword: req.body.newPassword,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: result.message,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async logout(req, res, next) {
    try {
      await AuthService.logout();

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Logged out successfully',
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getMe(req, res, next) {
    try {
      const profile = await AuthService.getCurrentUser(req.user.id);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Retrieved current user profile',
        data: {
          user: req.user,
          profile,
        },
      });
    } catch (error) {
      return next(error);
    }
  }
}
