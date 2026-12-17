/**
 * Reusable Project Card Component
 */
export class ProjectCard {
  /**
   * @param {object} options
   * @param {object} options.project - Project record
   * @param {function} options.onEdit - Callback when edit is clicked (project) => void
   * @param {function} options.onDelete - Callback when delete is clicked (project) => void
   */
  constructor({ project, onEdit, onDelete }) {
    this.project = project;
    this.onEdit = onEdit;
    this.onDelete = onDelete;
  }

  render() {
    const p = this.project;
    const isFeatured = !!(p.isFeatured || p.is_featured);
    const techList = p.technologies || [];
    const images = p.imageReferences || p.image_urls || (p.thumbnailUrl || p.thumbnail_url ? [p.thumbnailUrl || p.thumbnail_url] : []);
    const thumbnail = images[0] || null;

    const startDate = p.startDate || p.start_date;
    const endDate = p.endDate || p.end_date;
    let dateStr = '';
    if (startDate) {
      const s = new Date(startDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
      const e = endDate ? new Date(endDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : 'Present';
      dateStr = `${s} - ${e}`;
    }

    const card = document.createElement('div');
    card.className = 'project-card';
    card.dataset.projectId = p.id;

    card.innerHTML = `
      ${isFeatured ? `
        <div class="project-featured-badge">
          ★ Featured
        </div>
      ` : ''}

      <div class="project-thumbnail">
        ${thumbnail ? `
          <img src="${this._escapeHtml(thumbnail)}" alt="${this._escapeHtml(p.title)}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'project-thumbnail-placeholder\\'>💻</div>'" />
        ` : `
          <div class="project-thumbnail-placeholder">💻</div>
        `}
      </div>

      <div class="project-body">
        <div class="project-meta-row">
          <span class="project-type-chip">${this._escapeHtml(p.type || 'Personal')}</span>
          ${dateStr ? `<span>${dateStr}</span>` : ''}
        </div>

        <h3 class="project-title">${this._escapeHtml(p.title)}</h3>
        <p class="project-description">${this._escapeHtml(p.description)}</p>

        ${p.contribution || p.role ? `
          <div class="project-contribution">
            <strong>Contribution:</strong> ${this._escapeHtml(p.contribution || p.role)}
          </div>
        ` : ''}

        ${techList.length > 0 ? `
          <div class="project-tech-tags">
            ${techList.map(t => `<span class="tech-tag">${this._escapeHtml(t)}</span>`).join('')}
          </div>
        ` : ''}
      </div>

      <div class="project-footer">
        <div class="project-links">
          ${p.demoUrl || p.demo_url || p.project_url ? `
            <a href="${this._escapeHtml(p.demoUrl || p.demo_url || p.project_url)}" target="_blank" rel="noopener noreferrer" class="project-link">
              🚀 Live Demo
            </a>
          ` : ''}
          ${p.repositoryUrl || p.repository_url ? `
            <a href="${this._escapeHtml(p.repositoryUrl || p.repository_url)}" target="_blank" rel="noopener noreferrer" class="project-link">
              📦 Source
            </a>
          ` : ''}
        </div>

        <div class="card-actions" style="padding-top: 0; border-top: none;">
          <button type="button" class="action-btn edit-project-btn" data-id="${p.id}">
            ✏️ Edit
          </button>
          <button type="button" class="action-btn delete-btn delete-project-btn" data-id="${p.id}">
            🗑️ Delete
          </button>
        </div>
      </div>
    `;

    this._bindEvents(card);
    return card;
  }

  _bindEvents(card) {
    const editBtn = card.querySelector('.edit-project-btn');
    const deleteBtn = card.querySelector('.delete-project-btn');

    if (editBtn) {
      editBtn.addEventListener('click', () => {
        if (this.onEdit) this.onEdit(this.project);
      });
    }

    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (this.onDelete) this.onDelete(this.project);
      });
    }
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
export default ProjectCard;
