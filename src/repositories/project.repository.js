import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';
import { Project } from '../models/project.model.js';

export class ProjectRepository {
  /**
   * Find all projects for a specific student profile
   * @param {string} profileId
   * @param {object} [filters={}]
   * @param {boolean} [useAdmin=false]
   */
  static async findByProfileId(profileId, filters = {}, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.PROJECTS)
      .select('*, project_technologies(*)')
      .eq('profile_id', profileId)
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });

    if (filters.isFeatured !== undefined) {
      query = query.eq('is_featured', !!filters.isFeatured);
    }

    if (filters.type) {
      query = query.eq('type', filters.type);
    }

    const { data, error } = await query;

    if (error) {
      logger.error({ err: error.message, profileId }, 'Error fetching projects by profile_id');
      throw error;
    }

    return (data || []).map(p => this._normalizeProject(p));
  }

  /**
   * Find single project by ID with associated technologies
   * @param {string} id
   * @param {boolean} [useAdmin=false]
   */
  static async findById(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.PROJECTS)
      .select('*, project_technologies(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error fetching project by id');
      throw error;
    }

    return data ? this._normalizeProject(data) : null;
  }

  /**
   * Create a project record and its associated technologies
   * @param {object} projectData
   * @param {string[]} [technologies=[]]
   * @param {boolean} [useAdmin=false]
   */
  static async create(projectData, technologies = [], useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;

    const payload = {
      profile_id: projectData.profileId || projectData.profile_id,
      title: projectData.title.trim(),
      description: projectData.description.trim(),
      type: projectData.type || 'personal',
      start_date: projectData.startDate || projectData.start_date || null,
      end_date: projectData.endDate || projectData.end_date || null,
      contribution: projectData.contribution || projectData.role || null,
      role: projectData.role || projectData.contribution || null,
      repository_url: projectData.repositoryUrl || projectData.repository_url || null,
      project_url: projectData.demoUrl || projectData.demo_url || projectData.project_url || null,
      thumbnail_url: (projectData.imageReferences && projectData.imageReferences[0]) || projectData.thumbnail_url || null,
      image_urls: projectData.imageReferences || projectData.image_urls || [],
      is_featured: projectData.isFeatured !== undefined ? projectData.isFeatured : !!projectData.is_featured,
      status: projectData.status || 'completed',
    };

    const { data: createdProject, error: projErr } = await client
      .from(Tables.PROJECTS)
      .insert(payload)
      .select()
      .single();

    if (projErr) {
      logger.error({ err: projErr.message, projectData }, 'Error creating project record');
      throw projErr;
    }

    // Insert normalized technologies if provided
    const techList = Array.isArray(technologies) && technologies.length > 0
      ? technologies
      : (Array.isArray(projectData.technologies) ? projectData.technologies : []);

    let insertedTechs = [];
    if (techList.length > 0) {
      const techRows = techList.map(tech => ({
        project_id: createdProject.id,
        technology_name: tech.trim(),
      }));

      const { data: techData, error: techErr } = await client
        .from(Tables.PROJECT_TECHNOLOGIES)
        .insert(techRows)
        .select();

      if (techErr) {
        logger.warn({ err: techErr.message, projectId: createdProject.id }, 'Warning inserting project technologies');
      } else {
        insertedTechs = techData || [];
      }
    }

    return this._normalizeProject({
      ...createdProject,
      project_technologies: insertedTechs,
      technologies: techList,
    });
  }

  /**
   * Update an existing project and optionally synchronize technologies
   * @param {string} id
   * @param {object} updateData
   * @param {string[]} [technologies]
   * @param {boolean} [useAdmin=false]
   */
  static async update(id, updateData, technologies, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;

    const payload = {};
    if (updateData.title !== undefined) payload.title = updateData.title.trim();
    if (updateData.description !== undefined) payload.description = updateData.description.trim();
    if (updateData.type !== undefined) payload.type = updateData.type.trim();
    if (updateData.startDate !== undefined || updateData.start_date !== undefined) {
      payload.start_date = updateData.startDate || updateData.start_date;
    }
    if (updateData.endDate !== undefined || updateData.end_date !== undefined) {
      payload.end_date = updateData.endDate || updateData.end_date;
    }
    if (updateData.contribution !== undefined || updateData.role !== undefined) {
      payload.contribution = updateData.contribution !== undefined ? updateData.contribution : updateData.role;
      payload.role = payload.contribution;
    }
    if (updateData.repositoryUrl !== undefined || updateData.repository_url !== undefined) {
      payload.repository_url = updateData.repositoryUrl || updateData.repository_url;
    }
    if (updateData.demoUrl !== undefined || updateData.demo_url !== undefined || updateData.project_url !== undefined) {
      payload.project_url = updateData.demoUrl || updateData.demo_url || updateData.project_url;
    }
    if (updateData.imageReferences !== undefined || updateData.image_urls !== undefined) {
      const imgs = updateData.imageReferences || updateData.image_urls || [];
      payload.image_urls = imgs;
      if (imgs.length > 0) payload.thumbnail_url = imgs[0];
    } else if (updateData.thumbnail_url !== undefined) {
      payload.thumbnail_url = updateData.thumbnail_url;
    }
    if (updateData.isFeatured !== undefined || updateData.is_featured !== undefined) {
      payload.is_featured = updateData.isFeatured !== undefined ? updateData.isFeatured : updateData.is_featured;
    }
    if (updateData.status !== undefined) payload.status = updateData.status;
    payload.updated_at = new Date().toISOString();

    const { data: updatedProject, error } = await client
      .from(Tables.PROJECTS)
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, id, updateData }, 'Error updating project record');
      throw error;
    }

    // If technologies were explicitly provided, synchronize project_technologies
    const techList = technologies !== undefined
      ? technologies
      : updateData.technologies;

    let finalTechs = [];
    if (Array.isArray(techList)) {
      // Delete existing technologies
      await client
        .from(Tables.PROJECT_TECHNOLOGIES)
        .delete()
        .eq('project_id', id);

      if (techList.length > 0) {
        const techRows = techList.map(tech => ({
          project_id: id,
          technology_name: tech.trim(),
        }));

        const { data: inserted } = await client
          .from(Tables.PROJECT_TECHNOLOGIES)
          .insert(techRows)
          .select();

        finalTechs = inserted || [];
      }
    } else {
      // Fetch existing technologies
      const { data: currentTechs } = await client
        .from(Tables.PROJECT_TECHNOLOGIES)
        .select('*')
        .eq('project_id', id);
      finalTechs = currentTechs || [];
    }

    return this._normalizeProject({
      ...updatedProject,
      project_technologies: finalTechs,
      technologies: Array.isArray(techList) ? techList : finalTechs.map(t => t.technology_name),
    });
  }

  /**
   * Delete project by ID
   * @param {string} id
   * @param {boolean} [useAdmin=false]
   */
  static async delete(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;

    // Delete technologies first if needed (ON DELETE CASCADE is on PostgreSQL table)
    try {
      await client
        .from(Tables.PROJECT_TECHNOLOGIES)
        .delete()
        .eq('project_id', id);
    } catch {
      // Ignored if handled by foreign key cascade
    }

    const res = await client
      .from(Tables.PROJECTS)
      .delete()
      .eq('id', id);

    if (res?.error) {
      logger.error({ err: res.error.message, id }, 'Error deleting project record');
      throw res.error;
    }

    return true;
  }

  /**
   * Helper to normalize database record to clean object with technologies array
   */
  static _normalizeProject(project) {
    if (!project) return null;

    const rawTechs = project.project_technologies || [];
    const techArray = Array.isArray(project.technologies) && project.technologies.length > 0
      ? project.technologies
      : rawTechs.map(t => (typeof t === 'string' ? t : t.technology_name)).filter(Boolean);

    const images = Array.isArray(project.image_urls) && project.image_urls.length > 0
      ? project.image_urls
      : (project.thumbnail_url ? [project.thumbnail_url] : []);

    return {
      id: project.id,
      profileId: project.profile_id,
      profile_id: project.profile_id,
      student: project.profile_id,
      title: project.title,
      description: project.description,
      type: project.type || 'personal',
      startDate: project.start_date,
      start_date: project.start_date,
      endDate: project.end_date,
      end_date: project.end_date,
      contribution: project.contribution || project.role,
      role: project.role || project.contribution,
      technologies: techArray,
      imageReferences: images,
      image_urls: images,
      thumbnailUrl: project.thumbnail_url || images[0] || null,
      thumbnail_url: project.thumbnail_url || images[0] || null,
      repositoryUrl: project.repository_url,
      repository_url: project.repository_url,
      demoUrl: project.project_url,
      demo_url: project.project_url,
      project_url: project.project_url,
      isFeatured: !!project.is_featured,
      is_featured: !!project.is_featured,
      status: project.status || 'completed',
      verificationStatus: project.verification_status || 'pending',
      createdAt: project.created_at,
      created_at: project.created_at,
      updatedAt: project.updated_at,
      updated_at: project.updated_at,
    };
  }
}
export default ProjectRepository;
