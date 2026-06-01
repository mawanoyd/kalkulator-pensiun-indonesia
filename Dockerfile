FROM node:20-alpine

WORKDIR /app

# Copy package.json and install dependencies (none needed for this static app, but good practice)
COPY package.json ./
RUN npm install --production 2>/dev/null || true

# Copy application files
COPY server.js ./
COPY public/ ./public/
COPY src/ ./src/

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

# Run as non-root user
RUN addgroup -g 1001 -S appgroup && \
    adduser -S appuser -u 1001 -G appgroup
USER appuser

CMD ["node", "server.js"]
