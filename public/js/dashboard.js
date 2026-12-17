const TOKEN_KEY = 'pathfolio_token';
const USER_KEY = 'pathfolio_user';

const SKILL_BADGE_COLORS = ['#0ea5e9', '#eab308', '#a855f7', '#ec4899', '#10b981', '#6366f1'];

class PathfolioDashboard {
  constructor() {
    this.token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    this.summary = null;
    this.currentView = 'dashboard';
    this.achievementTab = 'certificates';

    if (!this.token) {
      window.location.replace('/login.html');
      return;
    }

    this.init();
  }

  async init() {
    this._bindEvents();
    await this.loadDashboard();
  }

  async api(url, options = {}) {
    const headers = {
      Authorization: `Bearer ${this.token}`,
      ...(options.headers || {}),
    };
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
      this.signOut();
      throw new Error('Session expired. Please sign in again.');
    }

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/pdf') || contentType.includes('text/html')) {
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      return res;
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail = json?.error?.details?.[0]?.message || json?.error?.message || json?.message;
      throw new Error(detail || `Request failed (${res.status})`);
    }
    return json.data;
  }

  signOut() {
    fetch('/api/v1/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}` },
    }).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    window.location.replace('/login.html?logout=1');
  }

  async loadDashboard() {
    try {
      this.summary = await this.api('/api/v1/dashboard/summary');
      const theme = this.summary?.profile?.settings?.theme || 'dark';
      this.applyTheme(theme, false);
      this.renderTopbarAndProfileCard();
      this.renderDashboardView();
      this.renderActiveSubView();
    } catch (err) {
      this.toast(err.message, 'error');
    }
  }

  applyTheme(theme, persist = true) {
    const mode = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) btn.setAttribute('aria-checked', mode === 'dark' ? 'true' : 'false');
    if (persist) {
      this.api('/api/v1/dashboard/theme', {
        method: 'PATCH',
        body: JSON.stringify({ theme: mode }),
      }).catch(() => {});
    }
  }

  switchView(viewName) {
    this.currentView = viewName;
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.hidden = sec.id !== `view-${viewName}`;
    });
    document.getElementById('sidebar')?.classList.remove('open');
    this.renderActiveSubView();
  }

  renderTopbarAndProfileCard() {
    const p = this.summary?.profile;
    if (!p) return;

    document.getElementById('dropdown-fullname').textContent = p.fullName || 'User';
    document.getElementById('dropdown-email').textContent = p.email || '';
    document.getElementById('hero-first-name').textContent = p.firstName || 'User';
    const welcomeBannerImg = document.getElementById('welcome-avatar-banner');
    if (welcomeBannerImg) welcomeBannerImg.src = p.avatarUrl || '/images/avatar-saran.jpg';

    // Right Floating Profile Card
    document.getElementById('right-avatar-img').src = p.avatarUrl || '/images/avatar-saran.jpg';
    document.getElementById('right-full-name').textContent = p.fullName || 'User';
    document.getElementById('right-headline').textContent = p.headline || 'Student Portfolio Builder';
    document.getElementById('right-bio').textContent =
      p.bio || 'Curious mind. Building a kinder, smarter future with technology. Always learning, always creating.';
    document.getElementById('right-location').textContent = p.location || 'Remote';
    document.getElementById('right-email').textContent = p.email || '';

    const gh = document.getElementById('social-github');
    const li = document.getElementById('social-linkedin');
    const wb = document.getElementById('social-web');
    if (gh) gh.href = p.githubUrl || 'https://github.com';
    if (li) li.href = p.linkedinUrl || 'https://linkedin.com';
    if (wb) wb.href = p.websiteUrl || '#';

    const dot = document.getElementById('notif-dot');
    if (dot) dot.hidden = !(this.summary.unreadNotifications > 0);
  }

  renderDashboardView() {
    const { stats, featuredProjects, skillsOverview } = this.summary;

    document.getElementById('stat-projects-val').textContent = stats.projects.display;
    document.getElementById('stat-projects-delta').textContent = stats.projects.delta;

    document.getElementById('stat-skills-val').textContent = stats.skills.display;
    document.getElementById('stat-skills-delta').textContent = stats.skills.delta;

    document.getElementById('stat-certs-val').textContent = stats.certificates.display;
    document.getElementById('stat-certs-delta').textContent = stats.certificates.delta;

    document.getElementById('stat-gpa-val').textContent = stats.gpa?.display || '3.9';
    document.getElementById('stat-gpa-note').textContent = stats.gpa?.note || 'Keep it up!';

    // Featured Projects (up to 3)
    const featGrid = document.getElementById('featured-projects-grid');
    const fallbackCovers = ['/images/project-playx.jpg', '/images/project-portfolio.jpg', '/images/project-traffic.jpg'];
    if (!featuredProjects || featuredProjects.length === 0) {
      featGrid.innerHTML = `<div style="grid-column:1/-1;color:var(--text-secondary);font-size:13px;padding:12px 0;">No projects yet. Click "New Project" below to add your first showcase.</div>`;
    } else {
      featGrid.innerHTML = featuredProjects
        .map((proj, idx) => {
          const cover = proj.thumbnailUrl || proj.thumbnail_url || fallbackCovers[idx % fallbackCovers.length];
          const techs = (proj.technologies || []).slice(0, 3);
          return `
            <article class="feat-card">
              <img src="${this._esc(cover)}" alt="${this._esc(proj.title)}" class="feat-thumb" />
              <div class="feat-body">
                <div class="feat-title-row">
                  <h3 class="feat-title">${this._esc(proj.title)}</h3>
                  <button type="button" class="feat-ext-btn" data-project-id="${this._esc(proj.id)}" title="View Project" aria-label="View Project">↗</button>
                </div>
                <p class="feat-desc">${this._esc(proj.description || '')}</p>
                <div class="feat-tags">
                  ${techs.map((t) => `<span class="tech-pill">${this._esc(t)}</span>`).join('')}
                </div>
              </div>
            </article>
          `;
        })
        .join('');

      featGrid.querySelectorAll('.feat-ext-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = this.summary.projects.find((item) => item.id === btn.dataset.projectId);
          if (p) this.openProjectDetailModal(p);
        });
      });
    }

    // My Skills horizontal bars
    const barsEl = document.getElementById('my-skills-bars');
    const top4 = (skillsOverview?.topSkills || []).slice(0, 4);
    barsEl.innerHTML = top4.length
      ? top4
          .map(
            (sk, idx) => `
          <div class="skill-bar-item">
            <div class="skill-name-col">
              <span class="skill-dot-badge" style="background:${SKILL_BADGE_COLORS[idx % SKILL_BADGE_COLORS.length]}">${this._esc(sk.name.slice(0, 2).toUpperCase())}</span>
              <span>${this._esc(sk.name)}</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${sk.score}%"></div></div>
            <span class="skill-pct">${sk.score}%</span>
          </div>
        `
          )
          .join('')
      : '<div style="font-size:12.5px;color:var(--text-muted);">Add skills to see your progress bars.</div>';
  }

  renderActiveSubView() {
    if (!this.summary) return;
    if (this.currentView === 'about') this.renderAboutView();
    if (this.currentView === 'skills') this.renderSkillsView();
    if (this.currentView === 'projects') this.renderProjectsView();
    if (this.currentView === 'achievements') this.renderAchievementsView();
    if (this.currentView === 'resume') this.renderResumeView();
    if (this.currentView === 'contact') this.renderContactView();
  }

  renderAboutView() {
    const p = this.summary.profile;
    const sec = document.getElementById('view-about');
    sec.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Profile &amp; Settings</h1>
          <p class="page-sub">Change your profile picture, bio, academic info, and social links.</p>
        </div>
        <button type="button" class="btn-ghost" data-goto-dash="1">&larr; Back to Dashboard</button>
      </div>

      <div class="glass-panel">
        <div class="profile-avatar-card">
          <div class="profile-avatar-preview-wrap">
            <img id="prof-avatar-preview" src="${this._esc(p.avatarUrl || '/images/avatar-saran.jpg')}" alt="${this._esc(p.fullName)}" class="profile-avatar-preview" />
            <button type="button" id="avatar-cam-btn" class="avatar-cam-badge" title="Upload profile picture" aria-label="Upload profile picture">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </button>
          </div>
          <div style="flex:1;min-width:220px;">
            <div style="font-size:15px;font-weight:700;">Profile Picture</div>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">Upload PNG, JPG, or WEBP (max 5 MB) or paste an image URL below.</div>
            <input type="file" id="avatar-file-input" accept="image/png,image/jpeg,image/webp" hidden />
            <div class="avatar-actions-row">
              <button type="button" id="upload-avatar-btn" class="btn-purple">Change Profile Picture</button>
              <button type="button" id="reset-avatar-btn" class="btn-ghost">Reset Default</button>
            </div>
          </div>
        </div>

        <form id="profile-update-form" class="form-grid">
          <div class="form-field full">
            <label for="prof-avatar-url">Profile Picture URL</label>
            <input id="prof-avatar-url" class="form-control" value="${this._esc(p.avatarUrl || '')}" placeholder="https://... or /uploads/..." />
          </div>
          <div class="form-field">
            <label for="prof-first">First Name</label>
            <input id="prof-first" class="form-control" value="${this._esc(p.firstName)}" required />
          </div>
          <div class="form-field">
            <label for="prof-last">Last Name</label>
            <input id="prof-last" class="form-control" value="${this._esc(p.lastName)}" required />
          </div>
          <div class="form-field full">
            <label for="prof-headline">Headline</label>
            <input id="prof-headline" class="form-control" value="${this._esc(p.headline)}" />
          </div>
          <div class="form-field full">
            <label for="prof-bio">Bio</label>
            <textarea id="prof-bio" rows="2" class="form-control">${this._esc(p.bio)}</textarea>
          </div>
          <div class="form-field">
            <label for="prof-college">College / University</label>
            <input id="prof-college" class="form-control" value="${this._esc(p.college)}" />
          </div>
          <div class="form-field">
            <label for="prof-dept">Department</label>
            <input id="prof-dept" class="form-control" value="${this._esc(p.department)}" />
          </div>
          <div class="form-field">
            <label for="prof-location">Location</label>
            <input id="prof-location" class="form-control" value="${this._esc(p.location)}" />
          </div>
          <div class="form-field">
            <label for="prof-phone">Phone</label>
            <input id="prof-phone" class="form-control" value="${this._esc(p.phone)}" />
          </div>
          <div class="form-field">
            <label for="prof-github">GitHub URL</label>
            <input id="prof-github" class="form-control" value="${this._esc(p.githubUrl)}" />
          </div>
          <div class="form-field">
            <label for="prof-linkedin">LinkedIn URL</label>
            <input id="prof-linkedin" class="form-control" value="${this._esc(p.linkedinUrl)}" />
          </div>
          <div class="form-field full" style="flex-direction:row;justify-content:flex-end;">
            <button type="submit" class="btn-purple">Save Profile Changes</button>
          </div>
        </form>
      </div>
    `;

    sec.querySelector('[data-goto-dash]')?.addEventListener('click', () => this.switchView('dashboard'));

    const avatarInput = document.getElementById('avatar-file-input');
    const avatarUrlField = document.getElementById('prof-avatar-url');
    const avatarPreview = document.getElementById('prof-avatar-preview');
    const triggerPick = () => avatarInput.click();

    document.getElementById('upload-avatar-btn').addEventListener('click', triggerPick);
    document.getElementById('avatar-cam-btn').addEventListener('click', triggerPick);

    avatarUrlField.addEventListener('input', () => {
      const val = avatarUrlField.value.trim();
      if (val) avatarPreview.src = val;
    });

    document.getElementById('reset-avatar-btn').addEventListener('click', async () => {
      const def = '/images/avatar-saran.jpg';
      avatarUrlField.value = def;
      avatarPreview.src = def;
      try {
        await this.api('/api/v1/profiles/me', {
          method: 'PUT',
          body: JSON.stringify({ avatarUrl: def }),
        });
        this.toast('Profile picture reset to default', 'success');
        await this.loadDashboard();
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });

    avatarInput.addEventListener('change', async () => {
      const file = avatarInput.files?.[0];
      if (!file) return;
      const btn = document.getElementById('upload-avatar-btn');
      btn.disabled = true;
      btn.textContent = 'Uploading...';
      try {
        const fd = new FormData();
        fd.append('file', file);
        const uploaded = await this.api('/api/v1/upload', { method: 'POST', body: fd });
        avatarUrlField.value = uploaded.fileUrl;
        avatarPreview.src = uploaded.fileUrl;
        await this.api('/api/v1/profiles/me', {
          method: 'PUT',
          body: JSON.stringify({ avatarUrl: uploaded.fileUrl }),
        });
        await this.api('/api/v1/dashboard/activity', {
          method: 'POST',
          body: JSON.stringify({ action: 'avatar_updated', entityType: 'profile', title: 'Updated profile picture' }),
        });
        this.toast('Profile picture updated!', 'success');
        await this.loadDashboard();
      } catch (err) {
        this.toast(err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Change Profile Picture';
        avatarInput.value = '';
      }
    });

    document.getElementById('profile-update-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const avatarUrl = avatarUrlField.value.trim();
        await this.api('/api/v1/profiles/me', {
          method: 'PUT',
          body: JSON.stringify({
            avatarUrl: avatarUrl || null,
            firstName: document.getElementById('prof-first').value.trim(),
            lastName: document.getElementById('prof-last').value.trim(),
            headline: document.getElementById('prof-headline').value.trim(),
            bio: document.getElementById('prof-bio').value.trim(),
            college: document.getElementById('prof-college').value.trim(),
            department: document.getElementById('prof-dept').value.trim(),
            location: document.getElementById('prof-location').value.trim(),
            phone: document.getElementById('prof-phone').value.trim(),
            githubUrl: document.getElementById('prof-github').value.trim(),
            linkedinUrl: document.getElementById('prof-linkedin').value.trim(),
          }),
        });
        await this.api('/api/v1/dashboard/activity', {
          method: 'POST',
          body: JSON.stringify({ action: 'profile_updated', entityType: 'profile', title: 'Updated profile details' }),
        });
        this.toast('Profile saved!', 'success');
        await this.loadDashboard();
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });
  }

  renderProjectsView() {
    const projects = this.summary.projects || [];
    const fallbackCovers = ['/images/project-playx.jpg', '/images/project-portfolio.jpg', '/images/project-traffic.jpg'];
    const sec = document.getElementById('view-projects');
    sec.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Projects (${projects.length})</h1>
          <p class="page-sub">Manage your software artifacts, capstones, and live links.</p>
        </div>
        <button type="button" class="btn-purple" id="add-project-btn">+ New Project</button>
      </div>
      <div class="cards-grid-3">
        ${projects
          .map(
            (proj, idx) => `
          <article class="feat-card">
            <img src="${this._esc(proj.thumbnailUrl || proj.thumbnail_url || fallbackCovers[idx % 3])}" alt="${this._esc(proj.title)}" class="feat-thumb" style="height:125px;" />
            <div class="feat-body">
              <div class="feat-title-row">
                <h3 class="feat-title">${this._esc(proj.title)}</h3>
                <button type="button" class="feat-ext-btn proj-detail-btn" data-id="${this._esc(proj.id)}">↗</button>
              </div>
              <p class="feat-desc">${this._esc(proj.description || '')}</p>
              <div class="feat-tags" style="margin-bottom:10px;">
                ${(proj.technologies || []).map((t) => `<span class="tech-pill">${this._esc(t)}</span>`).join('')}
              </div>
              <div style="display:flex;justify-content:flex-end;margin-top:auto;">
                <button type="button" class="btn-danger delete-proj-btn" data-id="${this._esc(proj.id)}">Delete</button>
              </div>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    `;
    document.getElementById('add-project-btn').addEventListener('click', () => this.openAddProjectModal());
    sec.querySelectorAll('.proj-detail-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = projects.find((x) => x.id === btn.dataset.id);
        if (p) this.openProjectDetailModal(p);
      });
    });
    sec.querySelectorAll('.delete-proj-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await this.api(`/api/v1/projects/${btn.dataset.id}`, { method: 'DELETE' });
          this.toast('Project deleted', 'success');
          await this.loadDashboard();
        } catch (err) {
          this.toast(err.message, 'error');
        }
      });
    });
  }

  renderSkillsView() {
    const skills = this.summary.skills || [];
    const sec = document.getElementById('view-skills');
    sec.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Skills (${skills.length})</h1>
          <p class="page-sub">Overall portfolio proficiency: <strong>${this.summary.skillsOverview.averageScore}%</strong></p>
        </div>
        <button type="button" class="btn-purple" id="add-skill-btn">+ Add Skill</button>
      </div>
      <div class="cards-grid-3">
        ${skills
          .map(
            (s) => `
          <div class="glass-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <h3 style="font-size:15px;font-weight:700;">${this._esc(s.name)}</h3>
                <span class="tech-pill" style="margin-top:4px;display:inline-block;">${this._esc(s.category)}</span>
              </div>
              <span style="font-size:17px;font-weight:800;color:var(--accent-link);">${s.score}%</span>
            </div>
            <div class="bar-track" style="margin:10px 0;"><div class="bar-fill" style="width:${s.score}%"></div></div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:11.5px;color:var(--text-secondary);text-transform:capitalize;">${this._esc(s.proficiencyLevel)}</span>
              <button type="button" class="btn-danger delete-skill-btn" data-id="${this._esc(s.id)}">Remove</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    document.getElementById('add-skill-btn').addEventListener('click', () => this.openAddSkillModal());
    sec.querySelectorAll('.delete-skill-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await this.api(`/api/v1/skills/${btn.dataset.id}`, { method: 'DELETE' });
          this.toast('Skill removed', 'success');
          await this.loadDashboard();
        } catch (err) {
          this.toast(err.message, 'error');
        }
      });
    });
  }

  renderAchievementsView() {
    const certs = this.summary.certificates || [];
    const exps = this.summary.internships || [];
    const honors = this.summary.achievements || [];
    const sec = document.getElementById('view-achievements');

    sec.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Achievements &amp; Credentials</h1>
          <p class="page-sub">Certificates, internships/experience, and honors in one place.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-purple" id="add-cert-btn">+ Add Certificate</button>
          <button type="button" class="btn-ghost" id="add-exp-btn">+ Add Experience</button>
        </div>
      </div>

      <div class="tab-pills">
        <button type="button" class="tab-pill ${this.achievementTab === 'certificates' ? 'active' : ''}" data-atab="certificates">Certificates (${certs.length})</button>
        <button type="button" class="tab-pill ${this.achievementTab === 'experience' ? 'active' : ''}" data-atab="experience">Experience (${exps.length})</button>
        <button type="button" class="tab-pill ${this.achievementTab === 'honors' ? 'active' : ''}" data-atab="honors">Honors (${honors.length})</button>
      </div>

      <div id="ach-tab-content"></div>
    `;

    sec.querySelectorAll('.tab-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.achievementTab = btn.dataset.atab;
        this.renderAchievementsView();
      });
    });
    document.getElementById('add-cert-btn').addEventListener('click', () => this.openAddCertificateModal());
    document.getElementById('add-exp-btn').addEventListener('click', () => this.openAddExperienceModal());

    const content = document.getElementById('ach-tab-content');
    if (this.achievementTab === 'certificates') {
      content.innerHTML =
        certs.length === 0
          ? `<div class="glass-panel"><p style="font-size:13px;color:var(--text-secondary);">No certificates added yet. Click <strong>+ Add Certificate</strong> to add your first credential.</p></div>`
          : `<div class="cards-grid-2">${certs
              .map(
                (c) => `
              <div class="glass-panel">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                  <div>
                    <h3 style="font-size:15px;font-weight:700;">${this._esc(c.title)}</h3>
                    <div style="font-size:12.5px;color:var(--accent-link);margin-top:3px;">${this._esc(c.issuer || c.issuing_organization || '')}</div>
                    <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;">Issued: ${this._esc(c.issueDate || c.issue_date || '')}</div>
                  </div>
                  <span class="tech-pill">${this._esc(c.verificationStatus || c.verification_status || 'pending')}</span>
                </div>
                <div style="display:flex;justify-content:flex-end;margin-top:12px;">
                  <button type="button" class="btn-danger delete-cert-btn" data-id="${this._esc(c.id)}">Remove</button>
                </div>
              </div>`
              )
              .join('')}</div>`;

      content.querySelectorAll('.delete-cert-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await this.api(`/api/v1/certificates/${btn.dataset.id}`, { method: 'DELETE' });
            this.toast('Certificate removed', 'success');
            await this.loadDashboard();
          } catch (err) {
            this.toast(err.message, 'error');
          }
        });
      });
    } else if (this.achievementTab === 'experience') {
      content.innerHTML =
        exps.length === 0
          ? `<div class="glass-panel"><p style="font-size:13px;color:var(--text-secondary);">No internships or experience added yet.</p></div>`
          : `<div class="cards-grid-2">${exps
              .map(
                (exp) => `
              <div class="glass-panel">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                  <div>
                    <h3 style="font-size:15.5px;font-weight:700;">${this._esc(exp.role || exp.roleTitle || 'Intern')}</h3>
                    <div style="font-size:12.5px;color:var(--accent-link);font-weight:600;margin-top:2px;">${this._esc(exp.company || exp.companyName)}</div>
                    <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;">${this._esc(exp.startDate || exp.start_date || '')} — ${this._esc(exp.endDate || exp.end_date || 'Present')}</div>
                  </div>
                  <span class="tech-pill">${this._esc(exp.verificationStatus || exp.verification_status || 'pending')}</span>
                </div>
                <p style="font-size:12.5px;color:var(--text-secondary);margin:10px 0;">${this._esc(exp.description || '')}</p>
                <div style="display:flex;justify-content:flex-end;">
                  <button type="button" class="btn-danger delete-exp-btn" data-id="${this._esc(exp.id)}">Remove</button>
                </div>
              </div>`
              )
              .join('')}</div>`;

      content.querySelectorAll('.delete-exp-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await this.api(`/api/v1/internships/${btn.dataset.id}`, { method: 'DELETE' });
            this.toast('Experience removed', 'success');
            await this.loadDashboard();
          } catch (err) {
            this.toast(err.message, 'error');
          }
        });
      });
    } else {
      content.innerHTML =
        honors.length === 0
          ? `<div class="glass-panel"><p style="font-size:13px;color:var(--text-secondary);">No honors or awards recorded yet.</p></div>`
          : `<div class="cards-grid-2">${honors
              .map(
                (h) => `
              <div class="glass-panel">
                <h3 style="font-size:15px;font-weight:700;">${this._esc(h.title)}</h3>
                <div style="font-size:12.5px;color:var(--accent-link);margin-top:3px;">${this._esc(h.issuer || '')}</div>
                <p style="font-size:12.5px;color:var(--text-secondary);margin-top:8px;">${this._esc(h.description || '')}</p>
              </div>`
              )
              .join('')}</div>`;
    }
  }

  async renderResumeView() {
    const sec = document.getElementById('view-resume');
    sec.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Resume Studio</h1>
          <p class="page-sub">Live generated resume from your Pathfolio profile, projects, skills, and experience.</p>
        </div>
        <button type="button" id="resume-dl-btn" class="btn-purple">Download PDF Resume</button>
      </div>
      <div class="glass-panel">
        <iframe id="resume-inline-frame" style="width:100%;height:480px;border:none;border-radius:12px;background:#ffffff;"></iframe>
      </div>
    `;
    document.getElementById('resume-dl-btn').addEventListener('click', () => this.downloadResumePdf());
    try {
      const res = await this.api('/api/v1/resume/view');
      const html = await res.text();
      document.getElementById('resume-inline-frame').srcdoc = html;
    } catch (err) {
      this.toast(err.message, 'error');
    }
  }

  renderContactView() {
    const p = this.summary.profile;
    const msgs = this.summary.messages || [];
    const sec = document.getElementById('view-contact');
    sec.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Contact &amp; Inquiries</h1>
          <p class="page-sub">Direct contact details and visitor/recruiter messages.</p>
        </div>
      </div>
      <div class="cards-grid-2">
        <div class="glass-panel">
          <h3 style="font-size:15px;font-weight:700;margin-bottom:10px;">Send a Message</h3>
          <form id="contact-submit-form">
            <div class="form-field"><label>Your Name</label><input id="c-name" class="form-control" required /></div>
            <div class="form-field"><label>Your Email</label><input id="c-email" type="email" class="form-control" required /></div>
            <div class="form-field"><label>Subject</label><input id="c-subject" class="form-control" required /></div>
            <div class="form-field"><label>Message</label><textarea id="c-msg" rows="3" class="form-control" required></textarea></div>
            <button type="submit" class="btn-purple">Send Inquiry</button>
          </form>
        </div>
        <div class="glass-panel">
          <h3 style="font-size:15px;font-weight:700;margin-bottom:10px;">Inbox (${msgs.length})</h3>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">
            <strong>Email:</strong> ${this._esc(p.email)}<br/>
            <strong>Location:</strong> ${this._esc(p.location || 'Remote')}
          </div>
          ${
            msgs.length === 0
              ? '<div style="font-size:12.5px;color:var(--text-muted);">No messages received yet.</div>'
              : msgs
                  .map(
                    (m) => `
                <div class="glass-panel" style="margin-bottom:8px;padding:10px;">
                  <div style="font-weight:700;font-size:13px;">${this._esc(m.subject)}</div>
                  <div style="font-size:11.5px;color:var(--accent-link);">${this._esc(m.sender_name)} (${this._esc(m.sender_email)})</div>
                  <p style="font-size:12px;color:var(--text-secondary);margin-top:4px;">${this._esc(m.message)}</p>
                </div>`
                  )
                  .join('')
          }
        </div>
      </div>
    `;
    document.getElementById('contact-submit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await this.api('/api/v1/dashboard/contact', {
          method: 'POST',
          body: JSON.stringify({
            senderName: document.getElementById('c-name').value.trim(),
            senderEmail: document.getElementById('c-email').value.trim(),
            subject: document.getElementById('c-subject').value.trim(),
            message: document.getElementById('c-msg').value.trim(),
          }),
        });
        this.toast('Message sent!', 'success');
        await this.loadDashboard();
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });
  }

  // ---------------- MODALS ----------------
  openModal(title, html) {
    document.getElementById('dash-modal-title').textContent = title;
    document.getElementById('dash-modal-body').innerHTML = html;
    document.getElementById('dash-modal-overlay').hidden = false;
  }

  closeModal() {
    document.getElementById('dash-modal-overlay').hidden = true;
    document.getElementById('dash-modal-body').innerHTML = '';
  }

  openProjectDetailModal(proj) {
    const cover = proj.thumbnailUrl || proj.thumbnail_url || '/images/project-playx.jpg';
    this.openModal(
      proj.title,
      `
        <img src="${this._esc(cover)}" alt="${this._esc(proj.title)}" style="width:100%;height:190px;object-fit:cover;border-radius:12px;margin-bottom:14px;" />
        <p style="font-size:13.5px;line-height:1.55;color:var(--text-secondary);margin-bottom:12px;">${this._esc(proj.description || '')}</p>
        ${proj.contribution ? `<p style="font-size:12.5px;margin-bottom:12px;"><strong>Contribution:</strong> ${this._esc(proj.contribution)}</p>` : ''}
        <div class="feat-tags" style="margin-bottom:16px;">
          ${(proj.technologies || []).map((t) => `<span class="tech-pill">${this._esc(t)}</span>`).join('')}
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          ${proj.repositoryUrl ? `<a href="${this._esc(proj.repositoryUrl)}" target="_blank" class="btn-purple" style="text-decoration:none;">GitHub Repository</a>` : ''}
          ${proj.demoUrl ? `<a href="${this._esc(proj.demoUrl)}" target="_blank" class="btn-ghost" style="text-decoration:none;">Live Demo</a>` : ''}
        </div>
      `
    );
  }

  openAddProjectModal() {
    this.openModal(
      'New Project',
      `
        <form id="modal-project-form">
          <div class="form-field"><label>Project Title</label><input id="mp-title" class="form-control" required /></div>
          <div class="form-field"><label>Description</label><textarea id="mp-desc" rows="3" class="form-control" required></textarea></div>
          <div class="form-grid">
            <div class="form-field">
              <label>Type</label>
              <select id="mp-type" class="form-control">
                <option value="personal">Personal</option>
                <option value="academic">Academic</option>
                <option value="research">Research</option>
                <option value="open_source">Open Source</option>
              </select>
            </div>
            <div class="form-field">
              <label>Cover Art</label>
              <select id="mp-cover" class="form-control">
                <option value="/images/project-playx.jpg">Neon Audio / App</option>
                <option value="/images/project-portfolio.jpg">Tech Laptop / Platform</option>
                <option value="/images/project-traffic.jpg">AI City / Analytics</option>
              </select>
            </div>
          </div>
          <div class="form-field"><label>Technologies (comma-separated)</label><input id="mp-tech" class="form-control" placeholder="React, Node.js, PostgreSQL" /></div>
          <div class="form-field"><label>Repository URL (optional)</label><input id="mp-repo" class="form-control" placeholder="https://github.com/..." /></div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:14px;">
            <input type="checkbox" id="mp-featured" checked /> Feature on Dashboard
          </label>
          <button type="submit" class="btn-purple" style="width:100%;">Create Project</button>
        </form>
      `
    );

    document.getElementById('modal-project-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('mp-title').value.trim();
      const description = document.getElementById('mp-desc').value.trim();
      const type = document.getElementById('mp-type').value;
      const cover = document.getElementById('mp-cover').value;
      const technologies = document.getElementById('mp-tech').value.split(',').map((s) => s.trim()).filter(Boolean);
      const repositoryUrl = document.getElementById('mp-repo').value.trim() || undefined;
      const isFeatured = document.getElementById('mp-featured').checked;

      try {
        await this.api('/api/v1/projects', {
          method: 'POST',
          body: JSON.stringify({ title, description, type, technologies, repositoryUrl, imageReferences: [cover], isFeatured }),
        });
        await this.api('/api/v1/dashboard/activity', {
          method: 'POST',
          body: JSON.stringify({ action: 'project_created', entityType: 'project', title: `Project added: ${title}` }),
        });
        this.closeModal();
        this.toast('Project created!', 'success');
        await this.loadDashboard();
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });
  }

  openAddSkillModal() {
    this.openModal(
      'Add Skill',
      `
        <form id="modal-skill-form">
          <div class="form-field"><label>Skill Name</label><input id="ms-name" class="form-control" placeholder="e.g. TypeScript" required /></div>
          <div class="form-grid">
            <div class="form-field">
              <label>Category</label>
              <select id="ms-cat" class="form-control">
                <option value="programming">Programming</option>
                <option value="frontend">Frontend</option>
                <option value="backend">Backend</option>
                <option value="databases">Databases</option>
                <option value="devops">DevOps</option>
                <option value="tools">Tools</option>
              </select>
            </div>
            <div class="form-field">
              <label>Proficiency Level</label>
              <select id="ms-level" class="form-control">
                <option value="expert">Expert</option>
                <option value="advanced" selected>Advanced</option>
                <option value="intermediate">Intermediate</option>
                <option value="beginner">Beginner</option>
              </select>
            </div>
          </div>
          <div class="form-field"><label>Proficiency Score (%)</label><input id="ms-score" type="number" min="1" max="100" value="88" class="form-control" /></div>
          <button type="submit" class="btn-purple" style="width:100%;">Add Skill</button>
        </form>
      `
    );

    document.getElementById('modal-skill-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('ms-name').value.trim();
      const category = document.getElementById('ms-cat').value;
      const proficiencyLevel = document.getElementById('ms-level').value;
      const proficiencyScore = Number(document.getElementById('ms-score').value) || 85;
      try {
        await this.api('/api/v1/skills', {
          method: 'POST',
          body: JSON.stringify({ name, category, proficiencyLevel, proficiencyScore }),
        });
        await this.api('/api/v1/dashboard/activity', {
          method: 'POST',
          body: JSON.stringify({ action: 'skill_added', entityType: 'skill', title: `Skill added: ${name} (${proficiencyScore}%)` }),
        });
        this.closeModal();
        this.toast('Skill added!', 'success');
        await this.loadDashboard();
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });
  }

  openAddCertificateModal() {
    this.openModal(
      'Add Certificate',
      `
        <form id="modal-cert-form">
          <div class="form-field"><label>Certificate Title</label><input id="mc-title" class="form-control" required /></div>
          <div class="form-field"><label>Issuing Organization</label><input id="mc-issuer" class="form-control" required /></div>
          <div class="form-field"><label>Issue Date</label><input id="mc-date" type="date" class="form-control" value="2026-11-01" required /></div>
          <div class="form-field"><label>Credential URL (optional)</label><input id="mc-url" class="form-control" placeholder="https://..." /></div>
          <button type="submit" class="btn-purple" style="width:100%;">Save Certificate</button>
        </form>
      `
    );

    document.getElementById('modal-cert-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('mc-title').value.trim();
      const issuer = document.getElementById('mc-issuer').value.trim();
      const issueDate = document.getElementById('mc-date').value;
      const credentialUrl = document.getElementById('mc-url').value.trim() || undefined;
      try {
        await this.api('/api/v1/certificates', {
          method: 'POST',
          body: JSON.stringify({ title, issuer, issueDate, credentialUrl, isPrivate: false }),
        });
        this.closeModal();
        this.toast('Certificate added!', 'success');
        await this.loadDashboard();
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });
  }

  openAddExperienceModal() {
    this.openModal(
      'Add Experience / Internship',
      `
        <form id="modal-exp-form">
          <div class="form-field"><label>Company</label><input id="me-company" class="form-control" required /></div>
          <div class="form-field"><label>Role Title</label><input id="me-role" class="form-control" required /></div>
          <div class="form-grid">
            <div class="form-field"><label>Start Date</label><input id="me-start" type="date" class="form-control" value="2026-06-01" required /></div>
            <div class="form-field"><label>End Date</label><input id="me-end" type="date" class="form-control" value="2026-09-01" /></div>
          </div>
          <div class="form-field"><label>Description</label><textarea id="me-desc" rows="3" class="form-control" required></textarea></div>
          <button type="submit" class="btn-purple" style="width:100%;">Save Experience</button>
        </form>
      `
    );

    document.getElementById('modal-exp-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const company = document.getElementById('me-company').value.trim();
      const role = document.getElementById('me-role').value.trim();
      const startDate = document.getElementById('me-start').value;
      const endDate = document.getElementById('me-end').value || undefined;
      const description = document.getElementById('me-desc').value.trim();
      try {
        await this.api('/api/v1/internships', {
          method: 'POST',
          body: JSON.stringify({ company, role, startDate, endDate, description, isPrivate: false }),
        });
        this.closeModal();
        this.toast('Experience added!', 'success');
        await this.loadDashboard();
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });
  }

  async downloadResumePdf() {
    try {
      const res = await this.api('/api/v1/resume/download');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${this.summary?.profile?.firstName || 'Student'}_Pathfolio_Resume.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      this.toast('Resume PDF downloaded!', 'success');
    } catch (err) {
      this.toast(err.message, 'error');
    }
  }

  _bindEvents() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => this.switchView(btn.dataset.view));
    });

    document.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => this.switchView(el.dataset.goto));
    });

    document.getElementById('ql-new-project')?.addEventListener('click', () => this.openAddProjectModal());
    document.getElementById('right-edit-profile-btn')?.addEventListener('click', () => this.switchView('about'));
    document.getElementById('quick-change-avatar-btn')?.addEventListener('click', () => this.switchView('about'));

    document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      this.applyTheme(current === 'dark' ? 'light' : 'dark', true);
    });

    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      document.getElementById('sidebar')?.classList.toggle('open');
    });

    document.getElementById('dash-modal-close')?.addEventListener('click', () => this.closeModal());
    document.getElementById('dash-modal-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'dash-modal-overlay') this.closeModal();
    });

    const userBtn = document.getElementById('user-menu-btn');
    const userDd = document.getElementById('user-dropdown');
    userBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      userDd.hidden = !userDd.hidden;
      document.getElementById('notif-dropdown').hidden = true;
    });

    userDd?.querySelectorAll('[data-action]').forEach((item) => {
      item.addEventListener('click', () => {
        userDd.hidden = true;
        const action = item.dataset.action;
        if (action === 'profile') this.switchView('about');
        if (action === 'resume') this.switchView('resume');
        if (action === 'logout') this.signOut();
      });
    });

    const notifBtn = document.getElementById('notif-btn');
    const notifDd = document.getElementById('notif-dropdown');
    notifBtn?.addEventListener('click', async (e) => {
      e.stopPropagation();
      userDd.hidden = true;
      notifDd.hidden = !notifDd.hidden;
      if (!notifDd.hidden) {
        const list = this.summary?.notifications || [];
        notifDd.innerHTML =
          list.length === 0
            ? '<div style="padding:12px;font-size:12.5px;color:var(--text-secondary);">No notifications yet.</div>'
            : list
                .map(
                  (n) => `
              <div style="padding:9px 10px;border-bottom:1px solid var(--glass-inner-border);">
                <div style="font-size:12.5px;font-weight:700;">${this._esc(n.title)}</div>
                <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">${this._esc(n.message)}</div>
              </div>`
                )
                .join('');
        await this.api('/api/v1/dashboard/notifications/read', { method: 'PATCH' }).catch(() => {});
        document.getElementById('notif-dot').hidden = true;
      }
    });

    const searchInput = document.getElementById('global-search-input');
    const searchDd = document.getElementById('search-dropdown');
    let searchTimer = null;

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInput?.focus();
      }
    });

    searchInput?.addEventListener('input', () => {
      clearTimeout(searchTimer);
      const q = searchInput.value.trim();
      if (!q) {
        searchDd.hidden = true;
        return;
      }
      searchTimer = setTimeout(async () => {
        try {
          const data = await this.api(`/api/v1/dashboard/search?q=${encodeURIComponent(q)}`);
          if (!data.results || data.results.length === 0) {
            searchDd.innerHTML = '<div style="padding:10px;font-size:12.5px;color:var(--text-secondary);">No matches found.</div>';
          } else {
            searchDd.innerHTML = data.results
              .map(
                (r) => `
              <button type="button" class="search-result-item" data-tab="${this._esc(r.tab)}">
                <div>
                  <div style="font-size:13px;font-weight:600;">${this._esc(r.title)}</div>
                  <div style="font-size:11px;color:var(--text-muted);">${this._esc((r.subtitle || '').slice(0, 60))}</div>
                </div>
                <span class="tech-pill">${this._esc(r.badge)}</span>
              </button>`
              )
              .join('');
            searchDd.querySelectorAll('.search-result-item').forEach((item) => {
              item.addEventListener('click', () => {
                searchDd.hidden = true;
                const rawTab = item.dataset.tab;
                const tab = (rawTab === 'certificates' || rawTab === 'certificate' || rawTab === 'experience') ? 'achievements' : rawTab;
                this.switchView(tab);
              });
            });
          }
          searchDd.hidden = false;
        } catch {
          searchDd.hidden = true;
        }
      }, 180);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.user-menu-wrap')) userDd.hidden = true;
      if (!e.target.closest('.notif-wrap')) notifDd.hidden = true;
      if (!e.target.closest('.search-pill-wrap')) searchDd.hidden = true;
    });
  }

  toast(message, type = 'info') {
    const stack = document.getElementById('toast-stack');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  _esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new PathfolioDashboard();
});
