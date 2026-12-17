import swaggerUi from 'swagger-ui-express';
import { env } from './env.js';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Digital Student Portfolio Platform API',
    version: '1.0.0',
    description:
      'Backend REST API for students to manage portfolios (education, skills, projects, certificates, achievements, patents, resumes) and recruiters/admins to discover portfolios and manage users.',
    contact: {
      name: 'Platform Engineering Team',
    },
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}${env.API_PREFIX}`,
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your verified Supabase JWT Bearer token',
      },
    },
    schemas: {
      ApiResponseSuccess: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Operation completed successfully' },
          data: { type: 'object', nullable: true },
        },
      },
      ApiResponseError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string', example: 'Invalid input parameters' },
              details: { type: 'array', items: { type: 'object' }, nullable: true },
            },
          },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['email', 'password', 'firstName', 'lastName'],
        properties: {
          email: { type: 'string', format: 'email', example: 'student@example.com' },
          password: { type: 'string', format: 'password', example: 'SecurePassword123!' },
          firstName: { type: 'string', example: 'Alex' },
          lastName: { type: 'string', example: 'Rivera' },
          role: { type: 'string', enum: ['student', 'recruiter'], default: 'student' },
          headline: { type: 'string', example: 'Full Stack Developer & Student' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'student@example.com' },
          password: { type: 'string', format: 'password', example: 'SecurePassword123!' },
        },
      },
      AuthResponseData: {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              email: { type: 'string' },
              role: { type: 'string' },
            },
          },
          session: {
            type: 'object',
            nullable: true,
            properties: {
              accessToken: { type: 'string' },
              refreshToken: { type: 'string' },
              expiresIn: { type: 'number' },
            },
          },
          profile: { type: 'object' },
        },
      },
      HealthResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'healthy' },
          service: { type: 'string', example: 'Digital Student Portfolio Platform' },
          timestamp: { type: 'string', format: 'date-time' },
          uptimeSeconds: { type: 'number', example: 124 },
          environment: { type: 'string', example: 'development' },
          memory: {
            type: 'object',
            properties: {
              heapUsedMb: { type: 'number', example: 28 },
              rssMb: { type: 'number', example: 54 },
            },
          },
        },
      },
      ReadyResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'ready' },
          timestamp: { type: 'string', format: 'date-time' },
          database: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'connected' },
              latencyMs: { type: 'number', example: 38 },
              message: { type: 'string', nullable: true },
            },
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Liveness probe (process uptime and diagnostics, no secrets)',
        tags: ['Health'],
        responses: {
          200: {
            description: 'Service process is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Service is healthy and active' },
                    data: { $ref: '#/components/schemas/HealthResponse' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/ready': {
      get: {
        summary: 'Readiness probe (verifies live Supabase connectivity)',
        tags: ['Health'],
        responses: {
          200: {
            description: 'Service is ready to handle traffic',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Service is ready to handle traffic' },
                    data: { $ref: '#/components/schemas/ReadyResponse' },
                  },
                },
              },
            },
          },
          503: {
            description: 'Service is not ready (database unreachable)',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    message: { type: 'string', example: 'Service is not ready: database dependency is unavailable' },
                    data: { $ref: '#/components/schemas/ReadyResponse' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register a new student or recruiter account',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RegisterRequest' },
            },
          },
        },
        responses: {
          201: {
            description: 'User registered successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Registration successful. Account created.' },
                    data: { $ref: '#/components/schemas/AuthResponseData' },
                  },
                },
              },
            },
          },
          409: {
            description: 'Email already registered',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiResponseError' } } },
          },
          422: {
            description: 'Validation failed or attempted admin assignment',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiResponseError' } } },
          },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Authenticate with email and password to receive Supabase access token',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          200: {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Login successful' },
                    data: { $ref: '#/components/schemas/AuthResponseData' },
                  },
                },
              },
            },
          },
          401: {
            description: 'Invalid email or password',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiResponseError' } } },
          },
        },
      },
    },
    '/auth/logout': {
      post: {
        summary: 'Terminate current session',
        tags: ['Authentication'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Logged out successfully',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiResponseSuccess' } } },
          },
          401: {
            description: 'Unauthorized / Missing token',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiResponseError' } } },
          },
        },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get current authenticated user identity and database profile',
        tags: ['Authentication'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Profile retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Retrieved current user profile' },
                    data: {
                      type: 'object',
                      properties: {
                        user: { type: 'object' },
                        profile: { type: 'object' },
                      },
                    },
                  },
                },
              },
            },
          },
          401: {
            description: 'Unauthorized / Missing token',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiResponseError' } } },
          },
        },
      },
    },
    '/profiles/me': {
      get: {
        summary: 'Get current authenticated student profile and settings',
        tags: ['Profiles'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Profile retrieved successfully' },
          401: { description: 'Unauthorized' },
        },
      },
      put: {
        summary: 'Update current student profile with academic and biographical details',
        tags: ['Profiles'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  firstName: { type: 'string', example: 'Alex' },
                  lastName: { type: 'string', example: 'Rivera' },
                  username: { type: 'string', example: 'alexrivera' },
                  headline: { type: 'string', example: 'Full Stack Engineer' },
                  bio: { type: 'string' },
                  college: { type: 'string', example: 'Stanford University' },
                  department: { type: 'string', example: 'Computer Science' },
                  degree: { type: 'string', example: 'Bachelor of Science' },
                  studyStartYear: { type: 'integer', example: 2022 },
                  expectedGraduationYear: { type: 'integer', example: 2026 },
                  careerInterests: { type: 'string', example: 'Distributed Systems, Cloud' },
                  phone: { type: 'string', example: '+1-555-0199' },
                  location: { type: 'string', example: 'San Francisco, CA' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Profile updated successfully' },
          409: { description: 'Username already in use' },
          422: { description: 'Validation failed' },
        },
      },
    },
    '/profiles/me/settings': {
      patch: {
        summary: 'Update student portfolio privacy and visibility settings',
        tags: ['Profiles'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  visibility: { type: 'string', enum: ['public', 'private', 'unlisted'] },
                  customSlug: { type: 'string', example: 'alex-rivera' },
                  showEmail: { type: 'boolean', example: false },
                  showPhone: { type: 'boolean', example: false },
                  showGpa: { type: 'boolean', example: true },
                  showResume: { type: 'boolean', example: true },
                  allowRecruiterContact: { type: 'boolean', example: true },
                  theme: { type: 'string', example: 'modern-dark' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Settings updated successfully' },
          409: { description: 'Custom slug already in use' },
        },
      },
    },
    '/profiles/{username}': {
      get: {
        summary: 'View public student portfolio by unique username or custom slug with privacy filters',
        tags: ['Profiles'],
        parameters: [
          {
            name: 'username',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            description: 'Student username or portfolio custom slug',
          },
        ],
        responses: {
          200: { description: 'Public portfolio retrieved successfully' },
          403: { description: 'Portfolio is private' },
          404: { description: 'Profile not found' },
        },
      },
    },
  },
};

export const swaggerDocsSetup = {
  serve: swaggerUi.serve,
  setup: swaggerUi.setup(openApiSpec, {
    customSiteTitle: 'Digital Student Portfolio Platform - API Docs',
    customCss: '.swagger-ui .topbar { display: none }',
  }),
};
