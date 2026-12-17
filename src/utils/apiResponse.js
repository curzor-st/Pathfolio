import { HttpStatus } from '../constants/httpStatusCodes.js';
import { ErrorCode } from '../constants/errorCodes.js';

export class ApiResponse {
  /**
   * Send a standardized success response
   * @param {import('express').Response} res
   * @param {object} options
   * @param {number} [options.statusCode=200]
   * @param {string} [options.message='Success']
   * @param {any} [options.data=null]
   * @param {object} [options.meta=null]
   */
  static success(res, {
    statusCode = HttpStatus.OK,
    message = 'Success',
    data = null,
    meta = null,
  } = {}) {
    const payload = {
      success: true,
      message,
      data,
    };

    if (meta !== null && meta !== undefined) {
      payload.meta = meta;
    }

    return res.status(statusCode).json(payload);
  }

  /**
   * Send a standardized error response
   * @param {import('express').Response} res
   * @param {object} options
   * @param {number} [options.statusCode=500]
   * @param {string} [options.message='An unexpected error occurred']
   * @param {string} [options.errorCode='INTERNAL_SERVER_ERROR']
   * @param {any} [options.details=null]
   */
  static error(res, {
    statusCode = HttpStatus.INTERNAL_SERVER_ERROR,
    message = 'An unexpected error occurred',
    errorCode = ErrorCode.INTERNAL_SERVER_ERROR,
    details = null,
  } = {}) {
    const payload = {
      success: false,
      error: {
        code: errorCode,
        message,
        details,
      },
    };

    return res.status(statusCode).json(payload);
  }
}
