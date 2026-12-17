import { SkillForm } from './components/SkillForm.js';
import { SkillList } from './components/SkillList.js';
import { ProjectForm } from './components/ProjectForm.js';
import { ProjectCard } from './components/ProjectCard.js';
import { ConfirmDialog } from './components/ConfirmDialog.js';
import { CertificateForm } from './components/CertificateForm.js';
import { AchievementCards } from './components/AchievementCards.js';
import {
  InternshipForm,
  AchievementForm,
  PublicationForm,
  PatentForm,
  DetailViewModal,
} from './components/AchievementForms.js';

// Development personas for instant switching, cross-student privacy testing, and admin verification
const PERSONAS = {
  alex: {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Alex Rivera (Student 1)',
    email: 'alex.rivera@example.com',
    role: 'student',
  },
  sam: {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Samantha Chen (Student 2)',
    email: 'samantha.chen@example.com',
    role: 'student',
  },
  admin: {
    id: '00000000-0000-0000-0000-000000000004',
    name: 'Sarah Connor (Admin Verifier)',
    email: 'admin@platform.example.com',
    role: 'admin',
  },
  recruiter: {
    id: '00000000-0000-0000-0000-000000000003',
    name: 'Marcus Vance (Recruiter)',
    email: 'recruiter@techcorp.example.com',
    role: 'recruiter',
  },
};

class PortfolioApp {
  constructor() {
    this.currentPersonaKey = 'alex';
    this.skills = [];
    this.projects = [];
    this.certificates = [];
    this.internships = [];
    this.achievements = [];
    this.publications = [];
    this.patents = [];
    this.activeTab = 'projects';
    this.tokens = {};

    this.init();
  }

  async init() {
    this._bindGlobalEvents();
    await this._generateTokens();
    await this.refreshData();
  }

  // Fetch verified JWT dev tokens signed by backend server
  async _generateTokens() {
    for (const key of Object.keys(PERSONAS)) {
      try {
        const res = await fetch(`/api/auth/dev-token?user=${key}`);
        if (res.ok) {
          const json = await res.json();
          if (json?.data?.token) {
            this.tokens[key] = json.data.token;
          }
        }
      } catch (err) {
        console.warn(`Could not fetch dev-token for ${key}:`, err);
      }
    }
  }

  get currentPersona() {
    return PERSONAS[this.currentPersonaKey] || PERSONAS.alex;
  }

  get currentToken() {
    return this.tokens[this.currentPersonaKey] || '';
  }

  get isAdmin() {
    return this.currentPersona.role === 'admin';
  }

  get isRecruiter() {
    return this.currentPersona.role === 'recruiter';
  }

  async apiRequest(endpoint, options = {}) {
    const headers = {
      'Authorization': `Bearer ${this.currentToken}`,
      ...(options.headers || {}),
    };

    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(endpoint, { ...options, headers });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errMsg = json?.error?.message || json?.message || `Request failed with status ${res.status}`;
      throw new Error(errMsg);
    }

    return json.data;
  }

  async uploadFile(formData) {
    const headers = {
      'Authorization': `Bearer ${this.currentToken}`,
    };
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers,
      body: formData,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = json?.error?.message || json?.message || `Upload failed with status ${res.status}`;
      throw new Error(errMsg);
    }
    return json.data;
  }

    const isRecruiter = this.isRecruiter;
    const isAdmin = this.isAdmin;

    // Toggle recruiter & admin tab visibility
    const recruiterTabBtn = document.getElementById('tab-recruiter-btn');
    const adminTabBtn = document.getElementById('tab-admin-btn');
    if (recruiterTabBtn) recruiterTabBtn.style.display = (isRecruiter || isAdmin) ? 'inline-flex' : 'none';
    if (adminTabBtn) adminTabBtn.style.display = isAdmin ? 'inline-flex' : 'none';

    // Hide creation buttons for recruiters (recruiters cannot edit student data)
    document.querySelectorAll('[id^="top-add-"]').forEach(btn => {
      btn.style.display = isRecruiter ? 'none' : 'inline-block';
    });

    if (isRecruiter) {
      if (this.activeTab !== 'recruiter') {
        recruiterTabBtn?.click();
      }
      return this.searchRecruiterCandidates();
    }

    if (isAdmin && this.activeTab === 'admin') {
      return this.loadAdminDashboard();
    }

    const loader = document.getElementById('loading-indicator');
    if (loader) loader.style.display = 'block';

    try {
      const [skills, projects, certs, interns, achieves, pubs, pats] = await Promise.all([
        this.apiRequest('/api/skills').catch(() => []),
        this.apiRequest('/api/projects').catch(() => []),
        this.apiRequest('/api/certificates').catch(() => []),
        this.apiRequest('/api/internships').catch(() => []),
        this.apiRequest('/api/achievements').catch(() => []),
        this.apiRequest('/api/publications').catch(() => []),
        this.apiRequest('/api/patents').catch(() => []),
      ]);

      this.skills = skills || [];
      this.projects = projects || [];
      this.certificates = certs || [];
      this.internships = interns || [];
      this.achievements = achieves || [];
      this.publications = pubs || [];
      this.patents = pats || [];

      this.renderSkills();
      this.renderProjects();
      this.renderCertificates();
      this.renderInternships();
      this.renderAchievements();
      this.renderPublications();
      this.renderPatents();
      this.updateBadges();
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      if (loader) loader.style.display = 'none';
    }
  }

  updateBadges() {
    const update = (id, count) => {
      const badge = document.getElementById(id);
      if (badge) badge.textContent = count;
    };
    update('skills-count-badge', this.skills.length);
    update('projects-count-badge', this.projects.length);
    update('certificates-count-badge', this.certificates.length);
    update('internships-count-badge', this.internships.length);
    update('achievements-count-badge', this.achievements.length);
    update('publications-count-badge', this.publications.length);
    update('patents-count-badge', this.patents.length);
  }

  // --- Skills ---
  renderSkills() {
    const container = document.getElementById('skills-view-container');
    if (!container) return;
    container.innerHTML = '';
    const list = new SkillList({
      skills: this.skills,
      onAdd: () => this.openSkillModal(),
      onEdit: (skill) => this.openSkillModal(skill),
      onDelete: (skill) => this.confirmDelete(skill, 'skills', skill.name),
    });
    container.appendChild(list.render());
  }

  openSkillModal(skill = null) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    modalTitle.textContent = skill ? 'Edit Skill' : 'Add New Skill';
    modalBody.innerHTML = '';

    const form = new SkillForm({
      initialData: skill,
      onCancel: () => this.closeModal(),
      onSubmit: async (data) => {
        if (skill) {
          await this.apiRequest(`/api/skills/${skill.id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
          });
          this.showToast('Skill updated successfully', 'success');
        } else {
          await this.apiRequest('/api/skills', {
            method: 'POST',
            body: JSON.stringify(data),
          });
          this.showToast('Skill added to your portfolio', 'success');
        }
        this.closeModal();
        await this.refreshData();
      },
    });

    modalBody.appendChild(form.render());
    modal.classList.add('active');
  }

  // --- Projects ---
  renderProjects() {
    const container = document.getElementById('projects-grid-container');
    if (!container) return;
    container.innerHTML = '';

    if (this.projects.length === 0) {
      container.appendChild(this._renderEmptyState('🚀', 'No projects showcased yet', 'Add software artifacts, capstones, and open-source contributions.', () => this.openProjectModal()));
      return;
    }

    this.projects.forEach(project => {
      const card = new ProjectCard({
        project,
        onEdit: (p) => this.openProjectModal(p),
        onDelete: (p) => this.confirmDelete(p, 'projects', p.title),
      });
      container.appendChild(card.render());
    });
  }

  openProjectModal(project = null) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    modalTitle.textContent = project ? 'Edit Project' : 'Create New Project';
    modalBody.innerHTML = '';

    const form = new ProjectForm({
      initialData: project,
      onCancel: () => this.closeModal(),
      onSubmit: async (data) => {
        if (project) {
          await this.apiRequest(`/api/projects/${project.id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
          });
          this.showToast('Project updated successfully', 'success');
        } else {
          await this.apiRequest('/api/projects', {
            method: 'POST',
            body: JSON.stringify(data),
          });
          this.showToast('Project created and showcased', 'success');
        }
        this.closeModal();
        await this.refreshData();
      },
    });

    modalBody.appendChild(form.render());
    modal.classList.add('active');
  }

  // --- Certificates ---
  renderCertificates() {
    const container = document.getElementById('certificates-grid-container');
    if (!container) return;
    container.innerHTML = '';

    if (this.certificates.length === 0) {
      container.appendChild(this._renderEmptyState('📜', 'No certificates uploaded yet', 'Upload official certifications, licenses, and diplomas (PDF/PNG/JPG).', () => this.openCertificateModal()));
      return;
    }

    this.certificates.forEach(cert => {
      const card = AchievementCards.renderCertificate(cert, {
        isAdmin: this.isAdmin,
        onView: (item, type) => this.openDetailModal(item, type, 'certificates'),
        onEdit: (item) => this.openCertificateModal(item),
        onDelete: (item) => this.confirmDelete(item, 'certificates', item.title),
        onVerify: (item) => this.openVerificationPrompt(item, 'certificates'),
      });
      container.appendChild(card);
    });
  }

  openCertificateModal(cert = null) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    modalTitle.textContent = cert ? 'Edit Certificate' : 'Upload New Certificate';
    modalBody.innerHTML = '';

    const form = new CertificateForm({
      initialData: cert,
      onCancel: () => this.closeModal(),
      onUpload: (formData) => this.uploadFile(formData),
      onSubmit: async (data) => {
        if (cert) {
          await this.apiRequest(`/api/certificates/${cert.id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
          });
          this.showToast('Certificate updated successfully', 'success');
        } else {
          await this.apiRequest('/api/certificates', {
            method: 'POST',
            body: JSON.stringify(data),
          });
          this.showToast('Certificate uploaded and pending verification', 'success');
        }
        this.closeModal();
        await this.refreshData();
      },
    });

    modalBody.appendChild(form.render());
    modal.classList.add('active');
  }

  // --- Internships ---
  renderInternships() {
    const container = document.getElementById('internships-grid-container');
    if (!container) return;
    container.innerHTML = '';

    if (this.internships.length === 0) {
      container.appendChild(this._renderEmptyState('💼', 'No internships listed yet', 'Detail industry experience, technical responsibilities, and skills gained.', () => this.openInternshipModal()));
      return;
    }

    this.internships.forEach(intern => {
      const card = AchievementCards.renderInternship(intern, {
        isAdmin: this.isAdmin,
        onView: (item, type) => this.openDetailModal(item, type, 'internships'),
        onEdit: (item) => this.openInternshipModal(item),
        onDelete: (item) => this.confirmDelete(item, 'internships', `${item.company} - ${item.role}`),
        onVerify: (item) => this.openVerificationPrompt(item, 'internships'),
      });
      container.appendChild(card);
    });
  }

  openInternshipModal(intern = null) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    modalTitle.textContent = intern ? 'Edit Internship' : 'Add Professional Internship';
    modalBody.innerHTML = '';

    const form = new InternshipForm({
      initialData: intern,
      onCancel: () => this.closeModal(),
      onSubmit: async (data) => {
        if (intern) {
          await this.apiRequest(`/api/internships/${intern.id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
          });
          this.showToast('Internship updated successfully', 'success');
        } else {
          await this.apiRequest('/api/internships', {
            method: 'POST',
            body: JSON.stringify(data),
          });
          this.showToast('Internship added to portfolio', 'success');
        }
        this.closeModal();
        await this.refreshData();
      },
    });

    modalBody.appendChild(form.render());
    modal.classList.add('active');
  }

  // --- Achievements ---
  renderAchievements() {
    const container = document.getElementById('achievements-grid-container');
    if (!container) return;
    container.innerHTML = '';

    if (this.achievements.length === 0) {
      container.appendChild(this._renderEmptyState('🏆', 'No honors or awards yet', 'Showcase competition wins, hackathons, and institutional awards.', () => this.openAchievementModal()));
      return;
    }

    this.achievements.forEach(achieve => {
      const card = AchievementCards.renderAchievement(achieve, {
        isAdmin: this.isAdmin,
        onView: (item, type) => this.openDetailModal(item, type, 'achievements'),
        onEdit: (item) => this.openAchievementModal(item),
        onDelete: (item) => this.confirmDelete(item, 'achievements', item.title),
        onVerify: (item) => this.openVerificationPrompt(item, 'achievements'),
      });
      container.appendChild(card);
    });
  }

  openAchievementModal(achieve = null) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    modalTitle.textContent = achieve ? 'Edit Achievement' : 'Add Honor / Award';
    modalBody.innerHTML = '';

    const form = new AchievementForm({
      initialData: achieve,
      onCancel: () => this.closeModal(),
      onUpload: (formData) => this.uploadFile(formData),
      onSubmit: async (data) => {
        if (achieve) {
          await this.apiRequest(`/api/achievements/${achieve.id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
          });
          this.showToast('Achievement updated successfully', 'success');
        } else {
          await this.apiRequest('/api/achievements', {
            method: 'POST',
            body: JSON.stringify(data),
          });
          this.showToast('Achievement recorded and pending review', 'success');
        }
        this.closeModal();
        await this.refreshData();
      },
    });

    modalBody.appendChild(form.render());
    modal.classList.add('active');
  }

  // --- Publications ---
  renderPublications() {
    const container = document.getElementById('publications-grid-container');
    if (!container) return;
    container.innerHTML = '';

    if (this.publications.length === 0) {
      container.appendChild(this._renderEmptyState('📚', 'No research publications yet', 'Add journal papers, conference proceedings, pre-prints, and DOI references.', () => this.openPublicationModal()));
      return;
    }

    this.publications.forEach(pub => {
      const card = AchievementCards.renderPublication(pub, {
        isAdmin: this.isAdmin,
        onView: (item, type) => this.openDetailModal(item, type, 'publications'),
        onEdit: (item) => this.openPublicationModal(item),
        onDelete: (item) => this.confirmDelete(item, 'publications', item.title),
        onVerify: (item) => this.openVerificationPrompt(item, 'publications'),
      });
      container.appendChild(card);
    });
  }

  openPublicationModal(pub = null) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    modalTitle.textContent = pub ? 'Edit Publication' : 'Add Research Publication';
    modalBody.innerHTML = '';

    const form = new PublicationForm({
      initialData: pub,
      onCancel: () => this.closeModal(),
      onSubmit: async (data) => {
        if (pub) {
          await this.apiRequest(`/api/publications/${pub.id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
          });
          this.showToast('Publication updated successfully', 'success');
        } else {
          await this.apiRequest('/api/publications', {
            method: 'POST',
            body: JSON.stringify(data),
          });
          this.showToast('Publication cataloged successfully', 'success');
        }
        this.closeModal();
        await this.refreshData();
      },
    });

    modalBody.appendChild(form.render());
    modal.classList.add('active');
  }

  // --- Patents ---
  renderPatents() {
    const container = document.getElementById('patents-grid-container');
    if (!container) return;
    container.innerHTML = '';

    if (this.patents.length === 0) {
      container.appendChild(this._renderEmptyState('💡', 'No patents or inventions yet', 'Document patent applications, disclosed inventions, and granted IP.', () => this.openPatentModal()));
      return;
    }

    this.patents.forEach(pat => {
      const card = AchievementCards.renderPatent(pat, {
        isAdmin: this.isAdmin,
        onView: (item, type) => this.openDetailModal(item, type, 'patents'),
        onEdit: (item) => this.openPatentModal(item),
        onDelete: (item) => this.confirmDelete(item, 'patents', item.title),
        onVerify: (item) => this.openVerificationPrompt(item, 'patents'),
      });
      container.appendChild(card);
    });
  }

  openPatentModal(pat = null) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    modalTitle.textContent = pat ? 'Edit Patent' : 'Add Invention / Patent';
    modalBody.innerHTML = '';

    const form = new PatentForm({
      initialData: pat,
      onCancel: () => this.closeModal(),
      onSubmit: async (data) => {
        if (pat) {
          await this.apiRequest(`/api/patents/${pat.id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
          });
          this.showToast('Patent updated successfully', 'success');
        } else {
          await this.apiRequest('/api/patents', {
            method: 'POST',
            body: JSON.stringify(data),
          });
          this.showToast('Patent filed and added to portfolio', 'success');
        }
        this.closeModal();
        await this.refreshData();
      },
    });

    modalBody.appendChild(form.render());
    modal.classList.add('active');
  }

  // --- Detail View & Admin Verification ---
  openDetailModal(item, type, modulePath) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    modalTitle.textContent = `${type} Inspection & Verification`;
    modalBody.innerHTML = '';

    const view = DetailViewModal.render(item, type, {
      isAdmin: this.isAdmin,
      onClose: () => this.closeModal(),
      onVerify: async (targetItem, status) => {
        try {
          await this.apiRequest(`/api/${modulePath}/${targetItem.id}/verify`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
          });
          this.showToast(`Updated verification status to "${status}"`, 'success');
          this.closeModal();
          await this.refreshData();
        } catch (err) {
          this.showToast(`Verification failed: ${err.message}`, 'error');
        }
      },
    });

    modalBody.appendChild(view);
    modal.classList.add('active');
  }

  openVerificationPrompt(item, modulePath) {
    const status = prompt('Enter verification status: "verified", "rejected", or "pending"', 'verified');
    if (!status) return;

    if (!['verified', 'rejected', 'pending'].includes(status.toLowerCase())) {
      alert('Invalid status. Allowed values: verified, rejected, pending');
      return;
    }

    this.apiRequest(`/api/${modulePath}/${item.id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status: status.toLowerCase() }),
    })
      .then(() => {
        this.showToast(`Status updated to "${status.toLowerCase()}"`, 'success');
        this.refreshData();
      })
      .catch((err) => {
        this.showToast(`Verification failed: ${err.message}`, 'error');
      });
  }

  confirmDelete(item, modulePath, title) {
    const dialog = new ConfirmDialog({
      title: 'Confirm Deletion',
      message: `Are you sure you want to permanently delete "${title}"? This action cannot be undone.`,
      confirmText: 'Delete Record',
      onConfirm: async () => {
        await this.apiRequest(`/api/${modulePath}/${item.id}`, { method: 'DELETE' });
        this.showToast(`Deleted "${title}"`, 'success');
        await this.refreshData();
      },
    });
    dialog.show();
  }

  closeModal() {
    const modal = document.getElementById('app-modal');
    if (modal) modal.classList.remove('active');
  }

  showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = type === 'success' ? '✓' : (type === 'error' ? '✕' : 'ℹ');
    toast.innerHTML = `<span>${icon}</span> <span>${this._escapeHtml(message)}</span>`;

    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  _renderEmptyState(icon, title, desc, onAction) {
    const div = document.createElement('div');
    div.className = 'empty-state';
    div.style.gridColumn = '1 / -1';
    div.innerHTML = `
      <div class="empty-icon">${icon}</div>
      <h3 class="empty-title">${this._escapeHtml(title)}</h3>
      <p class="empty-desc">${this._escapeHtml(desc)}</p>
      <button type="button" class="btn btn-primary empty-action-btn">+ Add Item</button>
    `;
    div.querySelector('.empty-action-btn').addEventListener('click', onAction);
    return div;
  }

  _bindGlobalEvents() {
    // Persona Switcher (Alex, Sam, Admin)
    const studentSelect = document.getElementById('student-select');
    if (studentSelect) {
      studentSelect.addEventListener('change', async (e) => {
        this.currentPersonaKey = e.target.value;
        const current = this.currentPersona;
        this.showToast(`Switched active context to: ${current.name} (${current.role})`, 'info');
        await this.refreshData();
      });
    }

    // Tab Navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeTab = btn.dataset.tab;

        const sections = [
          'projects',
          'skills',
          'certificates',
          'internships',
          'achievements',
          'publications',
          'patents',
          'recruiter',
          'admin',
        ];

        sections.forEach(s => {
          const sec = document.getElementById(`${s}-view-section`);
          if (sec) {
            sec.style.display = this.activeTab === s ? 'block' : 'none';
          }
        });

        if (this.activeTab === 'recruiter') {
          this.searchRecruiterCandidates();
        } else if (this.activeTab === 'admin') {
          this.loadAdminDashboard();
        }
      });
    });

    // Recruiter search form events
    const recruiterForm = document.getElementById('recruiter-search-form');
    if (recruiterForm) {
      recruiterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.searchRecruiterCandidates(1);
      });
    }

    const recruiterResetBtn = document.getElementById('recruiter-reset-btn');
    if (recruiterResetBtn) {
      recruiterResetBtn.addEventListener('click', () => {
        recruiterForm?.reset();
        this.searchRecruiterCandidates(1);
      });
    }

    // Admin subtabs
    const subtabs = [
      { btnId: 'admin-subtab-users', viewId: 'admin-users-view', loader: () => this.loadAdminUsers() },
      { btnId: 'admin-subtab-verifications', viewId: 'admin-verifications-view', loader: () => this.loadAdminPendingVerifications() },
      { btnId: 'admin-subtab-audit', viewId: 'admin-audit-view', loader: () => this.loadAdminAuditLogs() },
    ];

    subtabs.forEach(tab => {
      const btn = document.getElementById(tab.btnId);
      if (btn) {
        btn.addEventListener('click', () => {
          subtabs.forEach(t => {
            document.getElementById(t.btnId)?.classList.remove('active');
            const v = document.getElementById(t.viewId);
            if (v) v.style.display = 'none';
          });
          btn.classList.add('active');
          const activeView = document.getElementById(tab.viewId);
          if (activeView) activeView.style.display = 'block';
          tab.loader();
        });
      }
    });

    // Admin filter controls
    const adminRoleFilter = document.getElementById('admin-role-filter');
    const adminStatusFilter = document.getElementById('admin-status-filter');
    const adminSearchInput = document.getElementById('admin-user-search-input');

    [adminRoleFilter, adminStatusFilter].forEach(el => {
      if (el) el.addEventListener('change', () => this.loadAdminUsers(1));
    });

    if (adminSearchInput) {
      let debounceTimeout;
      adminSearchInput.addEventListener('input', () => {
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => this.loadAdminUsers(1), 300);
      });
    }

    // Top action buttons
    const bindBtn = (id, handler) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', handler);
    };

    bindBtn('top-add-project-btn', () => this.openProjectModal());
    bindBtn('top-add-skill-btn', () => this.openSkillModal());
    bindBtn('top-add-certificate-btn', () => this.openCertificateModal());
    bindBtn('top-add-internship-btn', () => this.openInternshipModal());
    bindBtn('top-add-achievement-btn', () => this.openAchievementModal());
    bindBtn('top-add-publication-btn', () => this.openPublicationModal());
    bindBtn('top-add-patent-btn', () => this.openPatentModal());

    // Modal Close
    const modalClose = document.getElementById('modal-close-btn');
    const modal = document.getElementById('app-modal');
    if (modalClose) modalClose.addEventListener('click', () => this.closeModal());
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeModal();
      });
    }
  }

  // ==========================================================================
  // Recruiter Dashboard & Candidate Discovery Methods
  // ==========================================================================
  async searchRecruiterCandidates(page = 1) {
    const container = document.getElementById('recruiter-candidates-grid');
    const paginationContainer = document.getElementById('recruiter-pagination-container');
    if (!container) return;

    container.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 2rem;">Searching candidate profiles...</div>';

    const query = document.getElementById('recruiter-query-input')?.value || '';
    const skills = document.getElementById('recruiter-skills-input')?.value || '';
    const department = document.getElementById('recruiter-dept-input')?.value || '';
    const degree = document.getElementById('recruiter-degree-input')?.value || '';
    const gradYear = document.getElementById('recruiter-grad-input')?.value || '';

    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (query) params.append('query', query);
    if (skills) params.append('skills', skills);
    if (department) params.append('department', department);
    if (degree) params.append('degree', degree);
    if (gradYear) params.append('graduationYear', gradYear);

    try {
      const result = await this.apiRequest(`/api/v1/recruiter/students?${params.toString()}`);
      this.renderCandidateCards(result?.candidates || [], result?.pagination || {});
    } catch (err) {
      container.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><div class="empty-icon">⚠️</div><p>${this._escapeHtml(err.message)}</p></div>`;
      if (paginationContainer) paginationContainer.innerHTML = '';
    }
  }

  renderCandidateCards(candidates, pagination) {
    const container = document.getElementById('recruiter-candidates-grid');
    const paginationContainer = document.getElementById('recruiter-pagination-container');
    if (!container) return;

    container.innerHTML = '';

    if (!candidates || candidates.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-icon">🔍</div>
          <h3 class="empty-title">No candidate profiles found</h3>
          <p class="empty-desc">Try broadening your search criteria or clearing skills/department filters.</p>
        </div>
      `;
      if (paginationContainer) paginationContainer.innerHTML = '';
      return;
    }

    candidates.forEach(c => {
      const card = document.createElement('div');
      card.className = 'glass-panel';
      card.style.padding = '1.5rem';
      card.style.display = 'flex';
      card.style.flexDirection = 'column';
      card.style.gap = '0.75rem';

      const avatar = c.avatarUrl
        ? `<img src="${this._escapeHtml(c.avatarUrl)}" alt="${this._escapeHtml(c.fullName)}" style="width: 52px; height: 52px; border-radius: 50%; object-fit: cover; border: 2px solid var(--border-glass);">`
        : `<div style="width: 52px; height: 52px; border-radius: 50%; background: var(--bg-tertiary); display: flex; align-items: center; justify-content: center; font-size: 1.5rem;">🎓</div>`;

      const verifiedBadge = c.isVerified
        ? `<span class="badge" style="background: rgba(16, 185, 129, 0.2); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3);">✓ Verified Student</span>`
        : '';

      const skillsBadges = (c.skills || []).slice(0, 4).map(s => `
        <span class="badge" style="background: var(--bg-tertiary); font-size: 0.75rem;">${this._escapeHtml(s.name)}</span>
      `).join(' ');

      card.innerHTML = `
        <div style="display: flex; gap: 1rem; align-items: center;">
          ${avatar}
          <div>
            <div style="display: flex; gap: 0.5rem; align-items: center;">
              <h3 style="font-size: 1.1rem; margin: 0;">${this._escapeHtml(c.fullName)}</h3>
              ${verifiedBadge}
            </div>
            <p style="color: var(--text-secondary); font-size: 0.85rem; margin-top: 0.2rem;">${this._escapeHtml(c.headline || c.academic?.department || 'Student Candidate')}</p>
          </div>
        </div>

        <div style="font-size: 0.85rem; color: var(--text-muted);">
          ${c.academic?.college ? `🏛️ ${this._escapeHtml(c.academic.college)}<br>` : ''}
          ${c.academic?.expectedGraduationYear ? `🎓 Class of ${this._escapeHtml(c.academic.expectedGraduationYear)}` : ''}
          ${c.academic?.degree ? ` • ${this._escapeHtml(c.academic.degree)}` : ''}
        </div>

        ${skillsBadges ? `<div style="display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.5rem;">${skillsBadges}</div>` : ''}

        <div style="margin-top: auto; padding-top: 1rem; border-top: 1px solid var(--border-glass); display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.8rem; color: var(--text-muted);">${c.projectsCount || 0} public projects</span>
          <button type="button" class="btn btn-primary btn-sm view-candidate-btn" data-id="${this._escapeHtml(c.id)}">View Portfolio</button>
        </div>
      `;

      card.querySelector('.view-candidate-btn').addEventListener('click', () => {
        this.viewCandidatePortfolio(c.id);
      });

      container.appendChild(card);
    });

    // Pagination
    if (paginationContainer) {
      const page = pagination.page || 1;
      const totalPages = pagination.totalPages || 1;
      paginationContainer.innerHTML = `
        <button type="button" class="btn btn-secondary btn-sm" id="recruiter-prev-page" ${page <= 1 ? 'disabled' : ''}>← Previous</button>
        <span style="font-size: 0.9rem; color: var(--text-secondary);">Page ${page} of ${totalPages} (${pagination.total || 0} candidates)</span>
        <button type="button" class="btn btn-secondary btn-sm" id="recruiter-next-page" ${page >= totalPages ? 'disabled' : ''}>Next →</button>
      `;

      document.getElementById('recruiter-prev-page')?.addEventListener('click', () => this.searchRecruiterCandidates(page - 1));
      document.getElementById('recruiter-next-page')?.addEventListener('click', () => this.searchRecruiterCandidates(page + 1));
    }
  }

  async viewCandidatePortfolio(identifier) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    modalTitle.textContent = 'Student Candidate Portfolio';
    modalBody.innerHTML = '<div style="text-align: center; padding: 2rem;">Loading candidate portfolio...</div>';
    modal.classList.add('active');

    try {
      const data = await this.apiRequest(`/api/v1/recruiter/students/${identifier}`);
      modalTitle.textContent = `${data.fullName} - Public Portfolio`;

      modalBody.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
          <div style="display: flex; gap: 1rem; align-items: center;">
            <div style="width: 64px; height: 64px; border-radius: 50%; background: var(--bg-tertiary); display: flex; align-items: center; justify-content: center; font-size: 2rem;">🎓</div>
            <div>
              <h2 style="margin: 0; font-size: 1.3rem;">${this._escapeHtml(data.fullName)}</h2>
              <p style="color: var(--text-secondary);">${this._escapeHtml(data.headline || '')}</p>
              <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem;">
                ${data.academic?.college ? `🏛️ ${this._escapeHtml(data.academic.college)} • ` : ''}
                ${data.academic?.department ? `${this._escapeHtml(data.academic.department)}` : ''}
              </div>
            </div>
          </div>

          ${data.bio ? `<div class="glass-panel" style="padding: 1rem;"><p style="font-size: 0.9rem; line-height: 1.5;">${this._escapeHtml(data.bio)}</p></div>` : ''}

          <!-- Contact Information & Privacy -->
          <div class="glass-panel" style="padding: 1rem;">
            <h4 style="margin-bottom: 0.5rem; font-size: 0.95rem;">Contact & Outreach</h4>
            ${data.contact?.allowRecruiterContact
              ? `<p style="font-size: 0.85rem; color: #10b981;">✓ Student permits recruiter contact.</p>
                 <div style="margin-top: 0.5rem; font-size: 0.85rem;">
                   ${data.contact.email ? `✉️ Email: <a href="mailto:${this._escapeHtml(data.contact.email)}">${this._escapeHtml(data.contact.email)}</a><br>` : '<span style="color: var(--text-muted);">✉️ Email: Hidden by student preference</span><br>'}
                   ${data.contact.phone ? `📞 Phone: ${this._escapeHtml(data.contact.phone)}` : '<span style="color: var(--text-muted);">📞 Phone: Hidden by student preference</span>'}
                 </div>`
              : `<p style="font-size: 0.85rem; color: var(--text-muted);">🔒 Candidate has disabled direct recruiter inquiries.</p>`}
          </div>

          <!-- Public Projects -->
          <div>
            <h4 style="margin-bottom: 0.5rem;">Projects Showcase (${(data.projects || []).length})</h4>
            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${(data.projects || []).map(p => `
                <div class="glass-panel" style="padding: 0.75rem 1rem;">
                  <strong>${this._escapeHtml(p.title)}</strong>
                  <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0.25rem 0;">${this._escapeHtml(p.description || '')}</p>
                  <div style="font-size: 0.75rem; color: var(--text-muted);">${(p.technologies || []).join(' • ')}</div>
                </div>
              `).join('') || '<p style="color: var(--text-muted); font-size: 0.85rem;">No public projects shared.</p>'}
            </div>
          </div>

          <!-- Public Certificates & Verified Credentials -->
          <div>
            <h4 style="margin-bottom: 0.5rem;">Certificates & Licenses (${(data.certificates || []).length})</h4>
            <div style="display: flex; flex-direction: column; gap: 0.5rem;">
              ${(data.certificates || []).map(c => `
                <div class="glass-panel" style="padding: 0.5rem 1rem; display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <strong>${this._escapeHtml(c.title)}</strong>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">${this._escapeHtml(c.issuingOrganization || c.issuer || '')}</div>
                  </div>
                  <span class="badge" style="background: rgba(16, 185, 129, 0.2); color: #10b981;">✓ Verified</span>
                </div>
              `).join('') || '<p style="color: var(--text-muted); font-size: 0.85rem;">No public certificates listed.</p>'}
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      modalBody.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>${this._escapeHtml(err.message)}</p></div>`;
    }
  }

  // ==========================================================================
  // Admin Governance & User Management Methods
  // ==========================================================================
  async loadAdminDashboard() {
    const metricsContainer = document.getElementById('admin-metrics-container');
    if (!metricsContainer) return;

    try {
      const data = await this.apiRequest('/api/v1/admin/dashboard');

      metricsContainer.innerHTML = `
        <div class="glass-panel" style="padding: 1.25rem;">
          <div style="font-size: 0.85rem; color: var(--text-muted);">Total Platform Users</div>
          <div style="font-size: 2rem; font-weight: bold; margin-top: 0.25rem;">${data.users?.total || 0}</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.5rem;">
            Students: ${data.users?.byRole?.student || 0} • Recruiters: ${data.users?.byRole?.recruiter || 0} • Admins: ${data.users?.byRole?.admin || 0}
          </div>
        </div>

        <div class="glass-panel" style="padding: 1.25rem;">
          <div style="font-size: 0.85rem; color: var(--text-muted);">Account Health</div>
          <div style="font-size: 2rem; font-weight: bold; margin-top: 0.25rem; color: #10b981;">${data.users?.active || 0} Active</div>
          <div style="font-size: 0.75rem; color: #ef4444; margin-top: 0.5rem;">
            ${data.users?.suspended || 0} Suspended Accounts
          </div>
        </div>

        <div class="glass-panel" style="padding: 1.25rem;">
          <div style="font-size: 0.85rem; color: var(--text-muted);">Verification Queue</div>
          <div style="font-size: 2rem; font-weight: bold; margin-top: 0.25rem; color: #f59e0b;">${data.verifications?.pendingTotal || 0} Pending</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.5rem;">
            Awaiting Institutional Review
          </div>
        </div>
      `;

      // Default to loading user accounts
      await this.loadAdminUsers();
    } catch (err) {
      metricsContainer.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><p>${this._escapeHtml(err.message)}</p></div>`;
    }
  }

  async loadAdminUsers(page = 1) {
    const tableContainer = document.getElementById('admin-users-table-container');
    if (!tableContainer) return;

    tableContainer.innerHTML = '<div style="text-align: center; padding: 2rem;">Loading accounts...</div>';

    const role = document.getElementById('admin-role-filter')?.value || '';
    const status = document.getElementById('admin-status-filter')?.value || '';
    const search = document.getElementById('admin-user-search-input')?.value || '';

    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (role) params.append('role', role);
    if (status) params.append('status', status);
    if (search) params.append('search', search);

    try {
      const result = await this.apiRequest(`/api/v1/admin/users?${params.toString()}`);
      const users = result?.users || [];

      if (users.length === 0) {
        tableContainer.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 1.5rem;">No user accounts found matching criteria.</p>';
        return;
      }

      let html = `
        <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem;">
          <thead>
            <tr style="border-bottom: 1px solid var(--border-glass); text-align: left; color: var(--text-muted);">
              <th style="padding: 0.75rem;">Name</th>
              <th style="padding: 0.75rem;">Role</th>
              <th style="padding: 0.75rem;">Status</th>
              <th style="padding: 0.75rem;">Verified</th>
              <th style="padding: 0.75rem; text-align: right;">Action</th>
            </tr>
          </thead>
          <tbody>
      `;

      users.forEach(u => {
        const isActive = u.is_active !== false;
        const statusBadge = isActive
          ? `<span class="badge" style="background: rgba(16, 185, 129, 0.2); color: #10b981;">Active</span>`
          : `<span class="badge" style="background: rgba(239, 68, 68, 0.2); color: #ef4444;">Suspended</span>`;

        const verifiedBadge = u.is_verified
          ? `<span style="color: #10b981;">✓ Yes</span>`
          : `<span style="color: var(--text-muted);">No</span>`;

        const actionBtn = isActive
          ? `<button type="button" class="btn btn-danger btn-sm toggle-status-btn" data-id="${this._escapeHtml(u.id)}" data-action="suspend">Suspend</button>`
          : `<button type="button" class="btn btn-primary btn-sm toggle-status-btn" data-id="${this._escapeHtml(u.id)}" data-action="reactivate">Reactivate</button>`;

        html += `
          <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.04);">
            <td style="padding: 0.75rem;">
              <strong>${this._escapeHtml(u.first_name)} ${this._escapeHtml(u.last_name)}</strong>
              <div style="font-size: 0.75rem; color: var(--text-muted);">${this._escapeHtml(u.username || u.id)}</div>
            </td>
            <td style="padding: 0.75rem;"><span class="badge">${this._escapeHtml(u.role)}</span></td>
            <td style="padding: 0.75rem;">${statusBadge}</td>
            <td style="padding: 0.75rem;">${verifiedBadge}</td>
            <td style="padding: 0.75rem; text-align: right;">${actionBtn}</td>
          </tr>
        `;
      });

      html += '</tbody></table>';
      tableContainer.innerHTML = html;

      tableContainer.querySelectorAll('.toggle-status-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.toggleUserStatus(btn.dataset.id, btn.dataset.action);
        });
      });
    } catch (err) {
      tableContainer.innerHTML = `<p style="color: #ef4444; padding: 1rem;">Failed to load users: ${this._escapeHtml(err.message)}</p>`;
    }
  }

  async toggleUserStatus(userId, action) {
    const reason = prompt(`Reason for account ${action}:`, 'Administrative policy enforcement');
    if (reason === null) return; // User cancelled

    try {
      await this.apiRequest(`/api/v1/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reason }),
      });

      this.showToast(`Account successfully ${action === 'suspend' ? 'suspended' : 'reactivated'}`, 'success');
      await this.loadAdminUsers();
      await this.loadAdminDashboard();
    } catch (err) {
      this.showToast(`Operation failed: ${err.message}`, 'error');
    }
  }

  async loadAdminPendingVerifications() {
    const container = document.getElementById('admin-verifications-table-container');
    if (!container) return;

    container.innerHTML = '<div style="text-align: center; padding: 2rem;">Loading pending records...</div>';

    try {
      const data = await this.apiRequest('/api/v1/admin/verifications/pending');
      const items = data?.items || [];

      if (items.length === 0) {
        container.innerHTML = '<p style="color: #10b981; text-align: center; padding: 2rem;">✓ All submitted student credentials and records are verified! Queue is clear.</p>';
        return;
      }

      let html = `
        <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem;">
          <thead>
            <tr style="border-bottom: 1px solid var(--border-glass); text-align: left; color: var(--text-muted);">
              <th style="padding: 0.75rem;">Record Type</th>
              <th style="padding: 0.75rem;">Title / Details</th>
              <th style="padding: 0.75rem;">Student</th>
              <th style="padding: 0.75rem; text-align: right;">Verification Actions</th>
            </tr>
          </thead>
          <tbody>
      `;

      items.forEach(item => {
        html += `
          <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.04);">
            <td style="padding: 0.75rem;"><span class="badge">${this._escapeHtml(item.recordType)}</span></td>
            <td style="padding: 0.75rem;">
              <strong>${this._escapeHtml(item.title)}</strong>
              <div style="font-size: 0.75rem; color: var(--text-muted);">${this._escapeHtml(item.subtitle || '')}</div>
            </td>
            <td style="padding: 0.75rem;">${this._escapeHtml(item.studentName || 'Student')}</td>
            <td style="padding: 0.75rem; text-align: right;">
              <button type="button" class="btn btn-primary btn-sm verify-action-btn" data-type="${this._escapeHtml(item.recordType)}" data-id="${this._escapeHtml(item.recordId)}" data-status="verified">Verify</button>
              <button type="button" class="btn btn-danger btn-sm verify-action-btn" data-type="${this._escapeHtml(item.recordType)}" data-id="${this._escapeHtml(item.recordId)}" data-status="rejected" style="margin-left: 0.5rem;">Reject</button>
            </td>
          </tr>
        `;
      });

      html += '</tbody></table>';
      container.innerHTML = html;

      container.querySelectorAll('.verify-action-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.verifyAdminRecord(btn.dataset.type, btn.dataset.id, btn.dataset.status);
        });
      });
    } catch (err) {
      container.innerHTML = `<p style="color: #ef4444; padding: 1rem;">Failed to load verification queue: ${this._escapeHtml(err.message)}</p>`;
    }
  }

  async verifyAdminRecord(recordType, recordId, status) {
    const remarks = prompt(`Enter optional remarks for ${status} status:`, status === 'verified' ? 'Institutionally confirmed' : 'Requires official documentation');
    if (remarks === null) return;

    try {
      await this.apiRequest(`/api/v1/admin/verifications/${recordType}/${recordId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, remarks }),
      });

      this.showToast(`Record updated to "${status}"`, 'success');
      await this.loadAdminPendingVerifications();
      await this.loadAdminDashboard();
    } catch (err) {
      this.showToast(`Verification failed: ${err.message}`, 'error');
    }
  }

  async loadAdminAuditLogs() {
    const container = document.getElementById('admin-audit-table-container');
    if (!container) return;

    container.innerHTML = '<div style="text-align: center; padding: 2rem;">Loading audit logs...</div>';

    try {
      const data = await this.apiRequest('/api/v1/admin/audit-logs');
      const logs = data?.logs || [];

      if (logs.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 2rem;">No audit logs recorded yet.</p>';
        return;
      }

      let html = `
        <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem;">
          <thead>
            <tr style="border-bottom: 1px solid var(--border-glass); text-align: left; color: var(--text-muted);">
              <th style="padding: 0.75rem;">Action</th>
              <th style="padding: 0.75rem;">Entity</th>
              <th style="padding: 0.75rem;">Administrator</th>
              <th style="padding: 0.75rem;">Timestamp</th>
              <th style="padding: 0.75rem;">Details</th>
            </tr>
          </thead>
          <tbody>
      `;

      logs.forEach(l => {
        html += `
          <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.04);">
            <td style="padding: 0.75rem;"><span class="badge" style="background: rgba(99, 102, 241, 0.2);">${this._escapeHtml(l.action)}</span></td>
            <td style="padding: 0.75rem;">${this._escapeHtml(l.entityType)} (${this._escapeHtml(String(l.entityId).substring(0, 8))}...)</td>
            <td style="padding: 0.75rem;">${this._escapeHtml(l.userId ? String(l.userId).substring(0, 8) + '...' : 'System')}</td>
            <td style="padding: 0.75rem; color: var(--text-muted);">${new Date(l.createdAt).toLocaleString()}</td>
            <td style="padding: 0.75rem; font-family: monospace; font-size: 0.75rem; color: var(--text-secondary);">${this._escapeHtml(JSON.stringify(l.changes || {}))}</td>
          </tr>
        `;
      });

      html += '</tbody></table>';
      container.innerHTML = html;
    } catch (err) {
      container.innerHTML = `<p style="color: #ef4444; padding: 1rem;">Failed to load audit trail: ${this._escapeHtml(err.message)}</p>`;
    }
  }

  _escapeHtml(text) {
    if (!text) return '';
    return String(text).replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    }[m]));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new PortfolioApp();
});

