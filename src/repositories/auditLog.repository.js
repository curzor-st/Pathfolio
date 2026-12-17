import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

// In-memory mock storage for local testing and offline execution
const mockAuditLogs = [];

export class AuditLogRepository {
  /**
   * Record a new immutable audit log entry
   *
   * @param {object} logData
   * @param {string} [logData.userId]
   * @param {string} logData.action
   * @param {string} logData.entityType
   * @param {string} logData.entityId
   * @param {string} [logData.ipAddress]
   * @param {string} [logData.userAgent]
   * @param {object} [logData.changes]
   * @param {boolean} [useAdmin=true]
   */
  static async create(logData, useAdmin = true) {
    const entry = {
      id: logData.id || `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      user_id: logData.userId || logData.user_id || null,
      action: logData.action,
      entity_type: logData.entityType || logData.entity_type,
      entity_id: logData.entityId || logData.entity_id,
      ip_address: logData.ipAddress || logData.ip_address || null,
      user_agent: logData.userAgent || logData.user_agent || null,
      changes: logData.changes || null,
      created_at: logData.createdAt || new Date().toISOString(),
    };

    if (env.SUPABASE_URL.includes('placeholder') || env.SUPABASE_URL.includes('dummy')) {
      mockAuditLogs.unshift(entry);
      return this._normalize(entry);
    }

    try {
      const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
      const { data, error } = await client
        .from(Tables.AUDIT_LOGS)
        .insert(entry)
        .select()
        .single();

      if (error) {
        logger.error({ err: error.message, action: logData.action }, 'Error writing to audit_logs table');
        // Fallback to in-memory store so audit trail is never completely lost in testing
        mockAuditLogs.unshift(entry);
        return this._normalize(entry);
      }

      return this._normalize(data);
    } catch (err) {
      logger.warn({ err: err.message }, 'Failed to persist audit log to Supabase; stored in-memory');
      mockAuditLogs.unshift(entry);
      return this._normalize(entry);
    }
  }

  /**
   * Query audit logs with pagination and filters
   *
   * @param {object} filters
   * @param {string} [filters.userId]
   * @param {string} [filters.action]
   * @param {string} [filters.entityType]
   * @param {string} [filters.entityId]
   * @param {string} [filters.startDate]
   * @param {string} [filters.endDate]
   * @param {number} [filters.page=1]
   * @param {number} [filters.limit=20]
   * @param {boolean} [useAdmin=true]
   */
  static async find(filters = {}, useAdmin = true) {
    const page = Math.max(1, parseInt(filters.page || 1, 10));
    const limit = Math.min(100, Math.max(1, parseInt(filters.limit || 20, 10)));
    const offset = (page - 1) * limit;

    if (env.SUPABASE_URL.includes('placeholder') || env.SUPABASE_URL.includes('dummy')) {
      return this._findMock(filters, page, limit, offset);
    }

    try {
      const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
      let query = client
        .from(Tables.AUDIT_LOGS)
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      if (filters.userId) query = query.eq('user_id', filters.userId);
      if (filters.action) query = query.eq('action', filters.action);
      if (filters.entityType) query = query.eq('entity_type', filters.entityType);
      if (filters.entityId) query = query.eq('entity_id', filters.entityId);
      if (filters.startDate) query = query.gte('created_at', filters.startDate);
      if (filters.endDate) query = query.lte('created_at', filters.endDate);

      query = query.range(offset, offset + limit - 1);

      const { data, count, error } = await query;
      if (error) {
        logger.error({ err: error.message }, 'Error querying audit_logs table');
        return this._findMock(filters, page, limit, offset);
      }

      return {
        logs: (data || []).map(this._normalize),
        total: count || (data || []).length,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit) || 1,
      };
    } catch (err) {
      logger.warn({ err: err.message }, 'Error fetching audit logs from Supabase; using mock store');
      return this._findMock(filters, page, limit, offset);
    }
  }

  static _findMock(filters, page, limit, offset) {
    let filtered = [...mockAuditLogs];

    if (filters.userId) {
      filtered = filtered.filter(l => l.user_id === filters.userId);
    }
    if (filters.action) {
      filtered = filtered.filter(l => l.action.toLowerCase() === filters.action.toLowerCase());
    }
    if (filters.entityType) {
      filtered = filtered.filter(l => l.entity_type.toLowerCase() === filters.entityType.toLowerCase());
    }
    if (filters.entityId) {
      filtered = filtered.filter(l => l.entity_id === filters.entityId);
    }
    if (filters.startDate) {
      const start = new Date(filters.startDate).getTime();
      filtered = filtered.filter(l => new Date(l.created_at).getTime() >= start);
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate).getTime();
      filtered = filtered.filter(l => new Date(l.created_at).getTime() <= end);
    }

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    return {
      logs: paginated.map(this._normalize),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Reset mock store (useful for clean unit tests)
   */
  static _clearMock() {
    mockAuditLogs.length = 0;
  }

  /**
   * Normalize database column naming to camelCase domain model
   */
  static _normalize(row) {
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      action: row.action,
      entityType: row.entity_type,
      entityId: row.entity_id,
      ipAddress: row.ip_address,
      userAgent: row.user_agent,
      changes: row.changes,
      createdAt: row.created_at,
    };
  }
}
