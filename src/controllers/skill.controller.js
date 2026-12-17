import { SkillService } from '../services/skill.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class SkillController {
  /**
   * POST /api/skills
   * Create a new skill for the authenticated student
   */
  static async create(req, res, next) {
    try {
      const skill = await SkillService.createSkill(req.user, req.body);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'Skill created successfully',
        data: skill,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/skills
   * Retrieve all skills for the authenticated student (with optional filtering)
   */
  static async getAll(req, res, next) {
    try {
      const skills = await SkillService.getStudentSkills(req.user, req.query);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Skills retrieved successfully',
        data: skills,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/skills/:id
   * Retrieve a single skill with ownership enforcement
   */
  static async getById(req, res, next) {
    try {
      const skill = await SkillService.getSkillById(req.user, req.params.id);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Skill retrieved successfully',
        data: skill,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * PUT / PATCH /api/skills/:id
   * Update an existing skill with ownership enforcement
   */
  static async update(req, res, next) {
    try {
      const updatedSkill = await SkillService.updateSkill(req.user, req.params.id, req.body);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Skill updated successfully',
        data: updatedSkill,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * DELETE /api/skills/:id
   * Delete an existing skill with ownership enforcement
   */
  static async delete(req, res, next) {
    try {
      const result = await SkillService.deleteSkill(req.user, req.params.id);

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Skill deleted successfully',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }
}
export default SkillController;
