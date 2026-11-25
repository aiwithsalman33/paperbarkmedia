# Node 24 LTS: Node 20 stopped receiving security fixes on 30 April 2026.
FROM node:24-alpine AS base
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------- All dependencies, for building ----------
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- Build ----------
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- Runtime dependencies only (includes the Prisma CLI for migrations) ----------
FROM base AS prod-deps
COPY package.json package-lock.json prisma.config.mjs ./
COPY prisma/schema.prisma ./prisma/schema.prisma
# "prisma version" downloads the migration engine now, so containers start without internet access.
RUN npm ci --omit=dev --no-audit --no-fund && npx prisma generate && npx prisma version \
 && rm -rf node_modules/@next/swc-* node_modules/typescript

# ---------- Final image ----------
FROM base AS runner
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 UPLOAD_DIR=/app/uploads
RUN addgroup -g 1001 app && adduser -u 1001 -G app -S app && mkdir -p /app/uploads && chown app:app /app /app/uploads
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=prod-deps --chown=app:app /app/node_modules ./node_modules
COPY --chown=app:app prisma ./prisma
COPY --chown=app:app scripts ./scripts
COPY --chown=app:app prisma.config.mjs package.json ./
COPY --chmod=755 docker/entrypoint.sh /entrypoint.sh
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
ENTRYPOINT ["/entrypoint.sh"]
