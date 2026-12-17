import PDFDocument from 'pdfkit';
import { logger } from '../config/logger.js';

/**
 * Sanitizes user-controlled text strings: strips raw HTML tags, unescapes basic entities,
 * and removes non-printable binary control characters.
 *
 * @param {string} str
 * @returns {string}
 */
export function sanitizeText(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/<[^>]*>?/gm, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
    .trim();
}

export class PdfGeneratorService {
  /**
   * Generates a vector PDF buffer from structured student portfolio resume data.
   *
   * @param {object} resumeData - Output from ResumeDataService.getResumeData()
   * @param {object} [options={}] - Custom options (template, accentColor)
   * @returns {Promise<Buffer>} Resolved binary PDF buffer
   */
  static generate(resumeData, options = {}) {
    return new Promise((resolve, reject) => {
      try {
        const {
          template = 'modern',
          accentColor = '#1e3a8a',
          personalInfo,
          sections,
          data,
        } = resumeData;

        const isClassic = template === 'classic';

        // Choose base font families (PDFKit built-in standard Type 1 fonts)
        const fontRegular = isClassic ? 'Times-Roman' : 'Helvetica';
        const fontBold = isClassic ? 'Times-Bold' : 'Helvetica-Bold';
        const fontItalic = isClassic ? 'Times-Italic' : 'Helvetica-Oblique';

        const doc = new PDFDocument({
          size: 'A4',
          margins: {
            top: 36,
            bottom: 36,
            left: 40,
            right: 40,
          },
          bufferPages: true,
          info: {
            Title: `${sanitizeText(personalInfo.fullName)} - Resume`,
            Author: sanitizeText(personalInfo.fullName),
            Subject: 'Student Professional Portfolio Resume',
            Creator: 'Digital Student Portfolio Platform',
          },
        });

        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => {
          try {
            const resultBuffer = Buffer.concat(chunks);
            resolve(resultBuffer);
          } catch (err) {
            reject(err);
          }
        });

        doc.on('error', err => reject(err));

        const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
        const pageBottom = doc.page.height - doc.page.margins.bottom;

        // Smart page break helper
        const ensureSpace = (neededHeight) => {
          if (doc.y + neededHeight > pageBottom - 20) {
            doc.addPage();
            doc.y = doc.page.margins.top;
          }
        };

        // Render Section Header Helper
        const renderSectionHeader = (title) => {
          ensureSpace(35);
          doc.moveDown(0.5);

          if (isClassic) {
            // Classic Ivy Header: Centered or left bold title with full rule
            doc
              .font(fontBold)
              .fontSize(11)
              .fillColor('#111827')
              .text(title.toUpperCase(), { align: 'left', letterSpacing: 0.8 });
            doc
              .strokeColor('#111827')
              .lineWidth(0.8)
              .moveTo(doc.page.margins.left, doc.y + 2)
              .lineTo(doc.page.margins.left + contentWidth, doc.y + 2)
              .stroke();
            doc.moveDown(0.4);
          } else {
            // Modern Header: Accent colored title with clean rule
            doc
              .font(fontBold)
              .fontSize(11)
              .fillColor(accentColor)
              .text(title.toUpperCase(), { letterSpacing: 0.5 });
            doc
              .strokeColor('#e5e7eb')
              .lineWidth(1)
              .moveTo(doc.page.margins.left, doc.y + 2)
              .lineTo(doc.page.margins.left + contentWidth, doc.y + 2)
              .stroke();
            doc.moveDown(0.4);
          }
        };

        // ====================================================================
        // 1. Header / Contact Information
        // ====================================================================
        if (!isClassic) {
          // Top accent strip
          doc
            .rect(doc.page.margins.left, doc.y, contentWidth, 3)
            .fill(accentColor);
          doc.moveDown(0.3);
        }

        const studentName = sanitizeText(personalInfo.fullName);
        const headline = sanitizeText(personalInfo.headline);

        // Name
        doc
          .font(fontBold)
          .fontSize(isClassic ? 24 : 22)
          .fillColor(isClassic ? '#111827' : accentColor)
          .text(studentName, {
            align: isClassic ? 'center' : 'left',
          });

        // Headline (if present)
        if (headline) {
          doc
            .font(fontRegular)
            .fontSize(11)
            .fillColor('#4b5563')
            .text(headline, {
              align: isClassic ? 'center' : 'left',
            });
          doc.moveDown(0.2);
        }

        // Contact info line
        const contactPieces = [];
        if (personalInfo.email) contactPieces.push(sanitizeText(personalInfo.email));
        if (personalInfo.phone) contactPieces.push(sanitizeText(personalInfo.phone));
        if (personalInfo.location) contactPieces.push(sanitizeText(personalInfo.location));
        (personalInfo.links || []).forEach(l => {
          if (l.label || l.url) contactPieces.push(sanitizeText(l.label || l.url));
        });

        if (contactPieces.length > 0) {
          doc
            .font(fontRegular)
            .fontSize(8.5)
            .fillColor('#4b5563')
            .text(contactPieces.join('  •  '), {
              align: isClassic ? 'center' : 'left',
            });
        }

        if (isClassic) {
          doc.moveDown(0.4);
          doc
            .strokeColor('#111827')
            .lineWidth(1.2)
            .moveTo(doc.page.margins.left, doc.y)
            .lineTo(doc.page.margins.left + contentWidth, doc.y)
            .stroke();
        }

        doc.moveDown(0.4);

        // ====================================================================
        // 2. Professional Summary
        // ====================================================================
        if (sections.summary && personalInfo.summary) {
          renderSectionHeader('Professional Summary');
          doc
            .font(fontRegular)
            .fontSize(9.5)
            .fillColor('#1f2937')
            .text(sanitizeText(personalInfo.summary), {
              align: 'justify',
              lineGap: 2,
            });
        }

        // ====================================================================
        // 3. Education Section
        // ====================================================================
        if (sections.education && data.education && data.education.length > 0) {
          renderSectionHeader('Education');

          data.education.forEach(edu => {
            ensureSpace(40);
            const instName = sanitizeText(edu.institution);
            const degreeInfo = `${sanitizeText(edu.degree)}${edu.fieldOfStudy ? ` in ${sanitizeText(edu.fieldOfStudy)}` : ''}`;
            const dateStr = sanitizeText(edu.dateRange);

            // Row 1: Institution & Dates
            const startY = doc.y;
            doc
              .font(fontBold)
              .fontSize(10)
              .fillColor('#111827')
              .text(instName, doc.page.margins.left, startY, {
                width: contentWidth - 120,
              });

            if (dateStr) {
              doc
                .font(fontRegular)
                .fontSize(9)
                .fillColor('#4b5563')
                .text(dateStr, doc.page.margins.left + contentWidth - 120, startY, {
                  width: 120,
                  align: 'right',
                });
            }

            // Row 2: Degree & GPA
            doc
              .font(fontItalic)
              .fontSize(9.5)
              .fillColor(isClassic ? '#374151' : accentColor)
              .text(degreeInfo, doc.page.margins.left);

            if (edu.gpa) {
              doc
                .font(fontRegular)
                .fontSize(8.5)
                .fillColor('#4b5563')
                .text(`GPA: ${sanitizeText(edu.gpa)}`, doc.page.margins.left);
            }

            if (edu.activities) {
              doc
                .font(fontRegular)
                .fontSize(9)
                .fillColor('#1f2937')
                .text(`Activities: ${sanitizeText(edu.activities)}`, doc.page.margins.left, doc.y, {
                  lineGap: 1.5,
                });
            }

            doc.moveDown(0.3);
          });
        }

        // ====================================================================
        // 4. Experience & Internships
        // ====================================================================
        if (sections.internships && data.internships && data.internships.length > 0) {
          renderSectionHeader('Experience & Internships');

          data.internships.forEach(intern => {
            ensureSpace(50);
            const role = sanitizeText(intern.role);
            const company = sanitizeText(intern.company);
            const dateRange = sanitizeText(intern.dateRange);
            const location = sanitizeText(intern.location);

            // Line 1: Role & Date
            const curY = doc.y;
            doc
              .font(fontBold)
              .fontSize(10)
              .fillColor('#111827')
              .text(role, doc.page.margins.left, curY, {
                width: contentWidth - 120,
              });

            if (dateRange) {
              doc
                .font(fontRegular)
                .fontSize(9)
                .fillColor('#4b5563')
                .text(dateRange, doc.page.margins.left + contentWidth - 120, curY, {
                  width: 120,
                  align: 'right',
                });
            }

            // Line 2: Company & Location
            const compLine = `${company}${location ? ` • ${location}` : ''}`;
            doc
              .font(fontItalic)
              .fontSize(9.5)
              .fillColor(isClassic ? '#374151' : accentColor)
              .text(compLine, doc.page.margins.left);

            // Description
            if (intern.description) {
              doc
                .font(fontRegular)
                .fontSize(9)
                .fillColor('#1f2937')
                .text(sanitizeText(intern.description), {
                  lineGap: 1.5,
                  align: 'left',
                });
            }

            // Skills gained
            if (intern.skillsGained && intern.skillsGained.length > 0) {
              const skillsStr = intern.skillsGained.map(sanitizeText).join(', ');
              doc
                .font(fontRegular)
                .fontSize(8.5)
                .fillColor('#4b5563')
                .text(`Technologies/Skills: ${skillsStr}`);
            }

            doc.moveDown(0.3);
          });
        }

        // ====================================================================
        // 5. Projects Section
        // ====================================================================
        if (sections.projects && data.projects && data.projects.length > 0) {
          renderSectionHeader('Projects');

          data.projects.forEach(proj => {
            ensureSpace(45);
            const title = sanitizeText(proj.title);
            const role = proj.role ? `(${sanitizeText(proj.role)})` : '';
            const fullTitle = `${title} ${role}`.trim();
            const dateRange = sanitizeText(proj.dateRange);

            const rowY = doc.y;
            doc
              .font(fontBold)
              .fontSize(10)
              .fillColor('#111827')
              .text(fullTitle, doc.page.margins.left, rowY, {
                width: contentWidth - 120,
              });

            if (dateRange) {
              doc
                .font(fontRegular)
                .fontSize(9)
                .fillColor('#4b5563')
                .text(dateRange, doc.page.margins.left + contentWidth - 120, rowY, {
                  width: 120,
                  align: 'right',
                });
            }

            if (proj.tagline) {
              doc
                .font(fontItalic)
                .fontSize(9)
                .fillColor('#4b5563')
                .text(sanitizeText(proj.tagline), doc.page.margins.left);
            }

            if (proj.description) {
              doc
                .font(fontRegular)
                .fontSize(9)
                .fillColor('#1f2937')
                .text(sanitizeText(proj.description), {
                  lineGap: 1.5,
                });
            }

            // Technologies
            if (proj.technologies && proj.technologies.length > 0) {
              const techList = proj.technologies.map(sanitizeText).join(', ');
              doc
                .font(fontBold)
                .fontSize(8.5)
                .fillColor('#374151')
                .text('Technologies: ', { continued: true })
                .font(fontRegular)
                .text(techList);
            }

            doc.moveDown(0.3);
          });
        }

        // ====================================================================
        // 6. Skills Section
        // ====================================================================
        if (sections.skills && data.skillsByCategory && Object.keys(data.skillsByCategory).length > 0) {
          renderSectionHeader('Technical Skills & Competencies');

          Object.entries(data.skillsByCategory).forEach(([category, skillArr]) => {
            ensureSpace(20);
            const catTitle = `${sanitizeText(category)}: `;
            const skillNames = skillArr.map(s => sanitizeText(s.name)).join(', ');

            doc
              .font(fontBold)
              .fontSize(9)
              .fillColor('#111827')
              .text(catTitle, { continued: true })
              .font(fontRegular)
              .fillColor('#1f2937')
              .text(skillNames, { lineGap: 1.5 });
          });
        }

        // ====================================================================
        // 7. Certifications
        // ====================================================================
        if (sections.certificates && data.certificates && data.certificates.length > 0) {
          renderSectionHeader('Certifications');

          data.certificates.forEach(cert => {
            ensureSpace(28);
            const title = sanitizeText(cert.title);
            const issuer = sanitizeText(cert.issuer);
            const date = sanitizeText(cert.issueDate);
            const credId = cert.credentialId ? ` • ID: ${sanitizeText(cert.credentialId)}` : '';

            const rowY = doc.y;
            doc
              .font(fontBold)
              .fontSize(9.5)
              .fillColor('#111827')
              .text(title, doc.page.margins.left, rowY, {
                width: contentWidth - 100,
              });

            if (date) {
              doc
                .font(fontRegular)
                .fontSize(8.5)
                .fillColor('#4b5563')
                .text(date, doc.page.margins.left + contentWidth - 100, rowY, {
                  width: 100,
                  align: 'right',
                });
            }

            doc
              .font(fontRegular)
              .fontSize(8.5)
              .fillColor('#4b5563')
              .text(`${issuer}${credId}`, doc.page.margins.left);

            doc.moveDown(0.2);
          });
        }

        // ====================================================================
        // 8. Achievements
        // ====================================================================
        if (sections.achievements && data.achievements && data.achievements.length > 0) {
          renderSectionHeader('Honors & Achievements');

          data.achievements.forEach(ach => {
            ensureSpace(30);
            const title = sanitizeText(ach.title);
            const org = ach.organization ? ` • ${sanitizeText(ach.organization)}` : '';
            const date = sanitizeText(ach.date);

            const rowY = doc.y;
            doc
              .font(fontBold)
              .fontSize(9.5)
              .fillColor('#111827')
              .text(`${title}${org}`, doc.page.margins.left, rowY, {
                width: contentWidth - 100,
              });

            if (date) {
              doc
                .font(fontRegular)
                .fontSize(8.5)
                .fillColor('#4b5563')
                .text(date, doc.page.margins.left + contentWidth - 100, rowY, {
                  width: 100,
                  align: 'right',
                });
            }

            if (ach.description) {
              doc
                .font(fontRegular)
                .fontSize(8.5)
                .fillColor('#1f2937')
                .text(sanitizeText(ach.description), { lineGap: 1.5 });
            }

            doc.moveDown(0.2);
          });
        }

        // Add page numbers on multi-page resumes before finalizing document
        const pages = doc.bufferedPageRange();
        if (pages.count > 1) {
          for (let i = 0; i < pages.count; i++) {
            doc.switchToPage(i);
            doc
              .font(fontRegular)
              .fontSize(8)
              .fillColor('#9ca3af')
              .text(
                `Page ${i + 1} of ${pages.count}`,
                doc.page.margins.left,
                doc.page.height - 24,
                {
                  width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
                  align: 'right',
                }
              );
          }
        }

        // Finish and stream PDF
        doc.end();
      } catch (error) {
        logger.error({ err: error.message }, 'PDF generation failed');
        reject(error);
      }
    });
  }
}

export default PdfGeneratorService;
