import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { logger } from './logger.js';

const DB_FILE = path.resolve(process.cwd(), 'data', 'db.json');

function createInitialSeedData() {
  const now = Date.now();
  const twoDaysAgo = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString();
  const fiveDaysAgo = new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString();
  const tenDaysAgo = new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString();

  const saranPasswordHash = bcrypt.hashSync('Saran@123', 10);
  const demoPasswordHash = bcrypt.hashSync('Password123!', 10);

  const saranUserId = '00000000-0000-0000-0000-000000000010';
  const saranProfileId = '10000000-0000-0000-0000-000000000010';

  const alexUserId = '00000000-0000-0000-0000-000000000001';
  const alexProfileId = '10000000-0000-0000-0000-000000000001';

  const samUserId = '00000000-0000-0000-0000-000000000002';
  const samProfileId = '10000000-0000-0000-0000-000000000002';

  const recruiterUserId = '00000000-0000-0000-0000-000000000003';
  const recruiterProfileId = '10000000-0000-0000-0000-000000000003';

  const adminUserId = '00000000-0000-0000-0000-000000000004';
  const adminProfileId = '10000000-0000-0000-0000-000000000004';

  const proj1Id = '20000000-0000-0000-0000-000000000001';
  const proj2Id = '20000000-0000-0000-0000-000000000002';
  const proj3Id = '20000000-0000-0000-0000-000000000003';

  return {
    auth_users: [
      {
        id: saranUserId,
        email: 'saran@pathfolio.dev',
        password_hash: saranPasswordHash,
        provider: 'email',
        user_metadata: { first_name: 'Saran', last_name: 'Kumar', role: 'student' },
        created_at: tenDaysAgo,
      },
      {
        id: alexUserId,
        email: 'alex.rivera@example.com',
        password_hash: demoPasswordHash,
        provider: 'email',
        user_metadata: { first_name: 'Alex', last_name: 'Rivera', role: 'student' },
        created_at: tenDaysAgo,
      },
      {
        id: samUserId,
        email: 'samantha.chen@example.com',
        password_hash: demoPasswordHash,
        provider: 'email',
        user_metadata: { first_name: 'Samantha', last_name: 'Chen', role: 'student' },
        created_at: tenDaysAgo,
      },
      {
        id: recruiterUserId,
        email: 'recruiter@techcorp.example.com',
        password_hash: demoPasswordHash,
        provider: 'email',
        user_metadata: { first_name: 'Marcus', last_name: 'Vance', role: 'recruiter' },
        created_at: tenDaysAgo,
      },
      {
        id: adminUserId,
        email: 'admin@platform.example.com',
        password_hash: demoPasswordHash,
        provider: 'email',
        user_metadata: { first_name: 'Sarah', last_name: 'Connor', role: 'admin' },
        created_at: tenDaysAgo,
      },
    ],
    profiles: [
      {
        id: saranProfileId,
        user_id: saranUserId,
        email: 'saran@pathfolio.dev',
        username: 'saran',
        role: 'student',
        first_name: 'Saran',
        last_name: 'Kumar',
        headline: 'Full-Stack Engineer & AI Systems Builder',
        bio: 'Computer Science student crafting scalable web platforms, real-time AI vision pipelines, and intuitive digital products.',
        avatar_url: '/images/avatar-saran.jpg',
        phone: '+91 98765 43210',
        location: 'Bengaluru, India',
        college: 'National Institute of Technology',
        department: 'Computer Science & Engineering',
        degree: 'bachelors',
        specialization: 'Artificial Intelligence & Distributed Systems',
        study_start_year: 2023,
        expected_graduation_year: 2027,
        career_interests: ['Full-Stack Engineering', 'AI/ML Systems', 'Cloud Architecture'],
        github_url: 'https://github.com/saran-dev',
        linkedin_url: 'https://linkedin.com/in/saran-dev',
        website_url: 'https://pathfolio.dev/saran',
        is_active: true,
        is_verified: true,
        created_at: tenDaysAgo,
        updated_at: twoDaysAgo,
      },
      {
        id: alexProfileId,
        user_id: alexUserId,
        email: 'alex.rivera@example.com',
        username: 'alexrivera',
        role: 'student',
        first_name: 'Alex',
        last_name: 'Rivera',
        headline: 'Backend & Cloud Infrastructure Student',
        bio: 'Building resilient APIs and cloud-native developer tooling.',
        avatar_url: '/images/avatar-saran.jpg',
        location: 'Austin, TX',
        college: 'University of Texas',
        department: 'Computer Science',
        degree: 'bachelors',
        expected_graduation_year: 2027,
        github_url: 'https://github.com/alexrivera',
        linkedin_url: 'https://linkedin.com/in/alexrivera',
        is_active: true,
        is_verified: true,
        created_at: tenDaysAgo,
        updated_at: fiveDaysAgo,
      },
      {
        id: samProfileId,
        user_id: samUserId,
        email: 'samantha.chen@example.com',
        username: 'samchen',
        role: 'student',
        first_name: 'Samantha',
        last_name: 'Chen',
        headline: 'Data Science & Product Design Student',
        bio: 'Turning complex datasets into clear human-centered experiences.',
        avatar_url: '/images/avatar-saran.jpg',
        location: 'Seattle, WA',
        college: 'University of Washington',
        department: 'Data Science',
        degree: 'masters',
        expected_graduation_year: 2026,
        is_active: true,
        is_verified: false,
        created_at: tenDaysAgo,
        updated_at: fiveDaysAgo,
      },
      {
        id: recruiterProfileId,
        user_id: recruiterUserId,
        email: 'recruiter@techcorp.example.com',
        username: 'marcusvance',
        role: 'recruiter',
        first_name: 'Marcus',
        last_name: 'Vance',
        headline: 'Technical Talent Partner at TechCorp',
        location: 'San Francisco, CA',
        is_active: true,
        is_verified: true,
        created_at: tenDaysAgo,
        updated_at: tenDaysAgo,
      },
      {
        id: adminProfileId,
        user_id: adminUserId,
        email: 'admin@platform.example.com',
        username: 'sarahadmin',
        role: 'admin',
        first_name: 'Sarah',
        last_name: 'Connor',
        headline: 'Platform Verification Administrator',
        location: 'Remote',
        is_active: true,
        is_verified: true,
        created_at: tenDaysAgo,
        updated_at: tenDaysAgo,
      },
    ],
    portfolio_settings: [
      {
        id: '30000000-0000-0000-0000-000000000010',
        profile_id: saranProfileId,
        visibility: 'public',
        custom_slug: 'saran',
        show_email: true,
        show_phone: true,
        allow_recruiter_contact: true,
        theme: 'dark',
        created_at: tenDaysAgo,
        updated_at: twoDaysAgo,
      },
      {
        id: '30000000-0000-0000-0000-000000000001',
        profile_id: alexProfileId,
        visibility: 'public',
        custom_slug: 'alex',
        show_email: true,
        show_phone: false,
        allow_recruiter_contact: true,
        theme: 'dark',
        created_at: tenDaysAgo,
        updated_at: fiveDaysAgo,
      },
      {
        id: '30000000-0000-0000-0000-000000000002',
        profile_id: samProfileId,
        visibility: 'public',
        custom_slug: 'sam',
        show_email: false,
        show_phone: false,
        allow_recruiter_contact: true,
        theme: 'dark',
        created_at: tenDaysAgo,
        updated_at: fiveDaysAgo,
      },
    ],
    projects: [
      {
        id: proj1Id,
        profile_id: saranProfileId,
        title: 'PlayX – Music Streaming Platform',
        description: 'A full-featured music streaming platform with playlists and AI recommendations.',
        type: 'personal',
        start_date: '2026-01-10',
        end_date: '2026-04-20',
        contribution: 'Architected Spring Boot microservices, audio streaming pipeline, and React player UI.',
        role: 'Full-Stack Developer',
        repository_url: 'https://github.com/saran-dev/playx-music-platform',
        project_url: 'https://playx.pathfolio.dev',
        thumbnail_url: '/images/project-playx.jpg',
        image_urls: ['/images/project-playx.jpg'],
        is_featured: true,
        is_private: false,
        status: 'completed',
        created_at: fiveDaysAgo,
        updated_at: twoDaysAgo,
      },
      {
        id: proj2Id,
        profile_id: saranProfileId,
        title: 'Digital Student Portfolio',
        description: 'A modern portfolio platform to showcase skills, projects and more.',
        type: 'academic',
        start_date: '2026-05-05',
        end_date: '2026-08-18',
        contribution: 'Designed dark glassmorphic dashboard, JWT auth, and automated PDF resume generator.',
        role: 'Lead Engineer',
        repository_url: 'https://github.com/saran-dev/digital-student-portfolio',
        project_url: 'https://pathfolio.dev',
        thumbnail_url: '/images/project-portfolio.jpg',
        image_urls: ['/images/project-portfolio.jpg'],
        is_featured: true,
        is_private: false,
        status: 'completed',
        created_at: fiveDaysAgo,
        updated_at: fiveDaysAgo,
      },
      {
        id: proj3Id,
        profile_id: saranProfileId,
        title: 'Smart Traffic Management',
        description: 'AI based system to monitor and manage traffic in real-time.',
        type: 'research',
        start_date: '2026-09-01',
        end_date: '2026-11-28',
        contribution: 'Trained vehicle density detection pipeline with OpenCV and adaptive signal controller.',
        role: 'AI/CV Engineer',
        repository_url: 'https://github.com/saran-dev/smart-traffic-ai',
        project_url: 'https://smart-traffic.pathfolio.dev',
        thumbnail_url: '/images/project-traffic.jpg',
        image_urls: ['/images/project-traffic.jpg'],
        is_featured: true,
        is_private: false,
        status: 'completed',
        created_at: tenDaysAgo,
        updated_at: tenDaysAgo,
      },
    ],
    project_technologies: [
      { id: 'pt-1', project_id: proj1Id, technology_name: 'Java' },
      { id: 'pt-2', project_id: proj1Id, technology_name: 'Spring Boot' },
      { id: 'pt-3', project_id: proj1Id, technology_name: 'React' },
      { id: 'pt-4', project_id: proj2Id, technology_name: 'React' },
      { id: 'pt-5', project_id: proj2Id, technology_name: 'Node.js' },
      { id: 'pt-6', project_id: proj2Id, technology_name: 'MongoDB' },
      { id: 'pt-7', project_id: proj3Id, technology_name: 'Python' },
      { id: 'pt-8', project_id: proj3Id, technology_name: 'OpenCV' },
      { id: 'pt-9', project_id: proj3Id, technology_name: 'AI' },
    ],
    skills: [
      {
        id: 'sk-1',
        profile_id: saranProfileId,
        name: 'Java',
        category: 'programming',
        proficiency_level: 'expert',
        proficiency_score: 90,
        years_of_experience: 3,
        created_at: tenDaysAgo,
      },
      {
        id: 'sk-2',
        profile_id: saranProfileId,
        name: 'React',
        category: 'frontend',
        proficiency_level: 'advanced',
        proficiency_score: 85,
        years_of_experience: 2.5,
        created_at: tenDaysAgo,
      },
      {
        id: 'sk-3',
        profile_id: saranProfileId,
        name: 'Python',
        category: 'programming',
        proficiency_level: 'advanced',
        proficiency_score: 80,
        years_of_experience: 3,
        created_at: tenDaysAgo,
      },
      {
        id: 'sk-4',
        profile_id: saranProfileId,
        name: 'Database',
        category: 'databases',
        proficiency_level: 'expert',
        proficiency_score: 88,
        years_of_experience: 2.5,
        created_at: tenDaysAgo,
      },
      {
        id: 'sk-5',
        profile_id: saranProfileId,
        name: 'Spring Boot',
        category: 'backend',
        proficiency_level: 'expert',
        proficiency_score: 92,
        years_of_experience: 2,
        created_at: fiveDaysAgo,
      },
      {
        id: 'sk-6',
        profile_id: saranProfileId,
        name: 'Node.js',
        category: 'backend',
        proficiency_level: 'expert',
        proficiency_score: 94,
        years_of_experience: 3,
        created_at: fiveDaysAgo,
      },
      {
        id: 'sk-7',
        profile_id: saranProfileId,
        name: 'MongoDB',
        category: 'databases',
        proficiency_level: 'expert',
        proficiency_score: 91,
        years_of_experience: 2,
        created_at: fiveDaysAgo,
      },
      {
        id: 'sk-8',
        profile_id: saranProfileId,
        name: 'OpenCV',
        category: 'tools',
        proficiency_level: 'advanced',
        proficiency_score: 90,
        years_of_experience: 1.5,
        created_at: fiveDaysAgo,
      },
      {
        id: 'sk-9',
        profile_id: saranProfileId,
        name: 'TypeScript',
        category: 'programming',
        proficiency_level: 'expert',
        proficiency_score: 93,
        years_of_experience: 2,
        created_at: twoDaysAgo,
      },
      {
        id: 'sk-10',
        profile_id: saranProfileId,
        name: 'Docker',
        category: 'devops',
        proficiency_level: 'expert',
        proficiency_score: 95,
        years_of_experience: 2,
        created_at: twoDaysAgo,
      },
      {
        id: 'sk-11',
        profile_id: saranProfileId,
        name: 'Express.js',
        category: 'backend',
        proficiency_level: 'expert',
        proficiency_score: 92,
        years_of_experience: 3,
        created_at: twoDaysAgo,
      },
    ],
    certificates: [],
    internships: [
      {
        id: 'int-1',
        profile_id: saranProfileId,
        company_name: 'TechNova Labs',
        role_title: 'Software Engineering Intern',
        description: 'Built scalable Node.js microservices, React telemetry dashboards, and optimized SQL queries reducing API latency by 35%.',
        start_date: '2026-05-01',
        end_date: '2026-08-31',
        is_current: false,
        skills_gained: ['Node.js', 'React', 'PostgreSQL', 'Docker'],
        location: 'Bengaluru, India (Hybrid)',
        certificate_url: null,
        verification_status: 'verified',
        is_private: false,
        created_at: fiveDaysAgo,
      },
    ],
    achievements: [
      {
        id: 'ach-1',
        profile_id: saranProfileId,
        title: 'National Smart City AI Hackathon Winner',
        category: 'hackathon',
        issuer: 'Ministry of Electronics & IT',
        date_awarded: '2026-10-15',
        description: 'Awarded 1st place among 250+ teams for real-time Smart Traffic Management computer vision architecture.',
        verification_status: 'verified',
        is_private: false,
        created_at: fiveDaysAgo,
      },
    ],
    publications: [],
    patents: [],
    education: [
      {
        id: 'edu-1',
        profile_id: saranProfileId,
        institution: 'National Institute of Technology',
        degree_type: 'bachelors',
        field_of_study: 'Computer Science & Engineering',
        start_date: '2023-08-01',
        end_date: '2027-05-30',
        gpa: 9.1,
        max_gpa: 10.0,
        is_current: true,
        description: 'Specialization in Artificial Intelligence & Distributed Systems. Dean\'s Merit List.',
        created_at: tenDaysAgo,
      },
    ],
    audit_logs: [
      {
        id: 'log-1',
        user_id: saranUserId,
        action: 'project_updated',
        entity_type: 'project',
        entity_id: proj1Id,
        details: { title: 'Project updated: PlayX', projectTitle: 'PlayX – Music Streaming Platform' },
        created_at: twoDaysAgo,
      },
      {
        id: 'log-2',
        user_id: saranUserId,
        action: 'skill_added',
        entity_type: 'skill',
        entity_id: 'sk-11',
        details: { title: 'Skill added: Express.js (92%)' },
        created_at: fiveDaysAgo,
      },
      {
        id: 'log-3',
        user_id: saranUserId,
        action: 'internship_verified',
        entity_type: 'internship',
        entity_id: 'int-1',
        details: { title: 'Experience verified: TechNova Labs' },
        created_at: tenDaysAgo,
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        user_id: saranUserId,
        title: 'Project updated: PlayX',
        message: 'Your PlayX – Music Streaming Platform showcase was updated and featured.',
        type: 'project',
        is_read: false,
        created_at: twoDaysAgo,
      },
      {
        id: 'notif-2',
        user_id: saranUserId,
        title: 'Experience Verified',
        message: 'TechNova Labs Software Engineering Intern credential was verified.',
        type: 'verification',
        is_read: false,
        created_at: fiveDaysAgo,
      },
    ],
    contact_messages: [],
    password_resets: [],
    uploaded_files: [],
    recruiter_profiles: [],
    verification_records: [],
  };
}

class LocalJsonStore {
  constructor() {
    this.data = null;
  }

  _ensureLoaded() {
    if (this.data) return;
    try {
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
      } else {
        this.data = createInitialSeedData();
        this._save();
      }
    } catch (err) {
      logger.warn({ err: err.message }, 'Failed loading local DB file, initializing fresh seed');
      this.data = createInitialSeedData();
      this._save();
    }
  }

  _save() {
    try {
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      logger.error({ err: err.message }, 'Failed writing local DB file');
    }
  }

  getTable(table) {
    this._ensureLoaded();
    if (!Array.isArray(this.data[table])) {
      this.data[table] = [];
    }
    return this.data[table];
  }

  setTable(table, rows) {
    this._ensureLoaded();
    this.data[table] = rows;
    this._save();
  }

  save() {
    this._save();
  }
}

export const localStore = new LocalJsonStore();

function matchPattern(value, pattern) {
  if (value === null || value === undefined) return false;
  const str = String(value).toLowerCase();
  const pat = String(pattern).toLowerCase();
  if (!pat.includes('%')) {
    return str === pat;
  }
  const escaped = pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*');
  return new RegExp(`^${escaped}$`, 'i').test(String(value));
}

function parseOrCondition(expr) {
  // e.g. "first_name.ilike.%q%,last_name.ilike.%q%"
  const parts = expr.split(',').map(s => s.trim()).filter(Boolean);
  return (row) => {
    return parts.some((part) => {
      const firstDot = part.indexOf('.');
      if (firstDot === -1) return false;
      const field = part.slice(0, firstDot);
      const rest = part.slice(firstDot + 1);
      const secondDot = rest.indexOf('.');
      if (secondDot === -1) return false;
      const op = rest.slice(0, secondDot);
      const val = rest.slice(secondDot + 1);
      const rowVal = row[field];
      if (op === 'ilike') return matchPattern(rowVal, val);
      if (op === 'eq') return String(rowVal) === String(val);
      return false;
    });
  };
}

class LocalQueryBuilder {
  constructor(table) {
    this.table = table;
    this.operation = 'select';
    this.selectSpec = '*';
    this.selectOptions = {};
    this.filters = [];
    this.orders = [];
    this.rangeBounds = null;
    this.limitCount = null;
    this.payload = null;
    this.upsertOptions = {};
    this.singleMode = null; // 'single' | 'maybeSingle'
  }

  select(spec = '*', options = {}) {
    if (this.operation === 'select') {
      this.selectSpec = spec;
      this.selectOptions = options || {};
    } else {
      // Returning from insert/update/upsert
      this.selectSpec = spec;
    }
    return this;
  }

  insert(rows) {
    this.operation = 'insert';
    this.payload = Array.isArray(rows) ? rows : [rows];
    this._wasArrayInsert = Array.isArray(rows);
    return this;
  }

  upsert(rows, options = {}) {
    this.operation = 'upsert';
    this.payload = Array.isArray(rows) ? rows : [rows];
    this._wasArrayInsert = Array.isArray(rows);
    this.upsertOptions = options || {};
    return this;
  }

  update(updates) {
    this.operation = 'update';
    this.payload = updates;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  eq(col, val) {
    this.filters.push({ type: 'eq', col, val });
    return this;
  }

  neq(col, val) {
    this.filters.push({ type: 'neq', col, val });
    return this;
  }

  ilike(col, val) {
    this.filters.push({ type: 'ilike', col, val });
    return this;
  }

  gte(col, val) {
    this.filters.push({ type: 'gte', col, val });
    return this;
  }

  lte(col, val) {
    this.filters.push({ type: 'lte', col, val });
    return this;
  }

  in(col, arr) {
    this.filters.push({ type: 'in', col, val: arr });
    return this;
  }

  or(expr) {
    this.filters.push({ type: 'or', fn: parseOrCondition(expr) });
    return this;
  }

  order(col, { ascending = true } = {}) {
    this.orders.push({ col, ascending });
    return this;
  }

  range(from, to) {
    this.rangeBounds = [from, to];
    return this;
  }

  limit(n) {
    this.limitCount = n;
    return this;
  }

  single() {
    this.singleMode = 'single';
    return this;
  }

  maybeSingle() {
    this.singleMode = 'maybeSingle';
    return this;
  }

  _hydrateRow(row) {
    const cloned = { ...row };
    if (this.selectSpec && this.selectSpec.includes('portfolio_settings')) {
      const settings = localStore
        .getTable('portfolio_settings')
        .filter((s) => s.profile_id === row.id);
      cloned.portfolio_settings = settings;
    }
    if (this.selectSpec && this.selectSpec.includes('project_technologies')) {
      const techs = localStore
        .getTable('project_technologies')
        .filter((t) => t.project_id === row.id);
      cloned.project_technologies = techs;
    }
    return cloned;
  }

  _matchesFilters(hydratedRow) {
    for (const f of this.filters) {
      if (f.type === 'or') {
        if (!f.fn(hydratedRow)) return false;
        continue;
      }

      let actual;
      if (f.col.includes('.')) {
        const [rel, field] = f.col.split('.');
        const relVal = hydratedRow[rel];
        if (Array.isArray(relVal)) {
          const matchedRel = relVal.some((item) => item?.[field] === f.val);
          if (f.type === 'eq' && !matchedRel) return false;
          continue;
        }
        actual = relVal?.[field];
      } else {
        actual = hydratedRow[f.col];
      }

      if (f.type === 'eq') {
        if (actual !== f.val) return false;
      } else if (f.type === 'neq') {
        if (actual === f.val) return false;
      } else if (f.type === 'ilike') {
        if (!matchPattern(actual, f.val)) return false;
      } else if (f.type === 'gte') {
        if (actual === null || actual === undefined || actual < f.val) return false;
      } else if (f.type === 'lte') {
        if (actual === null || actual === undefined || actual > f.val) return false;
      } else if (f.type === 'in') {
        if (!Array.isArray(f.val) || !f.val.includes(actual)) return false;
      }
    }

    // Handle !inner join requirement (e.g. portfolio_settings!inner(*))
    if (this.selectSpec && this.selectSpec.includes('portfolio_settings!inner')) {
      if (!Array.isArray(hydratedRow.portfolio_settings) || hydratedRow.portfolio_settings.length === 0) {
        return false;
      }
    }

    return true;
  }

  _execute() {
    try {
      const rows = localStore.getTable(this.table);
      const nowIso = new Date().toISOString();

      if (this.operation === 'insert') {
        const inserted = this.payload.map((item) => {
          const rec = {
            id: item.id || crypto.randomUUID(),
            ...item,
            created_at: item.created_at || nowIso,
            updated_at: item.updated_at || nowIso,
          };
          rows.push(rec);
          return this._hydrateRow(rec);
        });
        localStore.save();
        if (this.singleMode) {
          return { data: inserted[0] || null, error: null };
        }
        return { data: inserted, error: null };
      }

      if (this.operation === 'upsert') {
        const conflictKey = this.upsertOptions.onConflict || 'id';
        const upserted = this.payload.map((item) => {
          const existingIdx = rows.findIndex((r) => r[conflictKey] === item[conflictKey] && item[conflictKey] !== undefined);
          if (existingIdx !== -1) {
            rows[existingIdx] = {
              ...rows[existingIdx],
              ...item,
              updated_at: nowIso,
            };
            return this._hydrateRow(rows[existingIdx]);
          }
          const rec = {
            id: item.id || crypto.randomUUID(),
            ...item,
            created_at: item.created_at || nowIso,
            updated_at: item.updated_at || nowIso,
          };
          rows.push(rec);
          return this._hydrateRow(rec);
        });
        localStore.save();
        if (this.singleMode) {
          return { data: upserted[0] || null, error: null };
        }
        return { data: upserted, error: null };
      }

      if (this.operation === 'update') {
        const updated = [];
        for (let i = 0; i < rows.length; i++) {
          const hydrated = this._hydrateRow(rows[i]);
          if (this._matchesFilters(hydrated)) {
            rows[i] = {
              ...rows[i],
              ...this.payload,
              updated_at: nowIso,
            };
            updated.push(this._hydrateRow(rows[i]));
          }
        }
        localStore.save();
        if (this.singleMode === 'single') {
          return updated[0]
            ? { data: updated[0], error: null }
            : { data: null, error: { message: 'Record not found' } };
        }
        if (this.singleMode === 'maybeSingle') {
          return { data: updated[0] || null, error: null };
        }
        return { data: updated, error: null };
      }

      if (this.operation === 'delete') {
        const remaining = [];
        const deleted = [];
        for (const row of rows) {
          const hydrated = this._hydrateRow(row);
          if (this._matchesFilters(hydrated)) {
            deleted.push(hydrated);
          } else {
            remaining.push(row);
          }
        }
        localStore.setTable(this.table, remaining);
        return { data: deleted, error: null };
      }

      // SELECT
      let result = rows.map((r) => this._hydrateRow(r)).filter((r) => this._matchesFilters(r));

      if (this.orders.length > 0) {
        result.sort((a, b) => {
          for (const ord of this.orders) {
            const va = a[ord.col];
            const vb = b[ord.col];
            if (va === vb) continue;
            if (va === null || va === undefined) return ord.ascending ? 1 : -1;
            if (vb === null || vb === undefined) return ord.ascending ? -1 : 1;
            if (va < vb) return ord.ascending ? -1 : 1;
            if (va > vb) return ord.ascending ? 1 : -1;
          }
          return 0;
        });
      }

      const totalCount = result.length;

      if (this.rangeBounds) {
        result = result.slice(this.rangeBounds[0], this.rangeBounds[1] + 1);
      } else if (this.limitCount !== null) {
        result = result.slice(0, this.limitCount);
      }

      if (this.singleMode === 'single') {
        if (result.length === 0) {
          return { data: null, error: { message: 'Row not found' } };
        }
        return { data: result[0], error: null, count: totalCount };
      }

      if (this.singleMode === 'maybeSingle') {
        return { data: result[0] || null, error: null, count: totalCount };
      }

      return {
        data: result,
        error: null,
        count: this.selectOptions.count === 'exact' ? totalCount : undefined,
      };
    } catch (err) {
      return { data: null, error: { message: err.message } };
    }
  }

  then(resolve, reject) {
    return Promise.resolve(this._execute()).then(resolve, reject);
  }
}

export function createLocalSupabaseClient(jwtSecret) {
  return {
    from(table) {
      return new LocalQueryBuilder(table);
    },
    auth: {
      async signUp({ email, password, options = {} }) {
        const cleanEmail = email.trim().toLowerCase();
        const users = localStore.getTable('auth_users');
        if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
          return {
            data: { user: null, session: null },
            error: { message: 'User already registered', status: 422 },
          };
        }

        const userId = crypto.randomUUID();
        const passwordHash = await bcrypt.hash(password, 10);
        const metadata = options.data || {};
        const newUser = {
          id: userId,
          email: cleanEmail,
          password_hash: passwordHash,
          provider: 'email',
          user_metadata: metadata,
          created_at: new Date().toISOString(),
        };
        users.push(newUser);
        localStore.save();

        return {
          data: {
            user: {
              id: userId,
              email: cleanEmail,
              user_metadata: metadata,
            },
            session: null, // AuthService or caller issues JWT via jwtSecret
          },
          error: null,
        };
      },
      async signInWithPassword({ email, password }) {
        const cleanEmail = email.trim().toLowerCase();
        const users = localStore.getTable('auth_users');
        const user = users.find((u) => u.email.toLowerCase() === cleanEmail);
        if (!user || !user.password_hash) {
          return { data: { user: null, session: null }, error: { message: 'Invalid login credentials' } };
        }
        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) {
          return { data: { user: null, session: null }, error: { message: 'Invalid login credentials' } };
        }
        return {
          data: {
            user: {
              id: user.id,
              email: user.email,
              user_metadata: user.user_metadata || {},
            },
            session: {
              access_token: 'local-supabase-token',
              refresh_token: 'local-refresh-token',
              expires_in: 604800,
            },
          },
          error: null,
        };
      },
      async signOut() {
        return { error: null };
      },
      async getUser() {
        return { data: { user: null }, error: { message: 'Use local JWT verification' } };
      },
    },
    storage: {
      from(bucket) {
        return {
          async upload(storagePath, buffer) {
            const uploadDir = path.resolve(process.cwd(), 'public', 'uploads', bucket);
            const fullPath = path.join(uploadDir, storagePath);
            fs.mkdirSync(path.dirname(fullPath), { recursive: true });
            fs.writeFileSync(fullPath, buffer);
            return { data: { path: storagePath }, error: null };
          },
          getPublicUrl(storagePath) {
            return { data: { publicUrl: `/uploads/${bucket}/${storagePath}` } };
          },
          async createSignedUrl(storagePath) {
            return { data: { signedUrl: `/uploads/${bucket}/${storagePath}` }, error: null };
          },
          async remove(paths) {
            for (const p of paths || []) {
              const fullPath = path.resolve(process.cwd(), 'public', 'uploads', bucket, p);
              if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
            }
            return { data: paths, error: null };
          },
        };
      },
    },
  };
}
