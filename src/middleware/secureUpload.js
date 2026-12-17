import multer from 'multer';
import { BadRequestError } from '../utils/apiError.js';

// Memory storage keeps file payload in Buffer for binary magic bytes inspection
const storage = multer.memoryStorage();

// Global upper limit: 10MB (certificates bucket upper bound)
const MAX_PAYLOAD_LIMIT = 10 * 1024 * 1024;

export const createMemoryUpload = (maxSize = MAX_PAYLOAD_LIMIT) => {
  return multer({
    storage,
    limits: {
      fileSize: maxSize,
      files: 1,
    },
  });
};

/**
 * Higher-order middleware wrapper that catches Multer errors (e.g. LIMIT_FILE_SIZE)
 * and formats them into our standard BadRequestError.
 */
export const handleUploadMiddleware = (uploadInstance, fieldName = 'file') => {
  return (req, res, next) => {
    uploadInstance.single(fieldName)(req, res, err => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(
            new BadRequestError(
              `Uploaded file exceeds the maximum allowed upload limit.`
            )
          );
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return next(
            new BadRequestError(
              `Unexpected field name "${err.field}". Please upload your file under "${fieldName}".`
            )
          );
        }
        return next(new BadRequestError(`Upload error: ${err.message}`));
      } else if (err) {
        return next(err);
      }
      next();
    });
  };
};

// Ready-to-use middleware presets
export const secureAvatarUpload = handleUploadMiddleware(
  createMemoryUpload(2 * 1024 * 1024),
  'file'
);

export const secureProjectImageUpload = handleUploadMiddleware(
  createMemoryUpload(5 * 1024 * 1024),
  'file'
);

export const secureCertificateUpload = handleUploadMiddleware(
  createMemoryUpload(10 * 1024 * 1024),
  'file'
);

export const secureGenericUpload = handleUploadMiddleware(
  createMemoryUpload(10 * 1024 * 1024),
  'file'
);
