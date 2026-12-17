/**
 * Reusable Skill Form Component
 */
export class SkillForm {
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
  }

  render() {
    const data = this.initialData || {
      name: '',
      category: 'programming',
      proficiencyLevel: 'intermediate',
      yearsOfExperience: 1,
    };

    const container = document.createElement('div');
    container.className = 'skill-form-container';
    container.innerHTML = `
      <form id="skill-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="skill-name">
            Skill Name *
            <span class="form-hint" id="skill-name-count">0/100</span>
          </label>
          <input 
            type="text" 
            id="skill-name" 
            name="name" 
            class="form-input" 
            placeholder="e.g. React, Python, PostgreSQL, Leadership" 
            required 
            maxlength="100" 
            value="${this._escapeHtml(data.name || '')}"
          />
          <div class="error-msg" id="skill-name-error"></div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="skill-category">Category *</label>
            <select id="skill-category" name="category" class="form-select" required>
              <option value="programming" ${data.category === 'programming' ? 'selected' : ''}>Programming</option>
              <option value="frontend" ${data.category === 'frontend' ? 'selected' : ''}>Frontend</option>
              <option value="backend" ${data.category === 'backend' ? 'selected' : ''}>Backend</option>
              <option value="database" ${data.category === 'database' ? 'selected' : ''}>Database</option>
              <option value="tools" ${data.category === 'tools' ? 'selected' : ''}>Tools & DevOps</option>
              <option value="soft skills" ${data.category === 'soft skills' ? 'selected' : ''}>Soft Skills</option>
            </select>
            <div class="error-msg" id="skill-category-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="skill-proficiency">Proficiency Level</label>
            <select id="skill-proficiency" name="proficiencyLevel" class="form-select">
              <option value="beginner" ${(data.proficiencyLevel || data.proficiency_level) === 'beginner' ? 'selected' : ''}>Beginner (Learning)</option>
              <option value="intermediate" ${(data.proficiencyLevel || data.proficiency_level) === 'intermediate' ? 'selected' : ''}>Intermediate (Competent)</option>
              <option value="advanced" ${(data.proficiencyLevel || data.proficiency_level) === 'advanced' ? 'selected' : ''}>Advanced (Proficient)</option>
              <option value="expert" ${(data.proficiencyLevel || data.proficiency_level) === 'expert' ? 'selected' : ''}>Expert (Mastery)</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="skill-years">
            Years of Experience
            <span class="form-hint" id="years-display">${data.yearsOfExperience !== null && data.yearsOfExperience !== undefined ? data.yearsOfExperience : (data.years_of_experience || 0)} yrs</span>
          </label>
          <input 
            type="number" 
            id="skill-years" 
            name="yearsOfExperience" 
            class="form-input" 
            min="0" 
            max="50" 
            step="0.5" 
            value="${data.yearsOfExperience !== null && data.yearsOfExperience !== undefined ? data.yearsOfExperience : (data.years_of_experience || '')}" 
            placeholder="e.g. 2"
          />
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="skill-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" id="skill-submit-btn">
            ${this.isEditing ? 'Save Changes' : 'Add Skill'}
          </button>
        </div>
      </form>
    `;

    this._bindEvents(container);
    return container;
  }

  _bindEvents(container) {
    const form = container.querySelector('#skill-form');
    const nameInput = container.querySelector('#skill-name');
    const nameCount = container.querySelector('#skill-name-count');
    const yearsInput = container.querySelector('#skill-years');
    const yearsDisplay = container.querySelector('#years-display');
    const cancelBtn = container.querySelector('#skill-cancel-btn');

    nameCount.textContent = `${nameInput.value.length}/100`;
    nameInput.addEventListener('input', () => {
      nameCount.textContent = `${nameInput.value.length}/100`;
    });

    if (yearsInput) {
      yearsInput.addEventListener('input', () => {
        yearsDisplay.textContent = `${yearsInput.value || 0} yrs`;
      });
    }

    cancelBtn.addEventListener('click', () => {
      if (this.onCancel) this.onCancel();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      container.querySelector('#skill-name-error').textContent = '';

      const nameVal = nameInput.value.trim();
      if (!nameVal) {
        container.querySelector('#skill-name-error').textContent = 'Skill name is required';
        nameInput.focus();
        return;
      }

      const submitBtn = container.querySelector('#skill-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      const formData = {
        name: nameVal,
        category: container.querySelector('#skill-category').value,
        proficiencyLevel: container.querySelector('#skill-proficiency').value,
        yearsOfExperience: yearsInput.value ? parseFloat(yearsInput.value) : null,
      };

      try {
        await this.onSubmit(formData);
      } catch (err) {
        container.querySelector('#skill-name-error').textContent = err.message || 'Failed to save skill';
        submitBtn.disabled = false;
        submitBtn.textContent = this.isEditing ? 'Save Changes' : 'Add Skill';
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
export default SkillForm;
