/**
 * Reusable Project Form Component
 */
export class ProjectForm {
  /**
   * @param {object} options
   * @param {function} options.onSubmit - Callback when form is submitted (data) => Promise
   * @param {function} options.onCancel - Callback when cancelled
   * @param {object} [options.initialData] - Data for editing
   */
  constructor({ onSubmit, onCancel, initialData = null }) {
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;
    this.initialData = initialData;
    this.isEditing = !!initialData?.id;
    this.technologies = [...(initialData?.technologies || [])];
  }

  render() {
    const data = this.initialData || {
      title: '',
      description: '',
      type: 'personal',
      startDate: '',
      endDate: '',
      contribution: '',
      repositoryUrl: '',
      demoUrl: '',
      thumbnailUrl: '',
      isFeatured: false,
    };

    const startDateStr = data.startDate ? new Date(data.startDate).toISOString().split('T')[0] : '';
    const endDateStr = data.endDate ? new Date(data.endDate).toISOString().split('T')[0] : '';

    const container = document.createElement('div');
    container.className = 'project-form-container';
    container.innerHTML = `
      <form id="project-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="project-title">
            Project Title *
            <span class="form-hint" id="title-counter">0/255</span>
          </label>
          <input 
            type="text" 
            id="project-title" 
            name="title" 
            class="form-input" 
            placeholder="e.g. Distributed Cloud File Storage" 
            required 
            minlength="2" 
            maxlength="255" 
            value="${this._escapeHtml(data.title || '')}"
          />
          <div class="error-msg" id="title-error"></div>
        </div>

        <div class="form-group">
          <label class="form-label" for="project-description">
            Description *
            <span class="form-hint" id="desc-counter">0/5000</span>
          </label>
          <textarea 
            id="project-description" 
            name="description" 
            class="form-textarea" 
            placeholder="Explain what problem this project solves, architecture choices, and key accomplishments..." 
            required 
            minlength="10" 
            maxlength="5000"
          >${this._escapeHtml(data.description || '')}</textarea>
          <div class="error-msg" id="desc-error"></div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="project-type">Project Type</label>
            <select id="project-type" name="type" class="form-select">
              <option value="personal" ${data.type === 'personal' ? 'selected' : ''}>Personal Project</option>
              <option value="academic" ${data.type === 'academic' ? 'selected' : ''}>Academic Coursework</option>
              <option value="capstone" ${data.type === 'capstone' ? 'selected' : ''}>Senior Capstone</option>
              <option value="open_source" ${data.type === 'open_source' ? 'selected' : ''}>Open Source Contribution</option>
              <option value="internship" ${data.type === 'internship' ? 'selected' : ''}>Internship Work</option>
              <option value="hackathon" ${data.type === 'hackathon' ? 'selected' : ''}>Hackathon Build</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Featured Status</label>
            <div style="margin-top: 0.6rem;">
              <label class="checkbox-label" for="project-featured">
                <input 
                  type="checkbox" 
                  id="project-featured" 
                  name="isFeatured" 
                  ${data.isFeatured || data.is_featured ? 'checked' : ''}
                />
                Pin as Featured Project
              </label>
            </div>
          </div>
        </div>

        <!-- Technologies Tag Input -->
        <div class="form-group">
          <label class="form-label" for="tech-input">Technologies Used</label>
          <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
            <input 
              type="text" 
              id="tech-input" 
              class="form-input" 
              placeholder="Type tech name (e.g. React, Node.js) and press Add or Enter" 
            />
            <button type="button" class="btn btn-secondary btn-sm" id="add-tech-btn">Add</button>
          </div>
          <div class="project-tech-tags" id="tech-tags-list"></div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="project-start-date">Start Date</label>
            <input 
              type="date" 
              id="project-start-date" 
              name="startDate" 
              class="form-input" 
              value="${startDateStr}"
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="project-end-date">End Date</label>
            <input 
              type="date" 
              id="project-end-date" 
              name="endDate" 
              class="form-input" 
              value="${endDateStr}"
            />
            <div class="error-msg" id="date-error"></div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="project-contribution">
            Your Contribution & Role
            <span class="form-hint" id="contrib-counter">0/1000</span>
          </label>
          <input 
            type="text" 
            id="project-contribution" 
            name="contribution" 
            class="form-input" 
            placeholder="e.g. Architected the PostgreSQL schema and built the authentication pipeline" 
            maxlength="1000" 
            value="${this._escapeHtml(data.contribution || data.role || '')}"
          />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="project-repo-url">Repository URL</label>
            <input 
              type="url" 
              id="project-repo-url" 
              name="repositoryUrl" 
              class="form-input" 
              placeholder="https://github.com/username/project" 
              value="${this._escapeHtml(data.repositoryUrl || data.repository_url || '')}"
            />
            <div class="error-msg" id="repo-url-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="project-demo-url">Live Demo URL</label>
            <input 
              type="url" 
              id="project-demo-url" 
              name="demoUrl" 
              class="form-input" 
              placeholder="https://my-app.vercel.app" 
              value="${this._escapeHtml(data.demoUrl || data.demo_url || data.project_url || '')}"
            />
            <div class="error-msg" id="demo-url-error"></div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="project-image-url">Image Reference / Thumbnail URL</label>
          <input 
            type="url" 
            id="project-image-url" 
            name="thumbnailUrl" 
            class="form-input" 
            placeholder="https://images.unsplash.com/... or hosted screenshot" 
            value="${this._escapeHtml((data.imageReferences && data.imageReferences[0]) || data.thumbnailUrl || data.thumbnail_url || '')}"
          />
          <div class="error-msg" id="image-url-error"></div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="project-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" id="project-submit-btn">
            ${this.isEditing ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    `;

    this._bindEvents(container);
    return container;
  }

  _bindEvents(container) {
    const titleInput = container.querySelector('#project-title');
    const titleCounter = container.querySelector('#title-counter');
    const descInput = container.querySelector('#project-description');
    const descCounter = container.querySelector('#desc-counter');
    const contribInput = container.querySelector('#project-contribution');
    const contribCounter = container.querySelector('#contrib-counter');
    const startDateInput = container.querySelector('#project-start-date');
    const endDateInput = container.querySelector('#project-end-date');
    const repoInput = container.querySelector('#project-repo-url');
    const demoInput = container.querySelector('#project-demo-url');
    const imageInput = container.querySelector('#project-image-url');
    const cancelBtn = container.querySelector('#project-cancel-btn');
    const form = container.querySelector('#project-form');

    // Counters
    titleCounter.textContent = `${titleInput.value.length}/255`;
    titleInput.addEventListener('input', () => {
      titleCounter.textContent = `${titleInput.value.length}/255`;
    });

    descCounter.textContent = `${descInput.value.length}/5000`;
    descInput.addEventListener('input', () => {
      descCounter.textContent = `${descInput.value.length}/5000`;
    });

    contribCounter.textContent = `${contribInput.value.length}/1000`;
    contribInput.addEventListener('input', () => {
      contribCounter.textContent = `${contribInput.value.length}/1000`;
    });

    // Tech tags list management
    const techInput = container.querySelector('#tech-input');
    const addTechBtn = container.querySelector('#add-tech-btn');
    const tagsContainer = container.querySelector('#tech-tags-list');

    const renderTags = () => {
      tagsContainer.innerHTML = this.technologies.map((t, idx) => `
        <span class="tech-tag" style="display: inline-flex; align-items: center; gap: 0.35rem;">
          ${this._escapeHtml(t)}
          <button type="button" data-idx="${idx}" class="remove-tech-btn" style="background:none;border:none;color:#f87171;cursor:pointer;font-size:0.8rem;">×</button>
        </span>
      `).join('');

      tagsContainer.querySelectorAll('.remove-tech-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.idx, 10);
          this.technologies.splice(idx, 1);
          renderTags();
        });
      });
    };

    const addTech = () => {
      const val = techInput.value.trim();
      if (val && !this.technologies.includes(val)) {
        this.technologies.push(val);
        techInput.value = '';
        renderTags();
      }
    };

    addTechBtn.addEventListener('click', addTech);
    techInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTech();
      }
    });

    renderTags();

    // Cancel
    cancelBtn.addEventListener('click', () => {
      if (this.onCancel) this.onCancel();
    });

    // Submit & Validation
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      let hasError = false;
      const clearErrors = () => {
        container.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
      };
      clearErrors();

      // Title validation
      const title = titleInput.value.trim();
      if (!title || title.length < 2) {
        container.querySelector('#title-error').textContent = 'Title must be at least 2 characters long';
        hasError = true;
      }

      // Description validation
      const desc = descInput.value.trim();
      if (!desc || desc.length < 10) {
        container.querySelector('#desc-error').textContent = 'Description must be at least 10 characters long';
        hasError = true;
      }

      // Date order validation
      if (startDateInput.value && endDateInput.value) {
        if (new Date(endDateInput.value) < new Date(startDateInput.value)) {
          container.querySelector('#date-error').textContent = 'End date cannot be prior to start date';
          hasError = true;
        }
      }

      // URL validations
      const urlRegex = /^https?:\/\/.+/i;
      const repoUrl = repoInput.value.trim();
      if (repoUrl && !urlRegex.test(repoUrl)) {
        container.querySelector('#repo-url-error').textContent = 'Repository URL must start with http:// or https://';
        hasError = true;
      }

      const demoUrl = demoInput.value.trim();
      if (demoUrl && !urlRegex.test(demoUrl)) {
        container.querySelector('#demo-url-error').textContent = 'Demo URL must start with http:// or https://';
        hasError = true;
      }

      const imageUrl = imageInput.value.trim();
      if (imageUrl && !urlRegex.test(imageUrl) && !imageUrl.startsWith('data:image/')) {
        container.querySelector('#image-url-error').textContent = 'Image URL must start with http:// or https://';
        hasError = true;
      }

      if (hasError) return;

      const submitBtn = container.querySelector('#project-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      const formData = {
        title,
        description: desc,
        technologies: this.technologies,
        type: container.querySelector('#project-type').value,
        startDate: startDateInput.value || null,
        endDate: endDateInput.value || null,
        contribution: contribInput.value.trim() || null,
        repositoryUrl: repoUrl || null,
        demoUrl: demoUrl || null,
        imageReferences: imageUrl ? [imageUrl] : [],
        thumbnailUrl: imageUrl || null,
        isFeatured: container.querySelector('#project-featured').checked,
      };

      try {
        await this.onSubmit(formData);
      } catch (err) {
        container.querySelector('#title-error').textContent = err.message || 'Failed to save project';
        submitBtn.disabled = false;
        submitBtn.textContent = this.isEditing ? 'Save Changes' : 'Create Project';
      }
    });
  }

  _escapeHtml(text) {
    if (!text) return '';
    return text.replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    }[m]));
  }
}
export default ProjectForm;
