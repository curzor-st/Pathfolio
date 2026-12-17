import { describe, it, expect } from 'vitest';
import { Skill, SKILL_CATEGORIES, PROFICIENCY_LEVELS } from '../src/models/skill.model.js';
import { Project } from '../src/models/project.model.js';

describe('Mongoose Models Validation', () => {
  describe('Skill Model', () => {
    it('should validate valid skill document successfully', async () => {
      const validSkill = new Skill({
        student: '00000000-0000-0000-0000-000000000001',
        name: 'React.js',
        category: 'frontend',
        proficiencyLevel: 'advanced',
        yearsOfExperience: 3,
      });

      const err = await validSkill.validate().catch(e => e);
      expect(err).toBeUndefined();
      expect(validSkill.name).toBe('React.js');
      expect(validSkill.category).toBe('frontend');
      expect(validSkill.proficiencyLevel).toBe('advanced');
    });

    it('should enforce all 6 required categories', () => {
      expect(SKILL_CATEGORIES).toEqual([
        'programming',
        'frontend',
        'backend',
        'database',
        'tools',
        'soft skills',
      ]);
    });

    it('should reject invalid skill category', async () => {
      const invalidSkill = new Skill({
        student: 'student-id-1',
        name: 'Invalid Skill',
        category: 'finance_trading',
      });

      const err = await invalidSkill.validate().catch(e => e);
      expect(err).toBeDefined();
      expect(err.errors.category).toBeDefined();
    });

    it('should require student and name fields', async () => {
      const emptySkill = new Skill({});
      const err = await emptySkill.validate().catch(e => e);
      expect(err).toBeDefined();
      expect(err.errors.student).toBeDefined();
      expect(err.errors.name).toBeDefined();
      expect(err.errors.category).toBeDefined();
    });

    it('should default proficiency level to intermediate', () => {
      const skill = new Skill({
        student: 'student-id-1',
        name: 'Git',
        category: 'tools',
      });

      expect(skill.proficiencyLevel).toBe('intermediate');
    });
  });

  describe('Project Model', () => {
    it('should validate valid project document successfully', async () => {
      const validProj = new Project({
        student: 'student-id-1',
        title: 'Realtime Chat Platform',
        description: 'End-to-end encrypted messaging engine using WebSockets and Redis Pub/Sub.',
        technologies: ['Node.js', 'WebSocket', 'Redis'],
        type: 'personal',
        repositoryUrl: 'https://github.com/student/chat-platform',
        demoUrl: 'https://chat.example.com',
        isFeatured: true,
      });

      const err = await validProj.validate().catch(e => e);
      expect(err).toBeUndefined();
      expect(validProj.title).toBe('Realtime Chat Platform');
      expect(validProj.technologies).toHaveLength(3);
      expect(validProj.isFeatured).toBe(true);
      expect(validProj.status).toBe('completed');
    });

    it('should reject title shorter than 2 characters', async () => {
      const proj = new Project({
        student: 'student-id-1',
        title: 'A',
        description: 'A valid description of sufficient length for test.',
      });

      const err = await proj.validate().catch(e => e);
      expect(err).toBeDefined();
      expect(err.errors.title).toBeDefined();
    });

    it('should reject description shorter than 10 characters', async () => {
      const proj = new Project({
        student: 'student-id-1',
        title: 'Valid Project Title',
        description: 'Short',
      });

      const err = await proj.validate().catch(e => e);
      expect(err).toBeDefined();
      expect(err.errors.description).toBeDefined();
    });

    it('should validate valid URLs for repositoryUrl and demoUrl', async () => {
      const proj = new Project({
        student: 'student-id-1',
        title: 'Valid Project Title',
        description: 'A valid description of sufficient length for test.',
        repositoryUrl: 'not_a_valid_url',
      });

      const err = await proj.validate().catch(e => e);
      expect(err).toBeDefined();
      expect(err.errors.repositoryUrl).toBeDefined();
    });
  });
});
