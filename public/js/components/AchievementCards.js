/**
 * Reusable Cards and List Views for Phase 5 Achievements & Credentials
 */

export function renderVerificationBadge(status) {
  const s = (status || 'pending').toLowerCase();
  if (s === 'verified') {
    return `<span class="badge badge-verified" title="Officially verified by institutional administrators">✓ Verified Authentic</span>`;
  }
  if (s === 'rejected') {
    return `<span class="badge badge-rejected" title="Verification was declined by reviewer">✕ Verification Rejected</span>`;
  }
  return `<span class="badge badge-pending" title="Pending official institutional verification. Authenticity not yet confirmed.">⏳ Pending Verification</span>`;
}

export function renderPrivacyBadge(isPrivate) {
  if (isPrivate !== false) {
    return `<span class="badge badge-private" title="Private: Visible only to you and authorized reviewers">🔒 Private</span>`;
  }
  return `<span class="badge badge-public" title="Public: Visible on your portfolio">🌐 Public</span>`;
}

export class AchievementCards {
  /**
   * Render Certificate Card
   */
  static renderCertificate(cert, { onEdit, onDelete, onVerify, onView, isAdmin }) {
    const card = document.createElement('div');
    card.className = 'glass-panel achievement-card';
    card.innerHTML = `
      <div class="achievement-header">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${renderVerificationBadge(cert.verificationStatus)}
          ${renderPrivacyBadge(cert.isPrivate)}
        </div>
        <span class="achievement-date">Issued: ${new Date(cert.issueDate).toLocaleDateString()}</span>
      </div>

      <h3 class="achievement-title">${this._escapeHtml(cert.title)}</h3>
      <p class="achievement-org">🏛️ ${this._escapeHtml(cert.issuer || cert.issuingOrganization)}</p>

      ${cert.credentialId ? `<div class="achievement-meta">Credential ID: <code>${this._escapeHtml(cert.credentialId)}</code></div>` : ''}

      <div class="achievement-links">
        ${cert.credentialUrl ? `<a href="${cert.credentialUrl}" target="_blank" class="project-link">🔗 Verify URL</a>` : ''}
        ${cert.documentReference ? `<a href="${cert.documentReference}" target="_blank" class="project-link">📄 Attached Document</a>` : ''}
      </div>

      <div class="card-actions" style="margin-top:auto;">
        <button type="button" class="action-btn view-detail-btn">👁️ Details</button>
        <button type="button" class="action-btn edit-item-btn">✏️ Edit</button>
        <button type="button" class="action-btn delete-btn delete-item-btn">🗑️ Delete</button>
        ${isAdmin ? `
          <button type="button" class="action-btn verify-item-btn" style="color:var(--success);">✓ Verify</button>
        ` : ''}
      </div>
    `;

    card.querySelector('.view-detail-btn')?.addEventListener('click', () => onView && onView(cert, 'Certificate'));
    card.querySelector('.edit-item-btn')?.addEventListener('click', () => onEdit && onEdit(cert));
    card.querySelector('.delete-item-btn')?.addEventListener('click', () => onDelete && onDelete(cert));
    if (isAdmin) {
      card.querySelector('.verify-item-btn')?.addEventListener('click', () => onVerify && onVerify(cert, 'certificates'));
    }
    return card;
  }

  /**
   * Render Internship Card
   */
  static renderInternship(item, { onEdit, onDelete, onVerify, onView, isAdmin }) {
    const card = document.createElement('div');
    card.className = 'glass-panel achievement-card';
    const start = new Date(item.startDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
    const end = item.isCurrent ? 'Present' : (item.endDate ? new Date(item.endDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : 'Completed');

    card.innerHTML = `
      <div class="achievement-header">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${renderVerificationBadge(item.verificationStatus)}
          ${renderPrivacyBadge(item.isPrivate)}
        </div>
        <span class="achievement-date">${start} - ${end}</span>
      </div>

      <h3 class="achievement-title">${this._escapeHtml(item.role || item.roleTitle)}</h3>
      <p class="achievement-org">🏢 ${this._escapeHtml(item.company || item.companyName)} ${item.location ? `• ${this._escapeHtml(item.location)}` : ''}</p>
      <p class="achievement-desc">${this._escapeHtml(item.description)}</p>

      ${(item.skillsGained && item.skillsGained.length > 0) ? `
        <div class="project-tech-tags" style="margin: 0.5rem 0;">
          ${item.skillsGained.map(s => `<span class="tech-tag">${this._escapeHtml(s)}</span>`).join('')}
        </div>
      ` : ''}

      <div class="card-actions" style="margin-top:auto;">
        <button type="button" class="action-btn view-detail-btn">👁️ Details</button>
        <button type="button" class="action-btn edit-item-btn">✏️ Edit</button>
        <button type="button" class="action-btn delete-btn delete-item-btn">🗑️ Delete</button>
        ${isAdmin ? `<button type="button" class="action-btn verify-item-btn" style="color:var(--success);">✓ Verify</button>` : ''}
      </div>
    `;

    card.querySelector('.view-detail-btn')?.addEventListener('click', () => onView && onView(item, 'Internship'));
    card.querySelector('.edit-item-btn')?.addEventListener('click', () => onEdit && onEdit(item));
    card.querySelector('.delete-item-btn')?.addEventListener('click', () => onDelete && onDelete(item));
    if (isAdmin) {
      card.querySelector('.verify-item-btn')?.addEventListener('click', () => onVerify && onVerify(item, 'internships'));
    }
    return card;
  }

  /**
   * Render Achievement Card
   */
  static renderAchievement(item, { onEdit, onDelete, onVerify, onView, isAdmin }) {
    const card = document.createElement('div');
    card.className = 'glass-panel achievement-card';
    card.innerHTML = `
      <div class="achievement-header">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${renderVerificationBadge(item.verificationStatus)}
          ${renderPrivacyBadge(item.isPrivate)}
        </div>
        <span class="achievement-date">${new Date(item.date).toLocaleDateString()}</span>
      </div>

      <h3 class="achievement-title">${this._escapeHtml(item.title)}</h3>
      <p class="achievement-org">🏆 ${this._escapeHtml(item.organization || item.issuer)}</p>
      <p class="achievement-desc">${this._escapeHtml(item.description)}</p>

      ${item.evidenceReference ? `
        <div class="achievement-links">
          <a href="${item.evidenceReference}" target="_blank" class="project-link">📜 Evidence Proof</a>
        </div>
      ` : ''}

      <div class="card-actions" style="margin-top:auto;">
        <button type="button" class="action-btn view-detail-btn">👁️ Details</button>
        <button type="button" class="action-btn edit-item-btn">✏️ Edit</button>
        <button type="button" class="action-btn delete-btn delete-item-btn">🗑️ Delete</button>
        ${isAdmin ? `<button type="button" class="action-btn verify-item-btn" style="color:var(--success);">✓ Verify</button>` : ''}
      </div>
    `;

    card.querySelector('.view-detail-btn')?.addEventListener('click', () => onView && onView(item, 'Achievement'));
    card.querySelector('.edit-item-btn')?.addEventListener('click', () => onEdit && onEdit(item));
    card.querySelector('.delete-item-btn')?.addEventListener('click', () => onDelete && onDelete(item));
    if (isAdmin) {
      card.querySelector('.verify-item-btn')?.addEventListener('click', () => onVerify && onVerify(item, 'achievements'));
    }
    return card;
  }

  /**
   * Render Publication Card
   */
  static renderPublication(item, { onEdit, onDelete, onVerify, onView, isAdmin }) {
    const card = document.createElement('div');
    card.className = 'glass-panel achievement-card';
    const authors = Array.isArray(item.authors) ? item.authors.join(', ') : item.authors;

    card.innerHTML = `
      <div class="achievement-header">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${renderVerificationBadge(item.verificationStatus)}
          ${renderPrivacyBadge(item.isPrivate)}
        </div>
        <span class="achievement-date">${new Date(item.date).toLocaleDateString()}</span>
      </div>

      <h3 class="achievement-title">${this._escapeHtml(item.title)}</h3>
      <p class="achievement-org">📖 ${this._escapeHtml(item.venue || item.publisher)}</p>
      <div class="achievement-meta">Authors: <em>${this._escapeHtml(authors)}</em></div>
      ${item.abstract ? `<p class="achievement-desc">${this._escapeHtml(item.abstract)}</p>` : ''}

      ${item.doiUrl ? `
        <div class="achievement-links">
          <a href="${item.doiUrl}" target="_blank" class="project-link">📑 DOI / Source</a>
        </div>
      ` : ''}

      <div class="card-actions" style="margin-top:auto;">
        <button type="button" class="action-btn view-detail-btn">👁️ Details</button>
        <button type="button" class="action-btn edit-item-btn">✏️ Edit</button>
        <button type="button" class="action-btn delete-btn delete-item-btn">🗑️ Delete</button>
        ${isAdmin ? `<button type="button" class="action-btn verify-item-btn" style="color:var(--success);">✓ Verify</button>` : ''}
      </div>
    `;

    card.querySelector('.view-detail-btn')?.addEventListener('click', () => onView && onView(item, 'Publication'));
    card.querySelector('.edit-item-btn')?.addEventListener('click', () => onEdit && onEdit(item));
    card.querySelector('.delete-item-btn')?.addEventListener('click', () => onDelete && onDelete(item));
    if (isAdmin) {
      card.querySelector('.verify-item-btn')?.addEventListener('click', () => onVerify && onVerify(item, 'publications'));
    }
    return card;
  }

  /**
   * Render Patent Card
   */
  static renderPatent(item, { onEdit, onDelete, onVerify, onView, isAdmin }) {
    const card = document.createElement('div');
    card.className = 'glass-panel achievement-card';
    const inventors = Array.isArray(item.inventors) ? item.inventors.join(', ') : item.inventors;

    card.innerHTML = `
      <div class="achievement-header">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${renderVerificationBadge(item.verificationStatus)}
          <span class="badge badge-status-${item.status}">${item.status.toUpperCase()}</span>
          ${renderPrivacyBadge(item.isPrivate)}
        </div>
        <span class="achievement-date">Filed: ${new Date(item.filingDate).toLocaleDateString()}</span>
      </div>

      <h3 class="achievement-title">${this._escapeHtml(item.title)}</h3>
      <p class="achievement-org">💡 Patent / Application: <code>${this._escapeHtml(item.patentNumber)}</code></p>
      <div class="achievement-meta">Inventors: <em>${this._escapeHtml(inventors)}</em></div>
      ${item.description ? `<p class="achievement-desc">${this._escapeHtml(item.description)}</p>` : ''}

      ${item.officialReference ? `
        <div class="achievement-links">
          <a href="${item.officialReference}" target="_blank" class="project-link">🏛️ Official Reference</a>
        </div>
      ` : ''}

      <div class="card-actions" style="margin-top:auto;">
        <button type="button" class="action-btn view-detail-btn">👁️ Details</button>
        <button type="button" class="action-btn edit-item-btn">✏️ Edit</button>
        <button type="button" class="action-btn delete-btn delete-item-btn">🗑️ Delete</button>
        ${isAdmin ? `<button type="button" class="action-btn verify-item-btn" style="color:var(--success);">✓ Verify</button>` : ''}
      </div>
    `;

    card.querySelector('.view-detail-btn')?.addEventListener('click', () => onView && onView(item, 'Patent'));
    card.querySelector('.edit-item-btn')?.addEventListener('click', () => onEdit && onEdit(item));
    card.querySelector('.delete-item-btn')?.addEventListener('click', () => onDelete && onDelete(item));
    if (isAdmin) {
      card.querySelector('.verify-item-btn')?.addEventListener('click', () => onVerify && onVerify(item, 'patents'));
    }
    return card;
  }

  static _escapeHtml(text) {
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
export default AchievementCards;
