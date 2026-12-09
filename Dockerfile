# Keep dependency layers shared by build and runtime for cross-build caching.
# Prisma CLI is intentionally retained: startup migrations depend on it.
FROM node:22-alpine AS dependencies
# Refresh installed Alpine packages to pick up security fixes in the base release.
RUN apk upgrade --no-cache
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN npm ci && npm cache clean --force

FROM dependencies AS build
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ARG RGA_ATS_SOURCE_REVISION
# Next's production build is intentionally fresh; the build cache is not
# needed in the published runtime image.
RUN npm run build && rm -rf .next/cache

FROM dependencies AS runtime
WORKDIR /app
# Preserve source, public assets, migration scripts and configuration for
# the existing self-host path. Do not prune runtime-sensitive packages yet.
COPY . .
COPY --from=build /app/.next ./.next
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    AUTH_TRUST_HOST=true \
    PORT=3000
EXPOSE 3000
VOLUME ["/app/.data"]

# npm, npx, Yarn and Corepack are build-time tools, not application dependencies.
# Remove the global package-manager trees from the runtime filesystem only;
# retain all application node_modules, including the local Prisma CLI.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-v* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg \
    && test -x node_modules/.bin/prisma \
    && test -f node_modules/next/dist/bin/next

CMD ["sh", "-c", "node scripts/migrate.mjs && exec node node_modules/next/dist/bin/next start"]
