/**
 * NoSQL Injection Sanitization Middleware
 * Recursively strips keys starting with '$' or containing '.' from req.body, req.query, and req.params
 * to prevent MongoDB query selector injection attacks (e.g. { $gt: "" }, { $ne: null }).
 */
function cleanObject(target) {
  if (!target || typeof target !== 'object') {
    return target;
  }

  if (Array.isArray(target)) {
    return target.map(cleanObject);
  }

  const cleaned = {};
  for (const [key, value] of Object.entries(target)) {
    // Strip keys with leading dollar signs or dots
    if (key.startsWith('$') || key.includes('.')) {
      continue;
    }

    if (typeof value === 'object' && value !== null) {
      cleaned[key] = cleanObject(value);
    } else {
      cleaned[key] = value;
    }
  }

  return cleaned;
}

export function mongoSanitize(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = cleanObject(req.body);
  }

  if (req.query && typeof req.query === 'object') {
    try {
      req.query = cleanObject(req.query);
    } catch {
      // In Express 5, req.query can sometimes be read-only on some routers
      Object.defineProperty(req, 'query', {
        value: cleanObject(req.query),
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
  }

  if (req.params && typeof req.params === 'object') {
    try {
      req.params = cleanObject(req.params);
    } catch {
      Object.defineProperty(req, 'params', {
        value: cleanObject(req.params),
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
  }

  return next();
}

export default mongoSanitize;
