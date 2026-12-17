import crypto from 'crypto';
import {
  ProfileRepository,
  ProjectRepository,
  SkillRepository,
  CertificateRepository,
  InternshipRepository,
  AchievementRepository,
  EducationRepository,
} from '../repositories/index.js';
import { localStore } from '../config/localStore.js';
import { isLocalFallbackMode } from '../config/supabase.js';

const LEVEL_TO_SCORE = {
  expert: 92,
  advanced: 85,
  intermediate: 75,
  beginner: 55,
};

function formatRelativeTime(isoDate) {
  if (!isoDate) return 'Recently';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months === 1 ? '' : 's'} ago`;
}

export class DashboardService {
  static async resolveProfile(user) {
    let profile = await ProfileRepository.findByUserId(user.id, true);
    if (!profile) {
      profile = await ProfileRepository.upsert(
        {
          user_id: user.id,
          email: user.email,
          role: user.role || 'student',
          first_name: user.email?.split('@')[0] || 'User',
          last_name: '',
          avatar_url: '/images/avatar-saran.jpg',
          is_active: true,
        },
        true
      );
    }
    return profile;
  }

  static async getSummary(user) {
    const profile = await this.resolveProfile(user);
    const profileId = profile.id || user.id;

    const [projects, skills, certificates, internships, achievements, education] = await Promise.all([
      ProjectRepository.findByProfileId(profileId, {}, true).catch(() => []),
      SkillRepository.findByProfileId(profileId, {}, true).catch(() => []),
      CertificateRepository.findByProfileId(profileId, {}, true).catch(() => []),
      InternshipRepository.findByProfileId(profileId, {}, true).catch(() => []),
      AchievementRepository.findByProfileId(profileId, {}, true).catch(() => []),
      EducationRepository.findByProfileId(profileId, true).catch(() => []),
    ]);

    const featured = projects.filter((p) => p.isFeatured || p.is_featured);
    const featuredProjects = (featured.length > 0 ? featured : projects).slice(0, 3);

    const scoredSkills = skills.map((s) => {
      const score =
        typeof s.proficiency_score === 'number'
          ? s.proficiency_score
          : LEVEL_TO_SCORE[(s.proficiency_level || s.proficiencyLevel || 'intermediate').toLowerCase()] || 75;
      return {
        id: s.id,
        name: s.name,
        category: s.category,
        proficiencyLevel: s.proficiency_level || s.proficiencyLevel || 'intermediate',
        score,
      };
    });

    const averageScore =
      scoredSkills.length > 0
        ? Math.round(scoredSkills.reduce((acc, s) => acc + s.score, 0) / scoredSkills.length)
        : 0;

    // Sort core skills oldest-first so foundational skills (e.g. Java, React, Python, Database) lead the overview
    const sortedForOverview = [...skills].sort(
      (a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0)
    );
    const topOverview = sortedForOverview.slice(0, 4).map((s) => {
      const match = scoredSkills.find((item) => item.id === s.id);
      return match;
    });

    let recentActivity = [];
    let notifications = [];
    let messages = [];

    if (isLocalFallbackMode()) {
      const logs = localStore
        .getTable('audit_logs')
        .filter((l) => l.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 8);

      recentActivity = logs.map((l) => ({
        id: l.id,
        title: l.details?.title || `${l.entity_type || 'Portfolio'} ${l.action || 'updated'}`,
        entityType: l.entity_type || 'project',
        entityId: l.entity_id || null,
        createdAt: l.created_at,
        relativeTime: formatRelativeTime(l.created_at),
      }));

      notifications = localStore
        .getTable('notifications')
        .filter((n) => n.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 15);

      messages = localStore
        .getTable('contact_messages')
        .filter((m) => m.recipient_profile_id === profileId || m.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    const settings = Array.isArray(profile.portfolio_settings)
      ? profile.portfolio_settings[0] || {}
      : profile.portfolio_settings || {};

    const latestEdu = Array.isArray(education) && education.length > 0 ? education[0] : null;
    const gpaValue = latestEdu?.gpa !== undefined && latestEdu?.gpa !== null ? latestEdu.gpa : 3.9;
    const gpaMax = latestEdu?.max_gpa || 4.0;

    return {
      profile: {
        id: profile.id,
        userId: profile.user_id,
        email: profile.email || user.email,
        username: profile.username || settings.custom_slug || 'user',
        role: profile.role || user.role,
        firstName: profile.first_name || 'User',
        lastName: profile.last_name || '',
        fullName: `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'User',
        headline: profile.headline || '',
        bio: profile.bio || '',
        avatarUrl: profile.avatar_url || '/images/avatar-saran.jpg',
        phone: profile.phone || '',
        location: profile.location || '',
        college: profile.college || '',
        department: profile.department || '',
        degree: profile.degree || '',
        specialization: profile.specialization || '',
        studyStartYear: profile.study_start_year || null,
        expectedGraduationYear: profile.expected_graduation_year || null,
        careerInterests: profile.career_interests || [],
        githubUrl: profile.github_url || '',
        linkedinUrl: profile.linkedin_url || '',
        websiteUrl: profile.website_url || '',
        personalQuote: settings.personal_quote || 'A better me creates a brighter tomorrow.',
        isVerified: Boolean(profile.is_verified),
        settings,
      },
      stats: {
        projects: {
          count: projects.length,
          display: String(projects.length),
          delta: projects.length > 0 ? `+${Math.min(projects.length, 2)} this month` : 'Start building',
        },
        skills: {
          count: skills.length,
          display: String(skills.length),
          delta: skills.length > 0 ? `+${Math.min(skills.length, 3)} this month` : 'Add skills',
        },
        certificates: {
          count: certificates.length,
          display: String(certificates.length),
          delta: certificates.length > 0 ? `+${Math.min(certificates.length, 2)} this month` : 'Add certificates',
        },
        experience: {
          count: internships.length,
          display: String(internships.length),
          delta: internships.length > 0 ? `+${Math.min(internships.length, 2)} active` : 'Add experience',
        },
        gpa: {
          value: gpaValue,
          max: gpaMax,
          display: String(gpaValue),
          note: 'Keep it up!',
        },
      },
      featuredProjects,
      projects,
      skills: scoredSkills,
      skillsOverview: {
        averageScore,
        topSkills: topOverview,
      },
      certificates,
      internships,
      achievements,
      education,
      recentActivity,
      notifications,
      unreadNotifications: notifications.filter((n) => !n.is_read).length,
      messages,
    };
  }

  static async globalSearch(user, queryText) {
    const q = (queryText || '').trim().toLowerCase();
    const profile = await this.resolveProfile(user);
    const profileId = profile.id || user.id;

    if (!q) {
      return { results: [], total: 0 };
    }

    const [projects, skills, certificates, internships] = await Promise.all([
      ProjectRepository.findByProfileId(profileId, {}, true).catch(() => []),
      SkillRepository.findByProfileId(profileId, {}, true).catch(() => []),
      CertificateRepository.findByProfileId(profileId, {}, true).catch(() => []),
      InternshipRepository.findByProfileId(profileId, {}, true).catch(() => []),
    ]);

    const results = [];

    projects.forEach((p) => {
      const techs = Array.isArray(p.technologies) ? p.technologies.join(' ') : '';
      if (
        `${p.title} ${p.description} ${techs}`.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'project',
          tab: 'projects',
          id: p.id,
          title: p.title,
          subtitle: p.description,
          badge: 'Project',
        });
      }
    });

    skills.forEach((s) => {
      if (`${s.name} ${s.category}`.toLowerCase().includes(q)) {
        results.push({
          type: 'skill',
          tab: 'skills',
          id: s.id,
          title: s.name,
          subtitle: `${s.category} · ${s.proficiency_level || 'intermediate'}`,
          badge: 'Skill',
        });
      }
    });

    certificates.forEach((c) => {
      if (`${c.title} ${c.issuer || ''}`.toLowerCase().includes(q)) {
        results.push({
          type: 'certificate',
          tab: 'certificates',
          id: c.id,
          title: c.title,
          subtitle: c.issuer || 'Certificate',
          badge: 'Certificate',
        });
      }
    });

    internships.forEach((i) => {
      if (`${i.company || ''} ${i.role || ''} ${i.description || ''}`.toLowerCase().includes(q)) {
        results.push({
          type: 'experience',
          tab: 'experience',
          id: i.id,
          title: `${i.role || 'Intern'} @ ${i.company || ''}`,
          subtitle: i.description || '',
          badge: 'Experience',
        });
      }
    });

    return { results, total: results.length };
  }

  static async markNotificationsRead(user) {
    if (isLocalFallbackMode()) {
      const notifications = localStore.getTable('notifications');
      notifications.forEach((n) => {
        if (n.user_id === user.id) n.is_read = true;
      });
      localStore.save();
    }
    return { updated: true };
  }

  static async logActivity(userId, action, entityType, entityId, title) {
    if (!isLocalFallbackMode()) return;
    const nowIso = new Date().toISOString();
    localStore.getTable('audit_logs').unshift({
      id: crypto.randomUUID(),
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId || null,
      details: { title },
      created_at: nowIso,
    });
    localStore.getTable('notifications').unshift({
      id: crypto.randomUUID(),
      user_id: userId,
      title,
      message: `Activity recorded: ${title}`,
      type: entityType || 'info',
      is_read: false,
      created_at: nowIso,
    });
    localStore.save();
  }

  static async submitContactMessage(user, body) {
    const profile = await this.resolveProfile(user);
    const nowIso = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      user_id: user.id,
      recipient_profile_id: profile.id || user.id,
      sender_name: body.senderName.trim(),
      sender_email: body.senderEmail.trim().toLowerCase(),
      subject: body.subject.trim(),
      message: body.message.trim(),
      status: 'received',
      created_at: nowIso,
    };

    if (isLocalFallbackMode()) {
      localStore.getTable('contact_messages').unshift(record);
      localStore.getTable('notifications').unshift({
        id: crypto.randomUUID(),
        user_id: user.id,
        title: `New message from ${record.sender_name}`,
        message: record.subject,
        type: 'contact',
        is_read: false,
        created_at: nowIso,
      });
      localStore.save();
    }

    return record;
  }

  static async updateThemePreference(user, theme) {
    const profile = await this.resolveProfile(user);
    if (profile?.id) {
      await ProfileRepository.updateSettings(profile.id, { theme: theme === 'light' ? 'light' : 'dark' }, true);
    }
    return { theme: theme === 'light' ? 'light' : 'dark' };
  }
}
