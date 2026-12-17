/**
 * Reusable Certificate Form Component with File Upload
 */
export class CertificateForm {
  constructor({ onSubmit, onCancel, onUpload, initialData = null }) {
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;
    this.onUpload = onUpload;
    this.initialData = initialData;
    this.isEditing = !!initialData?.id;
    this.uploadedFileRef = initialData?.documentReference || null;
  }

  render() {
    const data = this.initialData || {
      title: '',
      issuer: '',
      issueDate: '',
      expirationDate: '',
      doesNotExpire: false,
      credentialId: '',
      credentialUrl: '',
      isPrivate: true,
    };

    const issueDateStr = data.issueDate ? new Date(data.issueDate).toISOString().split('T')[0] : '';
    const expDateStr = data.expirationDate ? new Date(data.expirationDate).toISOString().split('T')[0] : '';

    const container = document.createElement('div');
    container.className = 'cert-form-container';
    container.innerHTML = `
      <form id="certificate-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="cert-title">Certificate Title *</label>
          <input 
            type="text" 
            id="cert-title" 
            class="form-input" 
            placeholder="e.g. AWS Certified Solutions Architect - Associate" 
            required 
            maxlength="255" 
            value="${this._escapeHtml(data.title || '')}"
          />
          <div class="error-msg" id="cert-title-error"></div>
        </div>

        <div class="form-group">
          <label class="form-label" for="cert-issuer">Issuing Organization *</label>
          <input 
            type="text" 
            id="cert-issuer" 
            class="form-input" 
            placeholder="e.g. Amazon Web Services, Coursera, Stanford Online" 
            required 
            maxlength="255" 
            value="${this._escapeHtml(data.issuer || '')}"
          />
          <div class="error-msg" id="cert-issuer-error"></div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="cert-issue-date">Issue Date *</label>
            <input 
              type="date" 
              id="cert-issue-date" 
              class="form-input" 
              required 
              value="${issueDateStr}"
            />
            <div class="error-msg" id="cert-issue-error"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="cert-exp-date">Expiration Date</label>
            <input 
              type="date" 
              id="cert-exp-date" 
              class="form-input" 
              value="${expDateStr}" 
              ${data.doesNotExpire ? 'disabled' : ''}
            />
            <div style="margin-top: 0.35rem;">
              <label class="checkbox-label" style="font-size: 0.8rem;">
                <input type="checkbox" id="cert-no-expire" ${data.doesNotExpire ? 'checked' : ''} />
                This credential does not expire
              </label>
            </div>
            <div class="error-msg" id="cert-exp-error"></div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="cert-cred-id">Credential ID</label>
            <input 
              type="text" 
              id="cert-cred-id" 
              class="form-input" 
              placeholder="e.g. AWS-PSA-123456" 
              value="${this._escapeHtml(data.credentialId || '')}"
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="cert-cred-url">Verification URL</label>
            <input 
              type="url" 
              id="cert-cred-url" 
              class="form-input" 
              placeholder="https://www.credly.com/badges/..." 
              value="${this._escapeHtml(data.credentialUrl || '')}"
            />
            <div class="error-msg" id="cert-url-error"></div>
          </div>
        </div>

        <!-- Document Upload / Evidence Reference -->
        <div class="form-group">
          <label class="form-label">Certificate Document / Proof (PDF, PNG, JPG, max 5MB)</label>
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <input type="file" id="cert-file-input" class="form-input" accept=".pdf,image/png,image/jpeg,image/webp" />
            <button type="button" class="btn btn-secondary btn-sm" id="cert-upload-btn">Upload</button>
          </div>
          <div id="upload-status" style="font-size: 0.8rem; margin-top: 0.35rem; color: var(--text-muted);">
            ${this.uploadedFileRef ? `Attached: <a href="${this.uploadedFileRef}" target="_blank" style="color:var(--accent-primary);">${this.uploadedFileRef}</a>` : 'No file attached yet (optional).'}
          </div>
        </div>

        <div class="form-group">
          <label class="checkbox-label">
            <input type="checkbox" id="cert-private" ${data.isPrivate !== false ? 'checked' : ''} />
            Keep document private by default (visible only to you and verified reviewers)
          </label>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="cert-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" id="cert-submit-btn">
            ${this.isEditing ? 'Save Changes' : 'Upload Certificate'}
          </button>
        </div>
      </form>
    `;

    this._bindEvents(container);
    return container;
  }

  _bindEvents(container) {
    const noExpireCheck = container.querySelector('#cert-no-expire');
    const expDateInput = container.querySelector('#cert-exp-date');
    const fileInput = container.querySelector('#cert-file-input');
    const uploadBtn = container.querySelector('#cert-upload-btn');
    const uploadStatus = container.querySelector('#upload-status');
    const cancelBtn = container.querySelector('#cert-cancel-btn');
    const form = container.querySelector('#certificate-form');

    noExpireCheck.addEventListener('change', () => {
      expDateInput.disabled = noExpireCheck.checked;
      if (noExpireCheck.checked) expDateInput.value = '';
    });

    uploadBtn.addEventListener('click', async () => {
      const file = fileInput.files?.[0];
      if (!file) {
        uploadStatus.textContent = 'Please choose a file to upload';
        uploadStatus.style.color = 'var(--danger)';
        return;
      }

      uploadStatus.textContent = 'Uploading file safely...';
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

      const title = container.querySelector('#cert-title').value.trim();
      const issuer = container.querySelector('#cert-issuer').value.trim();
      const issueDate = container.querySelector('#cert-issue-date').value;
      const expDate = container.querySelector('#cert-exp-date').value;
      const noExpire = noExpireCheck.checked;
      const credUrl = container.querySelector('#cert-cred-url').value.trim();

      let hasError = false;
      if (!title || title.length < 2) {
        container.querySelector('#cert-title-error').textContent = 'Title must be at least 2 characters';
        hasError = true;
      }
      if (!issuer || issuer.length < 2) {
        container.querySelector('#cert-issuer-error').textContent = 'Issuer must be at least 2 characters';
        hasError = true;
      }
      if (!issueDate) {
        container.querySelector('#cert-issue-error').textContent = 'Issue date is required';
        hasError = true;
      }
      if (expDate && !noExpire && new Date(expDate) < new Date(issueDate)) {
        container.querySelector('#cert-exp-error').textContent = 'Expiration date cannot be prior to issue date';
        hasError = true;
      }
      if (credUrl && !/^https?:\/\/.+/i.test(credUrl)) {
        container.querySelector('#cert-url-error').textContent = 'URL must start with http:// or https://';
        hasError = true;
      }

      if (hasError) return;

      const submitBtn = container.querySelector('#cert-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      const payload = {
        title,
        issuer,
        issueDate,
        expirationDate: noExpire ? null : (expDate || null),
        doesNotExpire: noExpire,
        credentialId: container.querySelector('#cert-cred-id').value.trim() || null,
        credentialUrl: credUrl || null,
        documentReference: this.uploadedFileRef,
        isPrivate: container.querySelector('#cert-private').checked,
      };

      try {
        await this.onSubmit(payload);
      } catch (err) {
        container.querySelector('#cert-title-error').textContent = err.message;
        submitBtn.disabled = false;
        submitBtn.textContent = this.isEditing ? 'Save Changes' : 'Upload Certificate';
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
export default CertificateForm;
