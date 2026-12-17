import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { SkillRepository } from '../src/repositories/skill.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Phase 4: Skills Management & Authorization APIs', () => {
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

    // Mock authenticate profile lookup by default
    vi.spyOn(ProfileRepository, 'findByUserId').mockImplementation(async (userId) => {
      if (userId === studentUser1.id) return studentProfile1;
      if (userId === studentUser2.id) return studentProfile2;
      return null;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Authentication & Authorization Guards', () => {
    it('should return 401 Unauthorized when no token is provided', async () => {
      const res = await request(app).get('/api/skills');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.UNAUTHORIZED);
    });

    it('should return 401 Unauthorized when malformed token is provided', async () => {
      const res = await request(app)
        .get('/api/skills')
        .set('Authorization', 'NotBearer token');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.error.code).toBe(ErrorCode.INVALID_TOKEN);
    });
  });

  describe('CRUD Operations - Skills', () => {
    it('POST /api/skills should create a skill record belonging to authenticated student', async () => {
      const mockCreated = {
        id: 'skill-uuid-1',
        profile_id: studentProfile1.id,
        name: 'TypeScript',
        category: 'programming',
        proficiency_level: 'advanced',
        years_of_experience: 3.5,
      };

      vi.spyOn(SkillRepository, 'findByNameAndProfile').mockResolvedValueOnce(null);
      vi.spyOn(SkillRepository, 'create').mockResolvedValueOnce(mockCreated);

      const res = await request(app)
        .post('/api/skills')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          name: 'TypeScript',
          category: 'programming',
          proficiencyLevel: 'advanced',
          yearsOfExperience: 3.5,
        });

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('TypeScript');
      expect(res.body.data.category).toBe('programming');
      expect(SkillRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          profileId: studentProfile1.id,
          name: 'TypeScript',
          category: 'programming',
          proficiencyLevel: 'advanced',
        }),
        true
      );
    });

    it('POST /api/skills should support soft skills category', async () => {
      const mockCreated = {
        id: 'skill-uuid-2',
        profile_id: studentProfile1.id,
        name: 'Technical Mentorship',
        category: 'soft skills',
        proficiency_level: 'expert',
      };

      vi.spyOn(SkillRepository, 'findByNameAndProfile').mockResolvedValueOnce(null);
      vi.spyOn(SkillRepository, 'create').mockResolvedValueOnce(mockCreated);

      const res = await request(app)
        .post('/api/skills')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          name: 'Technical Mentorship',
          category: 'soft skills',
          proficiencyLevel: 'expert',
        });

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.category).toBe('soft skills');
    });

    it('GET /api/skills should retrieve skills belonging to authenticated student', async () => {
      const mockSkills = [
        { id: 's1', profile_id: studentProfile1.id, name: 'React', category: 'frontend' },
        { id: 's2', profile_id: studentProfile1.id, name: 'Node.js', category: 'backend' },
      ];

      vi.spyOn(SkillRepository, 'findByProfileId').mockResolvedValueOnce(mockSkills);

      const res = await request(app)
        .get('/api/skills')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
      expect(SkillRepository.findByProfileId).toHaveBeenCalledWith(studentProfile1.id, expect.any(Object), true);
    });

    it('GET /api/skills/:id should retrieve single skill owned by student', async () => {
      const mockSkill = {
        id: 's1',
        profile_id: studentProfile1.id,
        name: 'PostgreSQL',
        category: 'database',
      };

      vi.spyOn(SkillRepository, 'findById').mockResolvedValueOnce(mockSkill);

      const res = await request(app)
        .get('/api/skills/s1')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.name).toBe('PostgreSQL');
    });

    it('PUT /api/skills/:id should update skill fields owned by student', async () => {
      const existingSkill = {
        id: 's1',
        profile_id: studentProfile1.id,
        name: 'Docker',
        category: 'tools',
        proficiency_level: 'intermediate',
      };

      const updatedSkill = {
        ...existingSkill,
        proficiency_level: 'expert',
        years_of_experience: 4,
      };

      vi.spyOn(SkillRepository, 'findById').mockResolvedValueOnce(existingSkill);
      vi.spyOn(SkillRepository, 'update').mockResolvedValueOnce(updatedSkill);

      const res = await request(app)
        .put('/api/skills/s1')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          proficiencyLevel: 'expert',
          yearsOfExperience: 4,
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.proficiency_level).toBe('expert');
    });

    it('DELETE /api/skills/:id should delete skill owned by student', async () => {
      const existingSkill = {
        id: 's1',
        profile_id: studentProfile1.id,
        name: 'Legacy Tool',
        category: 'tools',
      };

      vi.spyOn(SkillRepository, 'findById').mockResolvedValueOnce(existingSkill);
      vi.spyOn(SkillRepository, 'delete').mockResolvedValueOnce(true);

      const res = await request(app)
        .delete('/api/skills/s1')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(SkillRepository.delete).toHaveBeenCalledWith('s1', true);
    });

    it('also accessible under /api/v1/skills alias', async () => {
      vi.spyOn(SkillRepository, 'findByProfileId').mockResolvedValueOnce([]);

      const res = await request(app)
        .get('/api/v1/skills')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
    });
  });

  describe('Input Validation & Error Handling', () => {
    it('should reject missing skill name', async () => {
      const res = await request(app)
        .post('/api/skills')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          category: 'programming',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject invalid category', async () => {
      const res = await request(app)
        .post('/api/skills')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          name: 'Ruby',
          category: 'invalid_category_not_allowed',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject invalid proficiency level', async () => {
      const res = await request(app)
        .post('/api/skills')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          name: 'C++',
          category: 'programming',
          proficiencyLevel: 'grandmaster',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject skill name exceeding maximum character length', async () => {
      const res = await request(app)
        .post('/api/skills')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          name: 'A'.repeat(101),
          category: 'programming',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should return 409 Conflict when creating duplicate skill name for the same student', async () => {
      vi.spyOn(SkillRepository, 'findByNameAndProfile').mockResolvedValueOnce({
        id: 'existing-skill-id',
        name: 'Python',
      });

      const res = await request(app)
        .post('/api/skills')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          name: 'Python',
          category: 'programming',
        });

      expect(res.status).toBe(HttpStatus.CONFLICT);
      expect(res.body.error.code).toBe(ErrorCode.CONFLICT);
    });

    it('should return 404 Not Found when skill ID does not exist', async () => {
      vi.spyOn(SkillRepository, 'findById').mockResolvedValueOnce(null);

      const res = await request(app)
        .get('/api/skills/non-existent-id')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.NOT_FOUND);
      expect(res.body.error.code).toBe(ErrorCode.NOT_FOUND);
    });
  });

  describe('Cross-Student Access & Ownership Enforcement', () => {
    const student1Skill = {
      id: 'skill-owned-by-student-1',
      profile_id: studentProfile1.id,
      name: 'Secret Tech',
      category: 'programming',
    };

    it('should return 403 Forbidden when Student 2 attempts to read Student 1 skill by ID', async () => {
      vi.spyOn(SkillRepository, 'findById').mockResolvedValueOnce(student1Skill);

      const res = await request(app)
        .get(`/api/skills/${student1Skill.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.FORBIDDEN);
    });

    it('should return 403 Forbidden when Student 2 attempts to edit Student 1 skill', async () => {
      vi.spyOn(SkillRepository, 'findById').mockResolvedValueOnce(student1Skill);

      const res = await request(app)
        .put(`/api/skills/${student1Skill.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`)
        .send({
          name: 'Hijacked Skill',
        });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.error.code).toBe(ErrorCode.FORBIDDEN);
    });

    it('should return 403 Forbidden when Student 2 attempts to delete Student 1 skill', async () => {
      vi.spyOn(SkillRepository, 'findById').mockResolvedValueOnce(student1Skill);

      const res = await request(app)
        .delete(`/api/skills/${student1Skill.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.error.code).toBe(ErrorCode.FORBIDDEN);
    });
  });
});
