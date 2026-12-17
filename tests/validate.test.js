import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { validate } from '../src/middleware/validate.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Validate Middleware', () => {
  const app = express();
  app.use(express.json());

  const testSchema = {
    body: z.object({
      email: z.string().email('Invalid email address'),
      age: z.number().int().min(18, 'Age must be at least 18'),
    }),
  };

  app.post('/test-validate', validate(testSchema), (req, res) => {
    res.status(200).json({ success: true, data: req.body });
  });

  app.use(errorHandler);

  it('should pass and proceed when payload matches schema', async () => {
    const res = await request(app)
      .post('/test-validate')
      .send({ email: 'student@example.com', age: 20 });

    expect(res.status).toBe(HttpStatus.OK);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({ email: 'student@example.com', age: 20 });
  });

  it('should reject with 422 and structured field errors when validation fails', async () => {
    const res = await request(app)
      .post('/test-validate')
      .send({ email: 'not-an-email', age: 15 });

    expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(res.body.error.details).toHaveLength(2);
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'email' }),
        expect.objectContaining({ field: 'age' }),
      ])
    );
  });
});
