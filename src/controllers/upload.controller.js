import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';
import { BadRequestError } from '../utils/apiError.js';

export class UploadController {
  static async uploadFile(req, res, next) {
    try {
      if (!req.file) {
        throw new BadRequestError('No file uploaded. Please attach a file using the "file" field.');
      }

      const fileData = {
        fileUrl: `/uploads/${req.file.filename}`,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype,
        uploadedBy: req.user.id,
      };

      return ApiResponse.success(res, {
        statusCode: HttpStatus.CREATED,
        message: 'File uploaded successfully',
        data: fileData,
      });
    } catch (error) {
      return next(error);
    }
  }
}
export default UploadController;
