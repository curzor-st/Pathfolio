/**
 * HTML Resume Generator Engine
 * Digital Student Portfolio Platform - Phase 7
 *
 * Produces responsive, print-friendly HTML preview and browser print-to-PDF layout.
 * Strictly sanitizes user-controlled text to prevent XSS.
 */

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class HtmlResumeGenerator {
  /**
   * Generates a complete, standalone, print-friendly HTML document from structured resume data.
   *
   * @param {object} resumeData - Output from ResumeDataService.getResumeData()
   * @param {object} [options={}] - Custom rendering options
   * @returns {string} Clean HTML string
   */
  static render(resumeData, options = {}) {
    const { template = 'modern', accentColor = '#1e3a8a', personalInfo, sections, data } = resumeData;

    const escapedName = escapeHtml(personalInfo.fullName);
    const escapedHeadline = escapeHtml(personalInfo.headline);
    const escapedSummary = escapeHtml(personalInfo.summary);
    const escapedLocation = escapeHtml(personalInfo.location);
    const escapedEmail = escapeHtml(personalInfo.email);
    const escapedPhone = escapeHtml(personalInfo.phone);

    // Contact items array
    const contactParts = [];
    if (escapedEmail) {
      contactParts.push(`<a href="mailto:${escapedEmail}">${escapedEmail}</a>`);
    }
    if (escapedPhone) {
      contactParts.push(`<span>${escapedPhone}</span>`);
    }
    if (escapedLocation) {
      contactParts.push(`<span>${escapedLocation}</span>`);
    }
    (personalInfo.links || []).forEach(link => {
      if (link.url) {
        contactParts.push(
          `<a href="${escapeHtml(link.url)}" target="_blank" rel="noopener">${escapeHtml(link.label || link.url)}</a>`
        );
      }
    });

    const contactLineHtml = contactParts.join(' • ');

    // Styles according to template
    const css = this._getTemplateStyles(template, accentColor);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapedName} - Resume</title>
  <style>
${css}
  </style>
</head>
<body class="template-${escapeHtml(template)}">
  <!-- Interactive Action Bar (Hidden in Print) -->
  <header class="no-print resume-toolbar">
    <div class="toolbar-title">
      <strong>Resume Preview</strong> &bull; Template: <em>${escapeHtml(template.toUpperCase())}</em>
    </div>
    <div class="toolbar-actions">
      <button class="btn btn-primary" onclick="window.print()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6 9 6 2 18 2 18 9"></polyline>
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
          <rect x="6" y="14" width="12" height="8"></rect>
        </svg>
        Print / Save to PDF
      </button>
      <a class="btn btn-secondary" href="?format=pdf" download="${escapedName}_Resume.pdf">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
        Download Vector PDF
      </a>
    </div>
  </header>

  <!-- Printable Resume Sheet -->
  <main class="resume-sheet">
    <!-- Header -->
    <header class="resume-header">
      <h1 class="student-name">${escapedName}</h1>
      ${escapedHeadline ? `<div class="student-headline">${escapedHeadline}</div>` : ''}
      ${contactLineHtml ? `<div class="student-contact">${contactLineHtml}</div>` : ''}
    </header>

    <!-- Professional Summary -->
    ${
      sections.summary && escapedSummary
        ? `<section class="resume-section section-summary">
            <h2 class="section-title">Professional Summary</h2>
            <p class="summary-text">${escapedSummary}</p>
          </section>`
        : ''
    }

    <!-- Education -->
    ${
      sections.education && data.education && data.education.length > 0
        ? `<section class="resume-section section-education">
            <h2 class="section-title">Education</h2>
            <div class="section-content">
              ${data.education
                .map(
                  edu => `
                <article class="resume-item">
                  <div class="item-header">
                    <div>
                      <h3 class="item-title">${escapeHtml(edu.institution)}</h3>
                      <div class="item-subtitle">${escapeHtml(edu.degree)}${edu.fieldOfStudy ? ` in ${escapeHtml(edu.fieldOfStudy)}` : ''}</div>
                    </div>
                    <div class="item-meta">
                      <span class="item-date">${escapeHtml(edu.dateRange)}</span>
                      ${edu.gpa ? `<span class="item-gpa">GPA: ${escapeHtml(edu.gpa)}</span>` : ''}
                    </div>
                  </div>
                  ${edu.activities ? `<p class="item-desc"><strong>Activities:</strong> ${escapeHtml(edu.activities)}</p>` : ''}
                  ${edu.description ? `<p class="item-desc">${escapeHtml(edu.description)}</p>` : ''}
                </article>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <!-- Experience / Internships -->
    ${
      sections.internships && data.internships && data.internships.length > 0
        ? `<section class="resume-section section-experience">
            <h2 class="section-title">Experience & Internships</h2>
            <div class="section-content">
              ${data.internships
                .map(
                  intern => `
                <article class="resume-item">
                  <div class="item-header">
                    <div>
                      <h3 class="item-title">${escapeHtml(intern.role)}</h3>
                      <div class="item-subtitle">${escapeHtml(intern.company)}</div>
                    </div>
                    <div class="item-meta">
                      <span class="item-date">${escapeHtml(intern.dateRange)}</span>
                      ${intern.location ? `<span class="item-location">${escapeHtml(intern.location)}</span>` : ''}
                    </div>
                  </div>
                  ${intern.description ? `<p class="item-desc">${escapeHtml(intern.description)}</p>` : ''}
                  ${
                    intern.skillsGained && intern.skillsGained.length > 0
                      ? `<div class="skill-pills">
                          ${intern.skillsGained.map(sk => `<span class="pill">${escapeHtml(sk)}</span>`).join('')}
                        </div>`
                      : ''
                  }
                </article>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <!-- Projects -->
    ${
      sections.projects && data.projects && data.projects.length > 0
        ? `<section class="resume-section section-projects">
            <h2 class="section-title">Projects</h2>
            <div class="section-content">
              ${data.projects
                .map(
                  proj => `
                <article class="resume-item">
                  <div class="item-header">
                    <div>
                      <h3 class="item-title">
                        ${escapeHtml(proj.title)}
                        ${proj.role ? `<span class="title-role">(${escapeHtml(proj.role)})</span>` : ''}
                      </h3>
                      ${proj.tagline ? `<div class="item-subtitle">${escapeHtml(proj.tagline)}</div>` : ''}
                    </div>
                    <div class="item-meta">
                      ${proj.dateRange ? `<span class="item-date">${escapeHtml(proj.dateRange)}</span>` : ''}
                      <div class="item-links">
                        ${proj.repositoryUrl ? `<a href="${escapeHtml(proj.repositoryUrl)}" target="_blank" rel="noopener">Code</a>` : ''}
                        ${proj.projectUrl ? `<a href="${escapeHtml(proj.projectUrl)}" target="_blank" rel="noopener">Demo</a>` : ''}
                      </div>
                    </div>
                  </div>
                  ${proj.description ? `<p class="item-desc">${escapeHtml(proj.description)}</p>` : ''}
                  ${
                    proj.technologies && proj.technologies.length > 0
                      ? `<div class="skill-pills">
                          ${proj.technologies.map(t => `<span class="pill">${escapeHtml(t)}</span>`).join('')}
                        </div>`
                      : ''
                  }
                </article>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <!-- Technical & Domain Skills -->
    ${
      sections.skills && data.skillsByCategory && Object.keys(data.skillsByCategory).length > 0
        ? `<section class="resume-section section-skills">
            <h2 class="section-title">Skills & Competencies</h2>
            <div class="skills-grid">
              ${Object.entries(data.skillsByCategory)
                .map(
                  ([category, skillArr]) => `
                <div class="skill-group">
                  <span class="skill-category">${escapeHtml(category)}:</span>
                  <span class="skill-list">${skillArr.map(s => escapeHtml(s.name)).join(', ')}</span>
                </div>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <!-- Certifications -->
    ${
      sections.certificates && data.certificates && data.certificates.length > 0
        ? `<section class="resume-section section-certificates">
            <h2 class="section-title">Certifications</h2>
            <div class="section-content">
              ${data.certificates
                .map(
                  cert => `
                <article class="resume-item item-compact">
                  <div class="item-header">
                    <div>
                      <h3 class="item-title">${escapeHtml(cert.title)}</h3>
                      <div class="item-subtitle">${escapeHtml(cert.issuer)}</div>
                    </div>
                    <div class="item-meta">
                      <span class="item-date">${escapeHtml(cert.issueDate)}</span>
                      ${cert.credentialId ? `<span class="item-cred-id">ID: ${escapeHtml(cert.credentialId)}</span>` : ''}
                    </div>
                  </div>
                </article>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <!-- Honors & Achievements -->
    ${
      sections.achievements && data.achievements && data.achievements.length > 0
        ? `<section class="resume-section section-achievements">
            <h2 class="section-title">Honors & Achievements</h2>
            <div class="section-content">
              ${data.achievements
                .map(
                  ach => `
                <article class="resume-item item-compact">
                  <div class="item-header">
                    <div>
                      <h3 class="item-title">${escapeHtml(ach.title)}</h3>
                      ${ach.organization ? `<div class="item-subtitle">${escapeHtml(ach.organization)}</div>` : ''}
                    </div>
                    <div class="item-meta">
                      ${ach.date ? `<span class="item-date">${escapeHtml(ach.date)}</span>` : ''}
                    </div>
                  </div>
                  ${ach.description ? `<p class="item-desc">${escapeHtml(ach.description)}</p>` : ''}
                </article>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <!-- Publications (Optional) -->
    ${
      sections.publications && data.publications && data.publications.length > 0
        ? `<section class="resume-section section-publications">
            <h2 class="section-title">Publications</h2>
            <div class="section-content">
              ${data.publications
                .map(
                  pub => `
                <article class="resume-item item-compact">
                  <h3 class="item-title">${escapeHtml(pub.title)}</h3>
                  <div class="item-subtitle">${escapeHtml(pub.authors)}${pub.venue ? ` &bull; <em>${escapeHtml(pub.venue)}</em>` : ''} (${escapeHtml(pub.date)})</div>
                </article>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }
  </main>
</body>
</html>`;
  }

  /**
   * Internal CSS generator for templates
   */
  static _getTemplateStyles(template, accentColor) {
    const isClassic = template === 'classic';
    const isMinimal = template === 'minimal';

    return `
    :root {
      --accent: ${accentColor || '#1e3a8a'};
      --text: #1f2937;
      --text-muted: #4b5563;
      --text-light: #6b7280;
      --border: #e5e7eb;
      --font-family: ${
        isClassic
          ? 'Georgia, "Times New Roman", Times, serif'
          : '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
      };
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: var(--font-family);
      color: var(--text);
      background-color: #f3f4f6;
      line-height: 1.5;
      font-size: 10.5pt;
      -webkit-font-smoothing: antialiased;
    }

    /* Interactive Toolbar */
    .resume-toolbar {
      position: sticky;
      top: 0;
      z-index: 100;
      background: #111827;
      color: #ffffff;
      padding: 12px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
    }

    .toolbar-title {
      font-size: 14px;
    }

    .toolbar-actions {
      display: flex;
      gap: 12px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: none;
      transition: all 0.15s ease;
    }

    .btn-primary {
      background-color: var(--accent);
      color: white;
    }

    .btn-primary:hover {
      filter: brightness(1.15);
    }

    .btn-secondary {
      background-color: #374151;
      color: #e5e7eb;
    }

    .btn-secondary:hover {
      background-color: #4b5563;
    }

    /* Resume Paper Container */
    .resume-sheet {
      width: 210mm;
      min-height: 297mm;
      margin: 20px auto;
      background: #ffffff;
      padding: ${isMinimal ? '20mm 20mm' : '20mm 24mm'};
      box-shadow: 0 4px 16px rgba(0,0,0,0.1);
    }

    /* Header Section */
    .resume-header {
      margin-bottom: 20px;
      text-align: ${isClassic ? 'center' : 'left'};
      border-bottom: ${isClassic ? '2px solid #111827' : isMinimal ? '1px solid var(--border)' : 'none'};
      padding-bottom: ${isClassic ? '12px' : '0'};
    }

    .student-name {
      font-size: ${isClassic ? '26pt' : '24pt'};
      font-weight: 700;
      color: ${isClassic ? '#111827' : 'var(--accent)'};
      letter-spacing: -0.5px;
      margin-bottom: 4px;
    }

    .student-headline {
      font-size: 12pt;
      font-weight: 500;
      color: var(--text-muted);
      margin-bottom: 6px;
    }

    .student-contact {
      font-size: 9.5pt;
      color: var(--text-light);
      display: flex;
      flex-wrap: wrap;
      gap: 6px 12px;
      justify-content: ${isClassic ? 'center' : 'flex-start'};
    }

    .student-contact a {
      color: var(--text-muted);
      text-decoration: none;
    }

    .student-contact a:hover {
      text-decoration: underline;
      color: var(--accent);
    }

    /* Section Styles */
    .resume-section {
      margin-bottom: 18px;
      page-break-inside: auto;
    }

    .section-title {
      font-size: 11.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: ${isClassic ? '#111827' : 'var(--accent)'};
      border-bottom: ${isClassic ? '1px solid #111827' : '1.5px solid var(--border)'};
      padding-bottom: 4px;
      margin-bottom: 10px;
      text-align: ${isClassic ? 'center' : 'left'};
    }

    .summary-text {
      font-size: 10pt;
      color: var(--text);
      line-height: 1.5;
      text-align: justify;
    }

    /* Resume Item Card */
    .resume-item {
      margin-bottom: 12px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .resume-item.item-compact {
      margin-bottom: 8px;
    }

    .item-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 3px;
    }

    .item-title {
      font-size: 10.5pt;
      font-weight: 700;
      color: #111827;
    }

    .title-role {
      font-weight: 500;
      font-size: 9.5pt;
      color: var(--text-muted);
    }

    .item-subtitle {
      font-size: 9.5pt;
      font-weight: 600;
      color: ${isClassic ? '#374151' : 'var(--accent)'};
    }

    .item-meta {
      text-align: right;
      font-size: 9pt;
      color: var(--text-light);
      white-space: nowrap;
    }

    .item-date {
      font-weight: 500;
    }

    .item-location, .item-gpa, .item-cred-id {
      display: block;
      font-size: 8.5pt;
    }

    .item-links {
      font-size: 8.5pt;
      margin-top: 2px;
    }

    .item-links a {
      color: var(--accent);
      margin-left: 8px;
      text-decoration: none;
    }

    .item-desc {
      font-size: 9.5pt;
      color: var(--text);
      line-height: 1.45;
      margin-top: 3px;
    }

    /* Skills Grid */
    .skills-grid {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .skill-group {
      font-size: 9.5pt;
      line-height: 1.4;
    }

    .skill-category {
      font-weight: 700;
      color: #111827;
      margin-right: 6px;
    }

    .skill-list {
      color: var(--text);
    }

    .skill-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: 5px;
    }

    .pill {
      font-size: 8pt;
      background: #e5e7eb;
      color: #374151;
      padding: 1px 6px;
      border-radius: 4px;
      font-weight: 500;
    }

    /* Print Stylesheet */
    @media print {
      @page {
        size: A4;
        margin: 14mm 16mm;
      }

      body {
        background: #ffffff !important;
        font-size: 10pt;
      }

      .no-print, .resume-toolbar {
        display: none !important;
      }

      .resume-sheet {
        width: 100% !important;
        min-height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        box-shadow: none !important;
      }

      .resume-item, .skill-group {
        break-inside: avoid;
        page-break-inside: avoid;
      }

      .resume-section {
        break-inside: auto;
        page-break-inside: auto;
      }

      a {
        color: inherit !important;
        text-decoration: none !important;
      }
    }
    `;
  }
}

export default HtmlResumeGenerator;
