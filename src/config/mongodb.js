import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let isConnected = false;

/**
 * Connect to MongoDB instance using Mongoose
 * Gracefully skips if MONGODB_URI is not provided in environment
 */
export async function connectMongoDB() {
  if (!env.MONGODB_URI) {
    logger.debug('MONGODB_URI not configured. Skipping MongoDB connection.');
    return null;
  }

  if (isConnected || mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      autoIndex: env.NODE_ENV !== 'production',
    });

    isConnected = true;
    logger.info({ host: conn.connection.host, name: conn.connection.name }, 'Connected to MongoDB successfully');
    return conn.connection;
  } catch (error) {
    logger.warn({ err: error.message }, 'MongoDB connection attempt failed');
    isConnected = false;
    return null;
  }
}

/**
 * Disconnect from MongoDB gracefully
 */
export async function disconnectMongoDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('Disconnected from MongoDB');
  }
}

/**
 * Check MongoDB connection status for readiness probes
 */
export async function checkMongoConnection() {
  if (!env.MONGODB_URI) {
    return { status: 'not_configured', latencyMs: null };
  }

  const state = mongoose.connection.readyState;
  // 0: disconnected, 1: connected, 2: connecting, 3: disconnecting
  if (state === 1) {
    const start = Date.now();
    try {
      if (mongoose.connection.db) {
        await mongoose.connection.db.admin().ping();
      }
      return { status: 'connected', latencyMs: Date.now() - start };
    } catch (err) {
      return { status: 'degraded', error: err.message, latencyMs: Date.now() - start };
    }
  }

  return { status: 'disconnected', stateCode: state };
}
