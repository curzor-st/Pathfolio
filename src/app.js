import express from 'express';
import path from 'path';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { swaggerDocsSetup } from './config/swagger.js';
import { mongoSanitize } from './middleware/mongoSanitize.js';
import apiV1Routes from './routes/index.js';

const app = express();

// 1. Trust proxy if behind a reverse proxy (e.g., NGINX, Heroku, Cloudflare)
app.set('trust proxy', 1);

// 2. Security HTTP headers with Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// 3. CORS configuration
const allowedOrigins =
  env.CORS_ORIGIN === '*'
    ? '*'
    : env.CORS_ORIGIN.split(',').map(origin => origin.trim());

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
    credentials: true,
  })
);

// 4. Request body parsers with bounded payload limits to prevent DoS
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 5. NoSQL operator and query injection protection
app.use(mongoSanitize);

// 6. Structured HTTP logging with correlation IDs
app.use(requestLogger);

// 6. Swagger API Documentation
app.use('/api-docs', swaggerDocsSetup.serve, swaggerDocsSetup.setup);

// 7. Base route info (serves Login UI for browser HTML requests, JSON for API/tests)
app.get('/', (req, res) => {
  if (req.headers.accept && req.headers.accept.includes('text/html')) {
    return res.sendFile(path.resolve(process.cwd(), 'public', 'login.html'));
  }
  return res.json({
    name: env.APP_NAME,
    version: '1.0.0',
    documentation: '/api-docs',
    appUrl: '/app',
    apiPrefix: env.API_PREFIX,
    status: 'online',
  });
});

app.get('/login', (_req, res) => {
  res.sendFile(path.resolve(process.cwd(), 'public', 'login.html'));
});

app.get(['/app', '/dashboard'], (_req, res) => {
  res.sendFile(path.resolve(process.cwd(), 'public', 'dashboard.html'));
});

// 8. Serve static assets for frontend components & interactive dashboard
app.use(express.static('public'));

// 9. API routes protected with standard rate limiting (both /api/v1 and /api aliases)
app.use(env.API_PREFIX, apiLimiter, apiV1Routes);
if (env.API_PREFIX !== '/api') {
  app.use('/api', apiLimiter, apiV1Routes);
}

// 10. 404 Handler for undefined routes
app.use(notFoundHandler);

// 10. Centralized Error Handler
app.use(errorHandler);

export default app;
