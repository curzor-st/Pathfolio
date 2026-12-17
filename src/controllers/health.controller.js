import { env } from '../config/env.js';
import { checkSupabaseConnection } from '../config/supabase.js';
import { checkMongoConnection } from '../config/mongodb.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';

export class HealthController {
  /**
   * Liveness probe: returns 200 if server process is running healthy.
   * Does NOT expose any secrets or credentials.
   */
  static health(req, res) {
    const healthData = {
      status: 'healthy',
      service: env.APP_NAME,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: env.NODE_ENV,
      memory: {
        heapUsedMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        rssMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
      },
    };

    return ApiResponse.success(res, {
      statusCode: HttpStatus.OK,
      message: 'Service is healthy and active',
      data: healthData,
    });
  }

  /**
   * Readiness probe: checks actual database connectivity.
   * Returns 200 OK when connected to database, 503 SERVICE UNAVAILABLE when offline/disconnected.
   * Never exposes connection strings, tokens, or private secrets.
   */
  static async ready(req, res, next) {
    try {
      const dbStatus = await checkSupabaseConnection();
      const mongoStatus = await checkMongoConnection();
      const isReady = dbStatus.status === 'connected';

      const readyData = {
        status: isReady ? 'ready' : 'not_ready',
        timestamp: new Date().toISOString(),
        database: {
          status: dbStatus.status,
          latencyMs: dbStatus.latencyMs ?? null,
          ...(dbStatus.message ? { message: dbStatus.message } : {}),
          ...(mongoStatus.status !== 'not_configured' ? { mongodb: mongoStatus.status } : {}),
        },
      };

      const statusCode = isReady ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
      const message = isReady
        ? 'Service is ready to handle traffic'
        : 'Service is not ready: database dependency is unavailable';

      return res.status(statusCode).json({
        success: isReady,
        message,
        data: readyData,
      });
    } catch (error) {
      return next(error);
    }
  }
}
