/**
 * Reusable Skill List Component
 */
export class SkillList {
  /**
   * @param {object} options
   * @param {Array} options.skills - Array of skills
   * @param {function} options.onEdit - Callback when edit is clicked (skill) => void
   * @param {function} options.onDelete - Callback when delete is clicked (skill) => void
   * @param {function} [options.onAdd] - Callback to open add form
   */
  constructor({ skills = [], onEdit, onDelete, onAdd }) {
    this.skills = skills;
    this.onEdit = onEdit;
    this.onDelete = onDelete;
    this.onAdd = onAdd;
    this.activeFilter = 'all';
  }

  setSkills(newSkills) {
    this.skills = newSkills;
    this.update();
  }

  render() {
    const wrapper = document.createElement('div');
    wrapper.className = 'skills-section-wrapper';
    this.container = wrapper;
    this.update();
    return wrapper;
  }

  update() {
    if (!this.container) return;

    const categories = ['all', 'programming', 'frontend', 'backend', 'database', 'tools', 'soft skills'];
    const filtered = this.activeFilter === 'all'
      ? this.skills
      : this.skills.filter(s => (s.category || '').toLowerCase() === this.activeFilter);

    this.container.innerHTML = `
      <div class="filters-bar" id="skill-filters">
        ${categories.map(cat => `
          <button 
            type="button" 
            class="filter-pill ${this.activeFilter === cat ? 'active' : ''}" 
            data-category="${cat}"
          >
            ${cat === 'all' ? `All Skills (${this.skills.length})` : cat}
          </button>
        `).join('')}
      </div>

      ${filtered.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">⚡</div>
          <h3 class="empty-title">No skills found</h3>
          <p class="empty-desc">
            ${this.activeFilter === 'all' 
              ? 'Showcase your technical competencies by adding your first skill.' 
              : `No skills under "${this.activeFilter}".`}
          </p>
          ${this.onAdd ? `
            <button type="button" class="btn btn-primary" id="empty-add-skill-btn">
              + Add First Skill
            </button>
          ` : ''}
        </div>
      ` : `
        <div class="skills-grid">
          ${filtered.map(skill => this._renderSkillCard(skill)).join('')}
        </div>
      `}
    `;

    this._bindEvents();
  }

  _renderSkillCard(skill) {
    const proficiency = (skill.proficiency_level || skill.proficiencyLevel || 'intermediate').toLowerCase();
    const categoryClass = (skill.category || 'programming').toLowerCase().replace(/\s+/g, '-');
    const years = skill.years_of_experience !== null && skill.years_of_experience !== undefined
      ? skill.years_of_experience
      : (skill.yearsOfExperience !== null && skill.yearsOfExperience !== undefined ? skill.yearsOfExperience : null);

    return `
      <div class="skill-card" data-skill-id="${skill.id}">
        <div>
          <div class="skill-header">
            <span class="skill-name">${this._escapeHtml(skill.name)}</span>
            <span class="category-tag ${categoryClass}">${skill.category}</span>
          </div>

          <div class="proficiency-bar">
            <div class="proficiency-meta">
              <span>${proficiency}</span>
              ${years !== null ? `<span>${years} yr${years !== 1 ? 's' : ''}</span>` : ''}
            </div>
            <div class="progress-track">
              <div class="progress-fill ${proficiency}"></div>
            </div>
          </div>
        </div>

        <div class="card-actions">
          <button type="button" class="action-btn edit-skill-btn" data-id="${skill.id}">
            ✏️ Edit
          </button>
          <button type="button" class="action-btn delete-btn delete-skill-btn" data-id="${skill.id}">
            🗑️ Delete
          </button>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    // Category filters
    this.container.querySelectorAll('.filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeFilter = btn.dataset.category;
        this.update();
      });
    });

    // Add button in empty state
    const emptyAddBtn = this.container.querySelector('#empty-add-skill-btn');
    if (emptyAddBtn && this.onAdd) {
      emptyAddBtn.addEventListener('click', this.onAdd);
    }

    // Edit actions
    this.container.querySelectorAll('.edit-skill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const skill = this.skills.find(s => s.id === id);
        if (skill && this.onEdit) this.onEdit(skill);
      });
    });

    // Delete actions
    this.container.querySelectorAll('.delete-skill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const skill = this.skills.find(s => s.id === id);
        if (skill && this.onDelete) this.onDelete(skill);
      });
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
export default SkillList;
