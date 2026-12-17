import { describe, it, expect, vi } from 'vitest';
import { ApiResponse } from '../src/utils/apiResponse.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('ApiResponse Utility', () => {
  it('should format and send a standard success response', () => {
    const mockJson = vi.fn();
    const mockStatus = vi.fn().mockReturnValue({ json: mockJson });
    const res = { status: mockStatus };

    ApiResponse.success(res, {
      statusCode: HttpStatus.CREATED,
      message: 'Item created',
      data: { id: 1 },
      meta: { total: 1 },
    });

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(mockJson).toHaveBeenCalledWith({
      success: true,
      message: 'Item created',
      data: { id: 1 },
      meta: { total: 1 },
    });
  });

  it('should format and send a standard error response', () => {
    const mockJson = vi.fn();
    const mockStatus = vi.fn().mockReturnValue({ json: mockJson });
    const res = { status: mockStatus };

    ApiResponse.error(res, {
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: ErrorCode.BAD_REQUEST,
      message: 'Invalid payload',
      details: [{ field: 'name', message: 'Required' }],
    });

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(mockJson).toHaveBeenCalledWith({
      success: false,
      error: {
        code: ErrorCode.BAD_REQUEST,
        message: 'Invalid payload',
        details: [{ field: 'name', message: 'Required' }],
      },
    });
  });
});
