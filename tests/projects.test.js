import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { ProjectRepository } from '../src/repositories/project.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Phase 4: Projects Management & Authorization APIs', () => {
  const studentUser1 = { id: '00000000-0000-0000-0000-000000000001', email: 'alex@example.com' };
  const studentUser2 = { id: '00000000-0000-0000-0000-000000000002', email: 'sam@example.com' };

  const studentProfile1 = {
    id: '11111111-1111-1111-1111-111111111111',
    user_id: studentUser1.id,
    role: 'student',
    is_active: true,
  };

  const studentProfile2 = {
    id: '22222222-2222-2222-2222-222222222222',
    user_id: studentUser2.id,
    role: 'student',
    is_active: true,
  };

  let tokenStudent1;
  let tokenStudent2;

  beforeEach(() => {
    vi.restoreAllMocks();

    tokenStudent1 = jwt.sign(
      { sub: studentUser1.id, email: studentUser1.email },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    tokenStudent2 = jwt.sign(
      { sub: studentUser2.id, email: studentUser2.email },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    vi.spyOn(ProfileRepository, 'findByUserId').mockImplementation(async (userId) => {
      if (userId === studentUser1.id) return studentProfile1;
      if (userId === studentUser2.id) return studentProfile2;
      return null;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Authentication Guards', () => {
    it('should return 401 Unauthorized when requesting projects without token', async () => {
      const res = await request(app).get('/api/projects');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.success).toBe(false);
    });
  });

  describe('CRUD Operations - Projects', () => {
    const validProjectPayload = {
      title: 'Cloud Native Distributed File System',
      description: 'A fault-tolerant distributed object store built with Raft consensus and gRPC streaming.',
      technologies: ['Go', 'gRPC', 'Raft', 'Docker'],
      type: 'capstone',
      startDate: '2025-01-15',
      endDate: '2025-06-20',
      contribution: 'Implemented the Raft leader election algorithm and log replication RPC protocol.',
      imageReferences: ['https://images.example.com/architecture.png'],
      repositoryUrl: 'https://github.com/alexrivera/distributed-fs',
      demoUrl: 'https://dfs-demo.example.com',
      isFeatured: true,
    };

    it('POST /api/projects should create project with all attributes and technologies', async () => {
      const mockCreated = {
        id: 'proj-uuid-1',
        profile_id: studentProfile1.id,
        ...validProjectPayload,
      };

      vi.spyOn(ProjectRepository, 'create').mockResolvedValueOnce(mockCreated);

      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send(validProjectPayload);

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe(validProjectPayload.title);
      expect(res.body.data.isFeatured).toBe(true);
      expect(ProjectRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          profileId: studentProfile1.id,
          title: validProjectPayload.title,
          type: 'capstone',
        }),
        validProjectPayload.technologies,
        true
      );
    });

    it('GET /api/projects should retrieve projects belonging to authenticated student', async () => {
      const mockProjects = [
        { id: 'p1', profile_id: studentProfile1.id, title: 'Project Alpha' },
        { id: 'p2', profile_id: studentProfile1.id, title: 'Project Beta' },
      ];

      vi.spyOn(ProjectRepository, 'findByProfileId').mockResolvedValueOnce(mockProjects);

      const res = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
      expect(ProjectRepository.findByProfileId).toHaveBeenCalledWith(studentProfile1.id, expect.any(Object), true);
    });

    it('GET /api/projects/:id should retrieve single project owned by student', async () => {
      const mockProject = {
        id: 'p1',
        profile_id: studentProfile1.id,
        title: 'Project Alpha',
      };

      vi.spyOn(ProjectRepository, 'findById').mockResolvedValueOnce(mockProject);

      const res = await request(app)
        .get('/api/projects/p1')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.title).toBe('Project Alpha');
    });

    it('PUT /api/projects/:id should update project fields and technologies', async () => {
      const existingProject = {
        id: 'p1',
        profile_id: studentProfile1.id,
        title: 'Project Alpha',
        description: 'Old description that is at least ten characters long.',
      };

      const updatedProject = {
        ...existingProject,
        title: 'Project Alpha V2',
        technologies: ['React', 'TypeScript', 'Node.js'],
      };

      vi.spyOn(ProjectRepository, 'findById').mockResolvedValueOnce(existingProject);
      vi.spyOn(ProjectRepository, 'update').mockResolvedValueOnce(updatedProject);

      const res = await request(app)
        .put('/api/projects/p1')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          title: 'Project Alpha V2',
          technologies: ['React', 'TypeScript', 'Node.js'],
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('Project Alpha V2');
      expect(ProjectRepository.update).toHaveBeenCalledWith(
        'p1',
        expect.objectContaining({ title: 'Project Alpha V2' }),
        ['React', 'TypeScript', 'Node.js'],
        true
      );
    });

    it('DELETE /api/projects/:id should delete project owned by student', async () => {
      const existingProject = {
        id: 'p1',
        profile_id: studentProfile1.id,
        title: 'Obsolete Project',
      };

      vi.spyOn(ProjectRepository, 'findById').mockResolvedValueOnce(existingProject);
      vi.spyOn(ProjectRepository, 'delete').mockResolvedValueOnce(true);

      const res = await request(app)
        .delete('/api/projects/p1')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(ProjectRepository.delete).toHaveBeenCalledWith('p1', true);
    });

    it('also accessible under /api/v1/projects alias', async () => {
      vi.spyOn(ProjectRepository, 'findByProfileId').mockResolvedValueOnce([]);

      const res = await request(app)
        .get('/api/v1/projects')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
    });
  });

  describe('Validation: URLs, Input Lengths & Date Constraints', () => {
    it('should reject missing project title', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          description: 'A valid description of sufficient length for test.',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject project title shorter than 2 characters', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          title: 'A',
          description: 'A valid description of sufficient length for test.',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject project description shorter than 10 characters', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          title: 'Valid Project',
          description: 'Short',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject invalid repository URL format', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          title: 'Valid Project',
          description: 'A valid description of sufficient length for test.',
          repositoryUrl: 'invalid-not-a-url',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject invalid demo URL format', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          title: 'Valid Project',
          description: 'A valid description of sufficient length for test.',
          demoUrl: 'ftp://unsupported-scheme.com',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject endDate prior to startDate', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          title: 'Valid Project',
          description: 'A valid description of sufficient length for test.',
          startDate: '2025-06-01',
          endDate: '2025-01-01',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should return 404 Not Found when project ID does not exist', async () => {
      vi.spyOn(ProjectRepository, 'findById').mockResolvedValueOnce(null);

      const res = await request(app)
        .get('/api/projects/non-existent-id')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.NOT_FOUND);
      expect(res.body.error.code).toBe(ErrorCode.NOT_FOUND);
    });
  });

  describe('Cross-Student Access & Ownership Enforcement', () => {
    const student1Project = {
      id: 'project-owned-by-student-1',
      profile_id: studentProfile1.id,
      title: 'Confidential Senior Capstone',
      description: 'Private capstone project description with sufficient length.',
    };

    it('should return 403 Forbidden when Student 2 attempts to read Student 1 project by ID', async () => {
      vi.spyOn(ProjectRepository, 'findById').mockResolvedValueOnce(student1Project);

      const res = await request(app)
        .get(`/api/projects/${student1Project.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.FORBIDDEN);
    });

    it('should return 403 Forbidden when Student 2 attempts to edit Student 1 project', async () => {
      vi.spyOn(ProjectRepository, 'findById').mockResolvedValueOnce(student1Project);

      const res = await request(app)
        .put(`/api/projects/${student1Project.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`)
        .send({
          title: 'Tampered Project Title',
        });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.error.code).toBe(ErrorCode.FORBIDDEN);
    });

    it('should return 403 Forbidden when Student 2 attempts to delete Student 1 project', async () => {
      vi.spyOn(ProjectRepository, 'findById').mockResolvedValueOnce(student1Project);

      const res = await request(app)
        .delete(`/api/projects/${student1Project.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.error.code).toBe(ErrorCode.FORBIDDEN);
    });
  });
});
