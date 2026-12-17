/**
 * Reusable Confirmation Dialog Component
 */
export class ConfirmDialog {
  /**
   * @param {object} options
   * @param {string} options.title - Dialog title
   * @param {string} options.message - Confirmation prompt message
   * @param {string} [options.confirmText='Delete'] - Text for destructive button
   * @param {string} [options.cancelText='Cancel'] - Text for cancel button
   * @param {string} [options.type='danger'] - Dialog type: 'danger' | 'warning' | 'info'
   * @param {function} options.onConfirm - Callback when user confirms () => Promise<void>
   * @param {function} [options.onCancel] - Callback when user cancels
   */
  constructor({
    title = 'Confirm Deletion',
    message = 'Are you sure you want to permanently delete this item? This action cannot be undone.',
    confirmText = 'Delete Permanently',
    cancelText = 'Cancel',
    type = 'danger',
    onConfirm,
    onCancel,
  }) {
    this.title = title;
    this.message = message;
    this.confirmText = confirmText;
    this.cancelText = cancelText;
    this.type = type;
    this.onConfirm = onConfirm;
    this.onCancel = onCancel;
  }

  show() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'modal-overlay';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    this.overlay.innerHTML = `
      <div class="modal-content confirm-dialog-content">
        <div class="confirm-icon-wrapper">
          ${this.type === 'danger' ? '⚠️' : 'ℹ️'}
        </div>
        <h3 class="confirm-title">${this._escapeHtml(this.title)}</h3>
        <p class="confirm-desc">${this._escapeHtml(this.message)}</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-secondary" id="confirm-cancel-btn">${this._escapeHtml(this.cancelText)}</button>
          <button type="button" class="btn btn-danger" id="confirm-action-btn">${this._escapeHtml(this.confirmText)}</button>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    // Trigger transition
    requestAnimationFrame(() => {
      this.overlay.classList.add('active');
    });

    this._bindEvents();
  }

  close() {
    if (!this.overlay) return;
    this.overlay.classList.remove('active');
    setTimeout(() => {
      if (this.overlay && this.overlay.parentNode) {
        this.overlay.parentNode.removeChild(this.overlay);
      }
      this.overlay = null;
    }, 300);
  }

  _bindEvents() {
    const cancelBtn = this.overlay.querySelector('#confirm-cancel-btn');
    const confirmBtn = this.overlay.querySelector('#confirm-action-btn');

    cancelBtn.focus();

    cancelBtn.addEventListener('click', () => {
      if (this.onCancel) this.onCancel();
      this.close();
    });

    confirmBtn.addEventListener('click', async () => {
      confirmBtn.disabled = true;
      confirmBtn.textContent = 'Processing...';
      try {
        if (this.onConfirm) {
          await this.onConfirm();
        }
        this.close();
      } catch (err) {
        confirmBtn.disabled = false;
        confirmBtn.textContent = this.confirmText;
        alert(err.message || 'Operation failed');
      }
    });

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) {
        if (this.onCancel) this.onCancel();
        this.close();
      }
    });

    this._keyHandler = (e) => {
      if (e.key === 'Escape') {
        if (this.onCancel) this.onCancel();
        this.close();
      }
    };
    document.addEventListener('keydown', this._keyHandler, { once: true });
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
export default ConfirmDialog;
