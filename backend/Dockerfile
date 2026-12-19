# Build from the repo root so the shared engine package is included:
#   docker build -f backend/Dockerfile -t modelwise-api .
FROM node:22-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY packages/engine/package.json packages/engine/
RUN npm ci --workspace backend --workspace @modelwise/engine --include-workspace-root=false

COPY packages/engine packages/engine
COPY backend backend
RUN npm run build --workspace backend


FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production

# node_modules keeps the Prisma CLI so migrations can run at start-up.
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/backend/node_modules backend/node_modules
COPY --from=build /app/backend/package.json /app/backend/prisma.config.ts backend/
COPY --from=build /app/backend/prisma backend/prisma
COPY --from=build /app/backend/dist backend/dist

WORKDIR /app/backend
USER node
EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
