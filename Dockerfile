# ==============================================================================
# Production Dockerfile - Digital Student Portfolio Platform
# Multi-stage lightweight Node.js container with security hardening
# ==============================================================================

# Stage 1: Build & Dependencies
FROM node:24-alpine AS dependencies
WORKDIR /usr/src/app

# Install build dependencies if needed
RUN apk add --no-cache libc6-compat

# Copy package files
COPY package*.json ./

# Install production dependencies only (plus dev if needed for build-verify)
RUN npm ci --omit=dev

# Stage 2: Final Production Runtime
FROM node:24-alpine AS runner
WORKDIR /usr/src/app

# Set production environment
ENV NODE_ENV=production
ENV PORT=5000

# Install curl for healthcheck
RUN apk add --no-cache curl

# Create unprivileged app directory and set ownership
RUN mkdir -p /usr/src/app/public/uploads && chown -R node:node /usr/src/app

# Copy production node_modules from dependencies stage
COPY --from=dependencies /usr/src/app/node_modules ./node_modules

# Copy application source code
COPY --chown=node:node package*.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node public ./public
COPY --chown=node:node scripts ./scripts

# Drop root privileges - run as node user
USER node

# Expose backend HTTP port
EXPOSE 5000

# Container liveness healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:5000/api/v1/health || exit 1

# Start the production application
CMD ["node", "src/server.js"]
