import { ResumeDataService } from '../services/resumeData.service.js';
import { HtmlResumeGenerator } from '../services/htmlResumeGenerator.service.js';
import { PdfGeneratorService } from '../services/pdfGenerator.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class ResumeController {
  /**
   * GET /api/v1/resume/preview
   * Retrieve structured resume JSON data or HTML preview using default or query options
   */
  static async getPreview(req, res, next) {
    try {
      const options = {
        template: req.query.template || 'modern',
        accentColor: req.query.accentColor || '#1e3a8a',
        sections: {
          summary: req.query.summary !== 'false',
          education: req.query.education !== 'false',
          skills: req.query.skills !== 'false',
          projects: req.query.projects !== 'false',
          internships: req.query.internships !== 'false',
          certificates: req.query.certificates !== 'false',
          achievements: req.query.achievements !== 'false',
          publications: req.query.publications === 'true',
          patents: req.query.patents === 'true',
        },
      };

      const resumeData = await ResumeDataService.getResumeData(req.user.id, options);

      // Support direct format=html or format=pdf via query
      if (req.query.format === 'html' || req.headers.accept?.includes('text/html')) {
        const html = HtmlResumeGenerator.render(resumeData);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.status(HttpStatus.OK).send(html);
      }

      if (req.query.format === 'pdf') {
        const pdfBuffer = await PdfGeneratorService.generate(resumeData, options);
        const filename = `${resumeData.personalInfo.fullName.replace(/[^a-zA-Z0-9_-]/g, '_')}_Resume.pdf`;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', pdfBuffer.length);
        return res.status(HttpStatus.OK).send(pdfBuffer);
      }

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Resume preview retrieved successfully',
        data: resumeData,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/v1/resume/preview
   * Generate customized preview based on selected sections, templates, and item filters
   */
  static async generateCustomPreview(req, res, next) {
    try {
      const resumeData = await ResumeDataService.getResumeData(req.user.id, req.body);

      if (req.body.format === 'html' || req.query.format === 'html') {
        const html = HtmlResumeGenerator.render(resumeData, req.body);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.status(HttpStatus.OK).send(html);
      }

      return ApiResponse.success(res, {
        statusCode: HttpStatus.OK,
        message: 'Customized resume data generated successfully',
        data: resumeData,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/resume/view
   * POST /api/v1/resume/view
   * Render standalone responsive print-friendly HTML view for browser preview & printing
   */
  static async renderHtmlView(req, res, next) {
    try {
      const options = {
        template: req.body?.template || req.query?.template || 'modern',
        accentColor: req.body?.accentColor || req.query?.accentColor || '#1e3a8a',
        sections: req.body?.sections || {
          summary: req.query?.summary !== 'false',
          education: req.query?.education !== 'false',
          skills: req.query?.skills !== 'false',
          projects: req.query?.projects !== 'false',
          internships: req.query?.internships !== 'false',
          certificates: req.query?.certificates !== 'false',
          achievements: req.query?.achievements !== 'false',
          publications: req.query?.publications === 'true',
          patents: req.query?.patents === 'true',
        },
      };

      const resumeData = await ResumeDataService.getResumeData(req.user.id, options);
      const html = HtmlResumeGenerator.render(resumeData, options);

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(HttpStatus.OK).send(html);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/resume/pdf
   * POST /api/v1/resume/pdf
   * Generate and download binary vector PDF
   */
  static async downloadPdf(req, res, next) {
    try {
      const options = {
        template: req.body?.template || req.query?.template || 'modern',
        accentColor: req.body?.accentColor || req.query?.accentColor || '#1e3a8a',
        sections: req.body?.sections || {
          summary: req.query?.summary !== 'false',
          education: req.query?.education !== 'false',
          skills: req.query?.skills !== 'false',
          projects: req.query?.projects !== 'false',
          internships: req.query?.internships !== 'false',
          certificates: req.query?.certificates !== 'false',
          achievements: req.query?.achievements !== 'false',
          publications: req.query?.publications === 'true',
          patents: req.query?.patents === 'true',
        },
        selectedProjectIds: req.body?.selectedProjectIds || null,
        selectedSkillIds: req.body?.selectedSkillIds || null,
        selectedInternshipIds: req.body?.selectedInternshipIds || null,
        selectedCertificateIds: req.body?.selectedCertificateIds || null,
        selectedAchievementIds: req.body?.selectedAchievementIds || null,
        contactOptions: req.body?.contactOptions || {},
      };

      const resumeData = await ResumeDataService.getResumeData(req.user.id, options);
      const pdfBuffer = await PdfGeneratorService.generate(resumeData, options);

      const isInline = req.query.inline === 'true';
      const safeName = resumeData.personalInfo.fullName.replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `${safeName}_Resume.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `${isInline ? 'inline' : 'attachment'}; filename="${filename}"`
      );
      res.setHeader('Content-Length', pdfBuffer.length);

      return res.status(HttpStatus.OK).send(pdfBuffer);
    } catch (error) {
      return next(error);
    }
  }
}

export default ResumeController;
