/**
 * Reusable Responsive Forms and Detail Views for Phase 5 Modules:
 * - InternshipForm
 * - AchievementForm
 * - PublicationForm
 * - PatentForm
 * - DetailViewModal
 * - VerificationDialog
 */

function escapeHtml(text) {
  if (!text) return '';
  return String(text).replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[m]));
}

/**
 * 1. Internship Form
 */
export class InternshipForm {
  constructor({ onSubmit, onCancel, initialData = null }) {
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;
    this.initialData = initialData;
    this.isEditing = !!initialData?.id;
  }

  render() {
    const data = this.initialData || {
      company: '',
      role: '',
      description: '',
      startDate: '',
      endDate: '',
      isCurrent: false,
      skillsGained: [],
      location: '',
      isPrivate: true,
    };

    const startDateStr = data.startDate ? new Date(data.startDate).toISOString().split('T')[0] : '';
    const endDateStr = data.endDate ? new Date(data.endDate).toISOString().split('T')[0] : '';
    const skillsStr = Array.isArray(data.skillsGained) ? data.skillsGained.join(', ') : (data.skillsGained || '');

    const container = document.createElement('div');
    container.className = 'module-form-container';
    container.innerHTML = `
      <form id="internship-form" novalidate>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="intern-company">Company / Organization *</label>
            <input 
              type="text" 
              id="intern-company" 
              class="form-input" 
              placeholder="e.g. Google, Microsoft, Startup Lab" 
              required 
              maxlength="255" 
              value="${escapeHtml(data.company || data.companyName || '')}"
            />
            <div class="error-msg" id="intern-company-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="intern-role">Role / Position *</label>
            <input 
              type="text" 
              id="intern-role" 
              class="form-input" 
              placeholder="e.g. Software Engineering Intern" 
              required 
              maxlength="200" 
              value="${escapeHtml(data.role || data.roleTitle || '')}"
            />
            <div class="error-msg" id="intern-role-error"></div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="intern-start-date">Start Date *</label>
            <input 
              type="date" 
              id="intern-start-date" 
              class="form-input" 
              required 
              value="${startDateStr}"
            />
            <div class="error-msg" id="intern-start-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="intern-end-date">End Date</label>
            <input 
              type="date" 
              id="intern-end-date" 
              class="form-input" 
              value="${endDateStr}" 
              ${data.isCurrent ? 'disabled' : ''}
            />
            <div style="margin-top: 0.35rem;">
              <label class="checkbox-label" style="font-size: 0.8rem;">
                <input type="checkbox" id="intern-is-current" ${data.isCurrent ? 'checked' : ''} />
                Currently working in this role
              </label>
            </div>
            <div class="error-msg" id="intern-end-error"></div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="intern-location">Location (optional)</label>
          <input 
            type="text" 
            id="intern-location" 
            class="form-input" 
            placeholder="e.g. San Francisco, CA / Remote" 
            maxlength="150" 
            value="${escapeHtml(data.location || '')}"
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="intern-skills">Skills Gained (comma-separated)</label>
          <input 
            type="text" 
            id="intern-skills" 
            class="form-input" 
            placeholder="e.g. React, Node.js, Kubernetes, CI/CD" 
            value="${escapeHtml(skillsStr)}"
          />
          <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.25rem;">
            Separate multiple skills with commas
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="intern-desc">Role Description & Responsibilities *</label>
          <textarea 
            id="intern-desc" 
            class="form-textarea" 
            rows="4" 
            placeholder="Describe your key projects, contributions, and achievements during this internship..." 
            required 
            maxlength="5000"
          >${escapeHtml(data.description || '')}</textarea>
          <div class="error-msg" id="intern-desc-error"></div>
        </div>

        <div class="form-group">
          <label class="checkbox-label">
            <input type="checkbox" id="intern-private" ${data.isPrivate !== false ? 'checked' : ''} />
            Keep record private by default (visible only to you and verified institutional reviewers)
          </label>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="intern-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" id="intern-submit-btn">
            ${this.isEditing ? 'Save Changes' : 'Add Internship'}
          </button>
        </div>
      </form>
    `;

    this._bindEvents(container);
    return container;
  }

  _bindEvents(container) {
    const isCurrentCheck = container.querySelector('#intern-is-current');
    const endDateInput = container.querySelector('#intern-end-date');
    const cancelBtn = container.querySelector('#intern-cancel-btn');
    const form = container.querySelector('#internship-form');

    isCurrentCheck.addEventListener('change', () => {
      endDateInput.disabled = isCurrentCheck.checked;
      if (isCurrentCheck.checked) endDateInput.value = '';
    });

    cancelBtn.addEventListener('click', () => {
      if (this.onCancel) this.onCancel();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      container.querySelectorAll('.error-msg').forEach(el => el.textContent = '');

      const company = container.querySelector('#intern-company').value.trim();
      const role = container.querySelector('#intern-role').value.trim();
      const startDate = container.querySelector('#intern-start-date').value;
      const endDate = container.querySelector('#intern-end-date').value;
      const isCurrent = isCurrentCheck.checked;
      const location = container.querySelector('#intern-location').value.trim();
      const desc = container.querySelector('#intern-desc').value.trim();
      const skillsRaw = container.querySelector('#intern-skills').value.trim();

      let hasError = false;
      if (!company || company.length < 2) {
        container.querySelector('#intern-company-error').textContent = 'Company name must be at least 2 characters';
        hasError = true;
      }
      if (!role || role.length < 2) {
        container.querySelector('#intern-role-error').textContent = 'Role title must be at least 2 characters';
        hasError = true;
      }
      if (!startDate) {
        container.querySelector('#intern-start-error').textContent = 'Start date is required';
        hasError = true;
      }
      if (endDate && !isCurrent && new Date(endDate) < new Date(startDate)) {
        container.querySelector('#intern-end-error').textContent = 'End date cannot be prior to start date';
        hasError = true;
      }
      if (!desc || desc.length < 10) {
        container.querySelector('#intern-desc-error').textContent = 'Description must be at least 10 characters';
        hasError = true;
      }

      if (hasError) return;

      const submitBtn = container.querySelector('#intern-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      const skillsGained = skillsRaw
        ? skillsRaw.split(',').map(s => s.trim()).filter(Boolean)
        : [];

      const payload = {
        company,
        role,
        startDate,
        endDate: isCurrent ? null : (endDate || null),
        isCurrent,
        location: location || null,
        description: desc,
        skillsGained,
        isPrivate: container.querySelector('#intern-private').checked,
      };

      try {
        await this.onSubmit(payload);
      } catch (err) {
        container.querySelector('#intern-company-error').textContent = err.message;
        submitBtn.disabled = false;
        submitBtn.textContent = this.isEditing ? 'Save Changes' : 'Add Internship';
      }
    });
  }
}

/**
 * 2. Achievement Form
 */
export class AchievementForm {
  constructor({ onSubmit, onCancel, onUpload, initialData = null }) {
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;
    this.onUpload = onUpload;
    this.initialData = initialData;
    this.isEditing = !!initialData?.id;
    this.uploadedFileRef = initialData?.evidenceReference || null;
  }

  render() {
    const data = this.initialData || {
      title: '',
      organization: '',
      date: '',
      description: '',
      isPrivate: true,
    };

    const dateStr = data.date ? new Date(data.date).toISOString().split('T')[0] : '';

    const container = document.createElement('div');
    container.className = 'module-form-container';
    container.innerHTML = `
      <form id="achievement-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="achieve-title">Achievement Title *</label>
          <input 
            type="text" 
            id="achieve-title" 
            class="form-input" 
            placeholder="e.g. 1st Place - Global Hackathon 2026, Dean's Honors List" 
            required 
            maxlength="255" 
            value="${escapeHtml(data.title || '')}"
          />
          <div class="error-msg" id="achieve-title-error"></div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="achieve-org">Awarding Organization *</label>
            <input 
              type="text" 
              id="achieve-org" 
              class="form-input" 
              placeholder="e.g. IEEE, MIT, National Science Foundation" 
              required 
              maxlength="255" 
              value="${escapeHtml(data.organization || data.issuer || '')}"
            />
            <div class="error-msg" id="achieve-org-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="achieve-date">Date Awarded *</label>
            <input 
              type="date" 
              id="achieve-date" 
              class="form-input" 
              required 
              value="${dateStr}"
            />
            <div class="error-msg" id="achieve-date-error"></div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="achieve-desc">Description & Significance *</label>
          <textarea 
            id="achieve-desc" 
            class="form-textarea" 
            rows="4" 
            placeholder="Highlight competition scope, team size, criteria, and outcomes..." 
            required 
            maxlength="5000"
          >${escapeHtml(data.description || '')}</textarea>
          <div class="error-msg" id="achieve-desc-error"></div>
        </div>

        <!-- Evidence Upload / Document Reference -->
        <div class="form-group">
          <label class="form-label">Evidence Proof / Certificate (PDF, PNG, JPG, max 5MB)</label>
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <input type="file" id="achieve-file-input" class="form-input" accept=".pdf,image/png,image/jpeg,image/webp" />
            <button type="button" class="btn btn-secondary btn-sm" id="achieve-upload-btn">Upload</button>
          </div>
          <div id="achieve-upload-status" style="font-size: 0.8rem; margin-top: 0.35rem; color: var(--text-muted);">
            ${this.uploadedFileRef ? `Attached Proof: <a href="${this.uploadedFileRef}" target="_blank" style="color:var(--accent-primary);">${this.uploadedFileRef}</a>` : 'No file attached yet (optional).'}
          </div>
        </div>

        <div class="form-group">
          <label class="checkbox-label">
            <input type="checkbox" id="achieve-private" ${data.isPrivate !== false ? 'checked' : ''} />
            Keep achievement private by default (visible only to you and verified institutional reviewers)
          </label>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="achieve-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" id="achieve-submit-btn">
            ${this.isEditing ? 'Save Changes' : 'Add Achievement'}
          </button>
        </div>
      </form>
    `;

    this._bindEvents(container);
    return container;
  }

  _bindEvents(container) {
    const fileInput = container.querySelector('#achieve-file-input');
    const uploadBtn = container.querySelector('#achieve-upload-btn');
    const uploadStatus = container.querySelector('#achieve-upload-status');
    const cancelBtn = container.querySelector('#achieve-cancel-btn');
    const form = container.querySelector('#achievement-form');

    uploadBtn?.addEventListener('click', async () => {
      const file = fileInput.files?.[0];
      if (!file) {
        uploadStatus.textContent = 'Please choose a file to upload';
        uploadStatus.style.color = 'var(--danger)';
        return;
      }
      uploadStatus.textContent = 'Uploading evidence file safely...';
      uploadStatus.style.color = 'var(--accent-primary)';

      try {
        const formData = new FormData();
        formData.append('file', file);
        const result = await this.onUpload(formData);
        this.uploadedFileRef = result.fileUrl;
        uploadStatus.innerHTML = `✓ Uploaded: <a href="${result.fileUrl}" target="_blank" style="color:var(--success);">${result.originalName}</a> (${(result.size / 1024).toFixed(1)} KB)`;
      } catch (err) {
        uploadStatus.textContent = `Upload failed: ${err.message}`;
        uploadStatus.style.color = 'var(--danger)';
      }
    });

    cancelBtn.addEventListener('click', () => {
      if (this.onCancel) this.onCancel();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      container.querySelectorAll('.error-msg').forEach(el => el.textContent = '');

      const title = container.querySelector('#achieve-title').value.trim();
      const org = container.querySelector('#achieve-org').value.trim();
      const date = container.querySelector('#achieve-date').value;
      const desc = container.querySelector('#achieve-desc').value.trim();

      let hasError = false;
      if (!title || title.length < 2) {
        container.querySelector('#achieve-title-error').textContent = 'Title must be at least 2 characters';
        hasError = true;
      }
      if (!org || org.length < 2) {
        container.querySelector('#achieve-org-error').textContent = 'Organization must be at least 2 characters';
        hasError = true;
      }
      if (!date) {
        container.querySelector('#achieve-date-error').textContent = 'Date awarded is required';
        hasError = true;
      }
      if (!desc || desc.length < 10) {
        container.querySelector('#achieve-desc-error').textContent = 'Description must be at least 10 characters';
        hasError = true;
      }

      if (hasError) return;

      const submitBtn = container.querySelector('#achieve-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      const payload = {
        title,
        organization: org,
        date,
        description: desc,
        evidenceReference: this.uploadedFileRef,
        isPrivate: container.querySelector('#achieve-private').checked,
      };

      try {
        await this.onSubmit(payload);
      } catch (err) {
        container.querySelector('#achieve-title-error').textContent = err.message;
        submitBtn.disabled = false;
        submitBtn.textContent = this.isEditing ? 'Save Changes' : 'Add Achievement';
      }
    });
  }
}

/**
 * 3. Publication Form
 */
export class PublicationForm {
  constructor({ onSubmit, onCancel, initialData = null }) {
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;
    this.initialData = initialData;
    this.isEditing = !!initialData?.id;
  }

  render() {
    const data = this.initialData || {
      title: '',
      authors: [],
      venue: '',
      date: '',
      doiUrl: '',
      abstract: '',
      isPrivate: true,
    };

    const dateStr = data.date ? new Date(data.date).toISOString().split('T')[0] : '';
    const authorsStr = Array.isArray(data.authors) ? data.authors.join(', ') : (data.authors || '');

    const container = document.createElement('div');
    container.className = 'module-form-container';
    container.innerHTML = `
      <form id="publication-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="pub-title">Paper / Publication Title *</label>
          <input 
            type="text" 
            id="pub-title" 
            class="form-input" 
            placeholder="e.g. Distributed Consensus in Edge Computing Environments" 
            required 
            maxlength="300" 
            value="${escapeHtml(data.title || '')}"
          />
          <div class="error-msg" id="pub-title-error"></div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pub-authors">Authors (comma-separated) *</label>
            <input 
              type="text" 
              id="pub-authors" 
              class="form-input" 
              placeholder="e.g. Alex Rivera, Dr. Jane Doe, Marcus Chen" 
              required 
              value="${escapeHtml(authorsStr)}"
            />
            <div class="error-msg" id="pub-authors-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="pub-venue">Venue / Conference / Journal *</label>
            <input 
              type="text" 
              id="pub-venue" 
              class="form-input" 
              placeholder="e.g. IEEE ICDCS 2026, ACM SIGMOD, NeurIPS" 
              required 
              maxlength="255" 
              value="${escapeHtml(data.venue || data.publisher || '')}"
            />
            <div class="error-msg" id="pub-venue-error"></div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pub-date">Publication Date *</label>
            <input 
              type="date" 
              id="pub-date" 
              class="form-input" 
              required 
              value="${dateStr}"
            />
            <div class="error-msg" id="pub-date-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="pub-doi">DOI or Publication URL</label>
            <input 
              type="url" 
              id="pub-doi" 
              class="form-input" 
              placeholder="https://doi.org/10.1109/... or https://arxiv.org/..." 
              value="${escapeHtml(data.doiUrl || '')}"
            />
            <div class="error-msg" id="pub-doi-error"></div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="pub-abstract">Abstract (optional)</label>
          <textarea 
            id="pub-abstract" 
            class="form-textarea" 
            rows="4" 
            placeholder="Paper summary, methodology, and primary experimental contributions..." 
            maxlength="5000"
          >${escapeHtml(data.abstract || '')}</textarea>
        </div>

        <div class="form-group">
          <label class="checkbox-label">
            <input type="checkbox" id="pub-private" ${data.isPrivate !== false ? 'checked' : ''} />
            Keep publication private by default (visible only to you and verified institutional reviewers)
          </label>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="pub-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" id="pub-submit-btn">
            ${this.isEditing ? 'Save Changes' : 'Add Publication'}
          </button>
        </div>
      </form>
    `;

    this._bindEvents(container);
    return container;
  }

  _bindEvents(container) {
    const cancelBtn = container.querySelector('#pub-cancel-btn');
    const form = container.querySelector('#publication-form');

    cancelBtn.addEventListener('click', () => {
      if (this.onCancel) this.onCancel();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      container.querySelectorAll('.error-msg').forEach(el => el.textContent = '');

      const title = container.querySelector('#pub-title').value.trim();
      const authorsRaw = container.querySelector('#pub-authors').value.trim();
      const venue = container.querySelector('#pub-venue').value.trim();
      const date = container.querySelector('#pub-date').value;
      const doiUrl = container.querySelector('#pub-doi').value.trim();
      const abstract = container.querySelector('#pub-abstract').value.trim();

      const authors = authorsRaw
        ? authorsRaw.split(',').map(a => a.trim()).filter(Boolean)
        : [];

      let hasError = false;
      if (!title || title.length < 2) {
        container.querySelector('#pub-title-error').textContent = 'Title must be at least 2 characters';
        hasError = true;
      }
      if (authors.length === 0) {
        container.querySelector('#pub-authors-error').textContent = 'At least one author is required';
        hasError = true;
      }
      if (!venue || venue.length < 2) {
        container.querySelector('#pub-venue-error').textContent = 'Venue is required';
        hasError = true;
      }
      if (!date) {
        container.querySelector('#pub-date-error').textContent = 'Publication date is required';
        hasError = true;
      }
      if (doiUrl && !/^https?:\/\/.+/i.test(doiUrl)) {
        container.querySelector('#pub-doi-error').textContent = 'DOI/URL must start with http:// or https://';
        hasError = true;
      }

      if (hasError) return;

      const submitBtn = container.querySelector('#pub-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      const payload = {
        title,
        authors,
        venue,
        date,
        doiUrl: doiUrl || null,
        abstract: abstract || null,
        isPrivate: container.querySelector('#pub-private').checked,
      };

      try {
        await this.onSubmit(payload);
      } catch (err) {
        container.querySelector('#pub-title-error').textContent = err.message;
        submitBtn.disabled = false;
        submitBtn.textContent = this.isEditing ? 'Save Changes' : 'Add Publication';
      }
    });
  }
}

/**
 * 4. Patent Form
 */
export class PatentForm {
  constructor({ onSubmit, onCancel, initialData = null }) {
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;
    this.initialData = initialData;
    this.isEditing = !!initialData?.id;
  }

  render() {
    const data = this.initialData || {
      title: '',
      inventors: [],
      patentNumber: '',
      filingDate: '',
      grantDate: '',
      status: 'applied',
      officialReference: '',
      description: '',
      isPrivate: true,
    };

    const filingStr = data.filingDate ? new Date(data.filingDate).toISOString().split('T')[0] : '';
    const grantStr = data.grantDate ? new Date(data.grantDate).toISOString().split('T')[0] : '';
    const inventorsStr = Array.isArray(data.inventors) ? data.inventors.join(', ') : (data.inventors || '');

    const container = document.createElement('div');
    container.className = 'module-form-container';
    container.innerHTML = `
      <form id="patent-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="pat-title">Invention / Patent Title *</label>
          <input 
            type="text" 
            id="pat-title" 
            class="form-input" 
            placeholder="e.g. Method and Apparatus for Low-Latency Distributed State Replication" 
            required 
            maxlength="300" 
            value="${escapeHtml(data.title || '')}"
          />
          <div class="error-msg" id="pat-title-error"></div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pat-inventors">Inventors (comma-separated) *</label>
            <input 
              type="text" 
              id="pat-inventors" 
              class="form-input" 
              placeholder="e.g. Alex Rivera, Dr. Alan Turing" 
              required 
              value="${escapeHtml(inventorsStr)}"
            />
            <div class="error-msg" id="pat-inventors-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="pat-number">Application or Patent Number *</label>
            <input 
              type="text" 
              id="pat-number" 
              class="form-input" 
              placeholder="e.g. US 17/123,456 or WO2026/012345" 
              required 
              maxlength="100" 
              value="${escapeHtml(data.patentNumber || data.applicationNumber || '')}"
            />
            <div class="error-msg" id="pat-number-error"></div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pat-filing-date">Filing Date *</label>
            <input 
              type="date" 
              id="pat-filing-date" 
              class="form-input" 
              required 
              value="${filingStr}"
            />
            <div class="error-msg" id="pat-filing-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="pat-grant-date">Grant Date (if granted)</label>
            <input 
              type="date" 
              id="pat-grant-date" 
              class="form-input" 
              value="${grantStr}"
            />
            <div class="error-msg" id="pat-grant-error"></div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pat-status">Legal Status *</label>
            <select id="pat-status" class="form-input">
              <option value="applied" ${data.status === 'applied' ? 'selected' : ''}>Applied / Under Examination</option>
              <option value="pending" ${data.status === 'pending' ? 'selected' : ''}>Pending Publication</option>
              <option value="granted" ${data.status === 'granted' ? 'selected' : ''}>Granted / Issued</option>
              <option value="rejected" ${data.status === 'rejected' ? 'selected' : ''}>Abandoned / Rejected</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="pat-ref">Official Reference / Patent Office URL</label>
            <input 
              type="url" 
              id="pat-ref" 
              class="form-input" 
              placeholder="https://patents.google.com/patent/..." 
              value="${escapeHtml(data.officialReference || '')}"
            />
            <div class="error-msg" id="pat-ref-error"></div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="pat-desc">Invention Abstract / Description</label>
          <textarea 
            id="pat-desc" 
            class="form-textarea" 
            rows="3" 
            placeholder="Technical summary of the inventive concept..." 
            maxlength="5000"
          >${escapeHtml(data.description || '')}</textarea>
        </div>

        <div class="form-group">
          <label class="checkbox-label">
            <input type="checkbox" id="pat-private" ${data.isPrivate !== false ? 'checked' : ''} />
            Keep patent record private by default (visible only to you and verified institutional reviewers)
          </label>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="pat-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" id="pat-submit-btn">
            ${this.isEditing ? 'Save Changes' : 'Add Patent'}
          </button>
        </div>
      </form>
    `;

    this._bindEvents(container);
    return container;
  }

  _bindEvents(container) {
    const cancelBtn = container.querySelector('#pat-cancel-btn');
    const form = container.querySelector('#patent-form');

    cancelBtn.addEventListener('click', () => {
      if (this.onCancel) this.onCancel();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      container.querySelectorAll('.error-msg').forEach(el => el.textContent = '');

      const title = container.querySelector('#pat-title').value.trim();
      const inventorsRaw = container.querySelector('#pat-inventors').value.trim();
      const patentNumber = container.querySelector('#pat-number').value.trim();
      const filingDate = container.querySelector('#pat-filing-date').value;
      const grantDate = container.querySelector('#pat-grant-date').value;
      const status = container.querySelector('#pat-status').value;
      const ref = container.querySelector('#pat-ref').value.trim();
      const desc = container.querySelector('#pat-desc').value.trim();

      const inventors = inventorsRaw
        ? inventorsRaw.split(',').map(i => i.trim()).filter(Boolean)
        : [];

      let hasError = false;
      if (!title || title.length < 2) {
        container.querySelector('#pat-title-error').textContent = 'Title must be at least 2 characters';
        hasError = true;
      }
      if (inventors.length === 0) {
        container.querySelector('#pat-inventors-error').textContent = 'At least one inventor is required';
        hasError = true;
      }
      if (!patentNumber) {
        container.querySelector('#pat-number-error').textContent = 'Patent/application number is required';
        hasError = true;
      }
      if (!filingDate) {
        container.querySelector('#pat-filing-error').textContent = 'Filing date is required';
        hasError = true;
      }
      if (grantDate && new Date(grantDate) < new Date(filingDate)) {
        container.querySelector('#pat-grant-error').textContent = 'Grant date cannot precede filing date';
        hasError = true;
      }
      if (ref && !/^https?:\/\/.+/i.test(ref)) {
        container.querySelector('#pat-ref-error').textContent = 'Reference must be a valid URL starting with http:// or https://';
        hasError = true;
      }

      if (hasError) return;

      const submitBtn = container.querySelector('#pat-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      const payload = {
        title,
        inventors,
        patentNumber,
        filingDate,
        grantDate: grantDate || null,
        status,
        officialReference: ref || null,
        description: desc || null,
        isPrivate: container.querySelector('#pat-private').checked,
      };

      try {
        await this.onSubmit(payload);
      } catch (err) {
        container.querySelector('#pat-title-error').textContent = err.message;
        submitBtn.disabled = false;
        submitBtn.textContent = this.isEditing ? 'Save Changes' : 'Add Patent';
      }
    });
  }
}

/**
 * 5. Detail View Modal Component
 */
export class DetailViewModal {
  static render(item, type, { onVerify, isAdmin, onClose }) {
    const container = document.createElement('div');
    container.className = 'detail-view-container';

    const isVerified = (item.verificationStatus || 'pending').toLowerCase() === 'verified';
    const isRejected = (item.verificationStatus || 'pending').toLowerCase() === 'rejected';

    const verificationBadgeHtml = isVerified
      ? `<span class="badge badge-verified">✓ Verified Authentic</span>`
      : isRejected
      ? `<span class="badge badge-rejected">✕ Verification Declined</span>`
      : `<span class="badge badge-pending">⏳ Pending Verification</span>`;

    const privacyBadgeHtml = item.isPrivate !== false
      ? `<span class="badge badge-private">🔒 Private</span>`
      : `<span class="badge badge-public">🌐 Public</span>`;

    let specificContent = '';
    let documentLink = item.documentReference || item.evidenceReference || item.officialReference || item.certificateUrl || item.credentialUrl || item.doiUrl;

    if (type === 'Certificate') {
      specificContent = `
        <div class="detail-row"><strong>Issuer:</strong> <span>${escapeHtml(item.issuer || item.issuingOrganization)}</span></div>
        <div class="detail-row"><strong>Issue Date:</strong> <span>${new Date(item.issueDate).toLocaleDateString()}</span></div>
        <div class="detail-row"><strong>Expires:</strong> <span>${item.doesNotExpire ? 'Does not expire' : (item.expirationDate ? new Date(item.expirationDate).toLocaleDateString() : 'N/A')}</span></div>
        ${item.credentialId ? `<div class="detail-row"><strong>Credential ID:</strong> <code>${escapeHtml(item.credentialId)}</code></div>` : ''}
      `;
    } else if (type === 'Internship') {
      const start = new Date(item.startDate).toLocaleDateString();
      const end = item.isCurrent ? 'Present' : (item.endDate ? new Date(item.endDate).toLocaleDateString() : 'N/A');
      specificContent = `
        <div class="detail-row"><strong>Company:</strong> <span>${escapeHtml(item.company || item.companyName)}</span></div>
        <div class="detail-row"><strong>Role:</strong> <span>${escapeHtml(item.role || item.roleTitle)}</span></div>
        <div class="detail-row"><strong>Duration:</strong> <span>${start} - ${end}</span></div>
        ${item.location ? `<div class="detail-row"><strong>Location:</strong> <span>${escapeHtml(item.location)}</span></div>` : ''}
        <div class="detail-row"><strong>Description:</strong> <p class="detail-desc">${escapeHtml(item.description)}</p></div>
        ${(item.skillsGained && item.skillsGained.length > 0) ? `
          <div class="detail-row">
            <strong>Skills Gained:</strong>
            <div class="project-tech-tags" style="margin-top:0.35rem;">
              ${item.skillsGained.map(s => `<span class="tech-tag">${escapeHtml(s)}</span>`).join('')}
            </div>
          </div>
        ` : ''}
      `;
    } else if (type === 'Achievement') {
      specificContent = `
        <div class="detail-row"><strong>Organization:</strong> <span>${escapeHtml(item.organization || item.issuer)}</span></div>
        <div class="detail-row"><strong>Date Awarded:</strong> <span>${new Date(item.date).toLocaleDateString()}</span></div>
        <div class="detail-row"><strong>Description:</strong> <p class="detail-desc">${escapeHtml(item.description)}</p></div>
      `;
    } else if (type === 'Publication') {
      const authors = Array.isArray(item.authors) ? item.authors.join(', ') : item.authors;
      specificContent = `
        <div class="detail-row"><strong>Authors:</strong> <span>${escapeHtml(authors)}</span></div>
        <div class="detail-row"><strong>Venue / Journal:</strong> <span>${escapeHtml(item.venue || item.publisher)}</span></div>
        <div class="detail-row"><strong>Publication Date:</strong> <span>${new Date(item.date).toLocaleDateString()}</span></div>
        ${item.abstract ? `<div class="detail-row"><strong>Abstract:</strong> <p class="detail-desc">${escapeHtml(item.abstract)}</p></div>` : ''}
      `;
    } else if (type === 'Patent') {
      const inventors = Array.isArray(item.inventors) ? item.inventors.join(', ') : item.inventors;
      specificContent = `
        <div class="detail-row"><strong>Inventors:</strong> <span>${escapeHtml(inventors)}</span></div>
        <div class="detail-row"><strong>Patent / Application #:</strong> <code>${escapeHtml(item.patentNumber)}</code></div>
        <div class="detail-row"><strong>Filing Date:</strong> <span>${new Date(item.filingDate).toLocaleDateString()}</span></div>
        ${item.grantDate ? `<div class="detail-row"><strong>Grant Date:</strong> <span>${new Date(item.grantDate).toLocaleDateString()}</span></div>` : ''}
        <div class="detail-row"><strong>Status:</strong> <span class="badge badge-status-${item.status}">${(item.status || '').toUpperCase()}</span></div>
        ${item.description ? `<div class="detail-row"><strong>Description:</strong> <p class="detail-desc">${escapeHtml(item.description)}</p></div>` : ''}
      `;
    }

    container.innerHTML = `
      <div class="detail-header">
        <div class="detail-badges" style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom: 0.75rem;">
          ${verificationBadgeHtml}
          ${privacyBadgeHtml}
        </div>
        <h2 style="margin: 0 0 0.5rem 0; font-size: 1.35rem; color: var(--text-primary);">${escapeHtml(item.title || item.role)}</h2>
      </div>

      <!-- Trust & Verification Notice -->
      <div class="authenticity-disclaimer ${isVerified ? 'verified-notice' : 'pending-notice'}">
        <div style="font-weight:600; margin-bottom: 0.2rem;">
          ${isVerified ? '🛡️ Institutional Verification Confirmed' : '⚠️ Authenticity & Verification Notice'}
        </div>
        <div style="font-size: 0.85rem; line-height: 1.4;">
          ${isVerified 
            ? 'This record has been officially inspected and verified against authoritative institutional records.' 
            : 'Uploaded certificates and student-submitted records are never claimed authentic until officially inspected and verified by an authorized institutional reviewer.'}
        </div>
      </div>

      <div class="detail-body" style="margin: 1.25rem 0;">
        ${specificContent}

        ${documentLink ? `
          <div class="detail-row" style="margin-top: 1rem; padding-top: 0.75rem; border-top: 1px solid var(--border-color);">
            <strong>Attached Proof / Reference:</strong>
            <div style="margin-top: 0.35rem;">
              <a href="${documentLink}" target="_blank" class="btn btn-secondary btn-sm" style="display:inline-flex; align-items:center; gap:0.4rem;">
                📄 View Evidence / Document (${documentLink.endsWith('.pdf') ? 'PDF' : 'Web / Image'})
              </a>
            </div>
          </div>
        ` : ''}
      </div>

      ${isAdmin ? `
        <div class="admin-verification-panel" style="margin-top: 1.5rem; padding: 1rem; border-radius: 8px; background: rgba(59, 130, 246, 0.08); border: 1px solid rgba(59, 130, 246, 0.2);">
          <div style="font-weight: 600; font-size: 0.95rem; margin-bottom: 0.5rem; color: var(--accent-primary);">
            👮 Administrator Review Actions
          </div>
          <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.75rem;">
            As an institutional administrator, review the attached proof and assign verified or rejected status.
          </p>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="admin-verify-btn" style="background: var(--success); border-color: var(--success);">
              ✓ Mark as Verified
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="admin-reject-btn" style="color: var(--danger); border-color: var(--danger);">
              ✕ Reject Verification
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="admin-pending-btn">
              ⏳ Reset to Pending
            </button>
          </div>
        </div>
      ` : ''}

      <div class="modal-footer" style="margin-top: 1.5rem; display: flex; justify-content: flex-end;">
        <button type="button" class="btn btn-secondary" id="detail-close-btn">Close</button>
      </div>
    `;

    container.querySelector('#detail-close-btn')?.addEventListener('click', () => onClose && onClose());
    if (isAdmin) {
      container.querySelector('#admin-verify-btn')?.addEventListener('click', () => onVerify && onVerify(item, 'verified'));
      container.querySelector('#admin-reject-btn')?.addEventListener('click', () => onVerify && onVerify(item, 'rejected'));
      container.querySelector('#admin-pending-btn')?.addEventListener('click', () => onVerify && onVerify(item, 'pending'));
    }

    return container;
  }
}
