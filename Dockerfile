# Small runtime image (about 230 MB): the self-contained Next.js build and nothing else.
# Node 24 LTS: Node 20 stopped receiving security fixes on 30 April 2026.
FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------- Build ----------
FROM base AS build
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build \
 # The first-start script also needs these; the app itself bundles them into its own code.
 && cp -r node_modules/bcryptjs .next/standalone/node_modules/ \
 && cp -r node_modules/pg node_modules/pg-* node_modules/postgres-* node_modules/pgpass node_modules/split2 node_modules/xtend .next/standalone/node_modules/ 2>/dev/null; true

# ---------- Final image ----------
FROM base AS runner
RUN addgroup -g 1001 app && adduser -u 1001 -G app -S app && mkdir -p /app/uploads /app/.next/cache && chown -R app:app /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 UPLOAD_DIR=/app/uploads
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --chown=app:app prisma ./prisma
COPY --chown=app:app scripts ./scripts
COPY --chmod=755 docker/entrypoint.sh /entrypoint.sh
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
ENTRYPOINT ["/entrypoint.sh"]
