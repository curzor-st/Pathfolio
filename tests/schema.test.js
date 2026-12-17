import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { Tables, VerificationStatus, PortfolioVisibility } from '../src/models/tables.js';

describe('Phase 2: Database Schema & Migrations Validation', () => {
  const migrationsDir = path.resolve('supabase/migrations');
  const seedFile = path.resolve('supabase/seed.sql');

  it('should have all 5 version-controlled migration files in supabase/migrations', () => {
    expect(fs.existsSync(migrationsDir)).toBe(true);

    const files = fs.readdirSync(migrationsDir).sort();
    expect(files.length).toBeGreaterThanOrEqual(5);

    expect(files[0]).toContain('01_extensions_and_enums');
    expect(files[1]).toContain('02_create_tables_and_constraints');
    expect(files[2]).toContain('03_create_indexes');
    expect(files[3]).toContain('04_create_triggers_and_functions');
    expect(files[4]).toContain('05_row_level_security');
  });

  it('should define all 14 required relational tables in migration 02', () => {
    const migration02Path = path.join(migrationsDir, '20261016140001_02_create_tables_and_constraints.sql');
    const sqlContent = fs.readFileSync(migration02Path, 'utf8');

    const expectedTables = [
      'profiles',
      'portfolio_settings',
      'education',
      'skills',
      'projects',
      'project_technologies',
      'certificates',
      'internships',
      'achievements',
      'publications',
      'patents',
      'recruiter_profiles',
      'verification_records',
      'audit_logs',
    ];

    for (const table of expectedTables) {
      const tableRegex = new RegExp(`CREATE\\s+TABLE\\s+(IF\\s+NOT\\s+EXISTS\\s+)?${table}\\s*\\(`, 'i');
      expect(sqlContent).toMatch(tableRegex);
    }
  });

  it('should enable Row Level Security (RLS) on all 14 tables in migration 05', () => {
    const migration05Path = path.join(migrationsDir, '20261016140004_05_row_level_security.sql');
    const sqlContent = fs.readFileSync(migration05Path, 'utf8');

    const expectedTables = [
      'profiles',
      'portfolio_settings',
      'education',
      'skills',
      'projects',
      'project_technologies',
      'certificates',
      'internships',
      'achievements',
      'publications',
      'patents',
      'recruiter_profiles',
      'verification_records',
      'audit_logs',
    ];

    for (const table of expectedTables) {
      const rlsRegex = new RegExp(`ALTER\\s+TABLE\\s+${table}\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY`, 'i');
      expect(sqlContent).toMatch(rlsRegex);
    }
  });

  it('should implement privilege escalation prevention trigger and functions', () => {
    const migration04Path = path.join(migrationsDir, '20261016140003_04_create_triggers_and_functions.sql');
    const sqlContent = fs.readFileSync(migration04Path, 'utf8');

    expect(sqlContent).toContain('prevent_unauthorized_admin_escalation');
    expect(sqlContent).toContain('trg_prevent_admin_escalation');
    expect(sqlContent).toContain('update_updated_at_column');
    expect(sqlContent).toContain('handle_new_auth_user');
  });

  it('should define indexes and GIN full-text search indexes in migration 03', () => {
    const migration03Path = path.join(migrationsDir, '20261016140002_03_create_indexes.sql');
    const sqlContent = fs.readFileSync(migration03Path, 'utf8');

    expect(sqlContent).toContain('idx_profiles_search_vector');
    expect(sqlContent).toContain('idx_skills_name');
    expect(sqlContent).toContain('idx_project_tech_name');
    expect(sqlContent).toContain('idx_education_institution');
    expect(sqlContent).toContain('idx_portfolio_settings_slug');
    expect(sqlContent).toContain('idx_verification_target');
    expect(sqlContent).toContain('idx_audit_logs_created_at');
  });

  it('should have a comprehensive seed data file with mock records', () => {
    expect(fs.existsSync(seedFile)).toBe(true);
    const seedContent = fs.readFileSync(seedFile, 'utf8');

    expect(seedContent).toContain('auth.users');
    expect(seedContent).toContain('profiles');
    expect(seedContent).toContain('portfolio_settings');
    expect(seedContent).toContain('education');
    expect(seedContent).toContain('skills');
    expect(seedContent).toContain('projects');
    expect(seedContent).toContain('verification_records');
    expect(seedContent).toContain('audit_logs');
  });

  it('should have matching model table constants in src/models/tables.js', () => {
    expect(Object.keys(Tables)).toHaveLength(14);
    expect(Tables.PROFILES).toBe('profiles');
    expect(Tables.PORTFOLIO_SETTINGS).toBe('portfolio_settings');
    expect(Tables.VERIFICATION_RECORDS).toBe('verification_records');
    expect(Tables.AUDIT_LOGS).toBe('audit_logs');

    expect(VerificationStatus.VERIFIED).toBe('verified');
    expect(PortfolioVisibility.PUBLIC).toBe('public');
  });
});
