import { ProfileService } from '../services/profile.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class ProfileController {
  /**
   * GET /api/v1/profiles/me
   * Retrieve current authenticated student's full profile and settings
   */
  static async getMyProfile(req, res, next) {
    try {
      const profile = await ProfileService.getMyProfile(req.user.id);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Profile retrieved successfully',
        data: profile,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * PUT /api/v1/profiles/me
   * Update current authenticated student's profile information
   */
  static async updateMyProfile(req, res, next) {
    try {
      const updatedProfile = await ProfileService.updateMyProfile(req.user.id, req.body);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Profile updated successfully',
        data: updatedProfile,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/profiles/:username
   * Public portfolio profile viewing by unique username or slug with privacy filtering
   */
  static async getPublicProfile(req, res, next) {
    try {
      const publicProfile = await ProfileService.getPublicProfileByUsername(
        req.params.username,
        req.user
      );

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Public portfolio retrieved successfully',
        data: publicProfile,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * PATCH /api/v1/profiles/me/settings
   * Update student's portfolio and privacy visibility settings
   */
  static async updateMySettings(req, res, next) {
    try {
      const updatedSettings = await ProfileService.updateMySettings(req.user.id, req.body);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Portfolio settings updated successfully',
        data: updatedSettings,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/v1/profiles/me/avatar
   * Upload and update authenticated student's profile avatar
   */
  static async uploadAvatar(req, res, next) {
    try {
      if (!req.file) {
        throw new BadRequestError('No avatar file provided. Please attach a file using the "file" field.');
      }

      const { StorageService } = await import('../services/storage.service.js');
      const { StorageBuckets, EntityTypes } = await import('../constants/storage.js');

      const profile = await ProfileService.getMyProfile(req.user.id);
      let oldStoragePath = null;
      if (profile.avatar_url && profile.avatar_url.includes('/profile-images/')) {
        const parts = profile.avatar_url.split('/profile-images/');
        if (parts[1]) oldStoragePath = parts[1].split('?')[0];
      }

      const uploaded = await StorageService.replaceFile({
        user: req.user,
        oldBucket: StorageBuckets.PROFILE_IMAGES,
        oldStoragePath,
        newFile: req.file,
        bucket: StorageBuckets.PROFILE_IMAGES,
        entityType: EntityTypes.PROFILE_AVATAR,
        entityId: profile.id,
        isPrivate: false,
      });

      const updatedProfile = await ProfileService.updateMyProfile(req.user.id, {
        avatarUrl: uploaded.publicUrl,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Profile avatar updated successfully',
        data: {
          avatarUrl: uploaded.publicUrl,
          fileRecord: uploaded,
          profile: updatedProfile,
        },
      });
    } catch (error) {
      return next(error);
    }
  }
}
