import { ProjectRepository } from '../repositories/project.repository.js';
import { ProfileRepository } from '../repositories/profile.repository.js';
import { NotFoundError, ForbiddenError } from '../utils/apiError.js';
import { logger } from '../config/logger.js';

export class ProjectService {
  /**
   * Helper to resolve profileId for authenticated user
   * @param {object} user
   */
  static async resolveProfileId(user) {
    if (user.profileId) return user.profileId;

    try {
      const profile = await ProfileRepository.findByUserId(user.id, true);
      if (profile && profile.id) return profile.id;
    } catch (err) {
      logger.debug({ err: err.message, userId: user.id }, 'Profile lookup fallback in ProjectService');
    }

    return user.id;
  }

  /**
   * Check if authenticated student owns the project
   * @param {object} project
   * @param {object} user
   * @param {string} profileId
   */
  static isOwner(project, user, profileId) {
    const ownerId = project.profile_id || project.profileId || project.student;
    return ownerId === profileId || ownerId === user.id;
  }

  /**
   * Create a new project for the authenticated student
   * @param {object} user
   * @param {object} projectData
   */
  static async createProject(user, projectData) {
    const profileId = await this.resolveProfileId(user);

    const payload = {
      ...projectData,
      profileId,
    };

    const newProject = await ProjectRepository.create(
      payload,
      projectData.technologies || [],
      true
    );

    return newProject;
  }

  /**
   * Get all projects for the authenticated student
   * @param {object} user
   * @param {object} [filters={}]
   */
  static async getStudentProjects(user, filters = {}) {
    const profileId = await this.resolveProfileId(user);
    const projects = await ProjectRepository.findByProfileId(profileId, filters, true);
    return projects;
  }

  /**
   * Get single project by ID with strict student ownership enforcement
   * @param {object} user
   * @param {string} projectId
   */
  static async getProjectById(user, projectId) {
    const project = await ProjectRepository.findById(projectId, true);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const profileId = await this.resolveProfileId(user);
    if (!this.isOwner(project, user, profileId)) {
      throw new ForbiddenError('Access forbidden: You do not have permission to view this project');
    }

    return project;
  }

  /**
   * Update an existing project with strict student ownership enforcement
   * @param {object} user
   * @param {string} projectId
   * @param {object} updateData
   */
  static async updateProject(user, projectId, updateData) {
    const project = await ProjectRepository.findById(projectId, true);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const profileId = await this.resolveProfileId(user);
    if (!this.isOwner(project, user, profileId)) {
      throw new ForbiddenError('Access forbidden: You do not have permission to modify this project');
    }

    const updated = await ProjectRepository.update(
      projectId,
      updateData,
      updateData.technologies,
      true
    );

    return updated;
  }

  /**
   * Delete project with strict student ownership enforcement
   * @param {object} user
   * @param {string} projectId
   */
  static async deleteProject(user, projectId) {
    const project = await ProjectRepository.findById(projectId, true);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const profileId = await this.resolveProfileId(user);
    if (!this.isOwner(project, user, profileId)) {
      throw new ForbiddenError('Access forbidden: You do not have permission to delete this project');
    }

    await ProjectRepository.delete(projectId, true);
    return { id: projectId, deleted: true };
  }
}
export default ProjectService;
