import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectMongoDB, disconnectMongoDB } from './config/mongodb.js';

// Initialize optional MongoDB connection
connectMongoDB().catch(err => {
  logger.warn({ err: err.message }, 'MongoDB background connection attempt failed');
});

const server = app.listen(env.PORT, () => {
  logger.info(
    {
      port: env.PORT,
      environment: env.NODE_ENV,
      apiDocs: `http://localhost:${env.PORT}/api-docs`,
      healthCheck: `http://localhost:${env.PORT}${env.API_PREFIX}/health`,
    },
    `🚀 ${env.APP_NAME} server started successfully`
  );
});

// Graceful shutdown handling
async function gracefulShutdown(signal) {
  logger.info({ signal }, 'Shutdown signal received. Closing HTTP server gracefully...');
  await disconnectMongoDB().catch(() => {});
  server.close(err => {
    if (err) {
      logger.error({ err }, 'Error during server shutdown');
      process.exit(1);
    }
    logger.info('HTTP server closed successfully. Exiting process.');
    process.exit(0);
  });

  // Force close if graceful shutdown takes too long
  setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing process exit.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', err => {
  logger.fatal({ err }, 'Uncaught Exception detected in runtime');
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.fatal({ reason, promise }, 'Unhandled Promise Rejection detected');
  gracefulShutdown('unhandledRejection');
});

export default server;
