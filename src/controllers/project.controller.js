import { ProjectService } from '../services/project.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class ProjectController {
  /**
   * POST /api/projects
   * Create a new project for the authenticated student
   */
  static async create(req, res, next) {
    try {
      const project = await ProjectService.createProject(req.user, req.body);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Project created successfully',
        data: project,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/projects
   * Retrieve all projects for the authenticated student
   */
  static async getAll(req, res, next) {
    try {
      const projects = await ProjectService.getStudentProjects(req.user, req.query);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Projects retrieved successfully',
        data: projects,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/projects/:id
   * Retrieve a single project with ownership enforcement
   */
  static async getById(req, res, next) {
    try {
      const project = await ProjectService.getProjectById(req.user, req.params.id);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Project retrieved successfully',
        data: project,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * PUT / PATCH /api/projects/:id
   * Update an existing project with ownership enforcement
   */
  static async update(req, res, next) {
    try {
      const updatedProject = await ProjectService.updateProject(req.user, req.params.id, req.body);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Project updated successfully',
        data: updatedProject,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * DELETE /api/projects/:id
   * Delete an existing project with ownership enforcement
   */
  static async delete(req, res, next) {
    try {
      const result = await ProjectService.deleteProject(req.user, req.params.id);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Project deleted successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/v1/projects/:id/thumbnail
   * Upload and update project thumbnail image
   */
  static async uploadThumbnail(req, res, next) {
    try {
      if (!req.file) {
        throw new BadRequestError('No image file provided for thumbnail.');
      }

      const { StorageService } = await import('../services/storage.service.js');
      const { StorageBuckets, EntityTypes } = await import('../constants/storage.js');

      const project = await ProjectService.getProjectById(req.user, req.params.id);

      const uploaded = await StorageService.uploadFile({
        user: req.user,
        file: req.file,
        bucket: StorageBuckets.PROJECT_IMAGES,
        entityType: EntityTypes.PROJECT_THUMBNAIL,
        entityId: project.id,
        isPrivate: false,
      });

      const updatedProject = await ProjectService.updateProject(req.user, req.params.id, {
        thumbnailUrl: uploaded.publicUrl,
      });

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Project thumbnail updated successfully',
        data: {
          project: updatedProject,
          thumbnailUrl: uploaded.publicUrl,
          fileRecord: uploaded,
        },
      });
    } catch (error) {
      return next(error);
    }
  }
}
export default ProjectController;
